/**
 * PostFX — pós-processamento consolidado (WebGPU).
 *
 * Encapsula o boilerplate de `RenderPipeline` (three/webgpu) + nós TSL: você
 * cria um `PostFX` com os efeitos desejados e chama `postfx.render()` no loop no
 * lugar de `renderer.render(scene, camera)`.
 *
 * Efeitos suportados (aplicados nesta ordem):
 *   1. bloom          — brilho em áreas claras (HDR)
 *   2. tone mapping + exposição — mapeia HDR→LDR (no renderer, via renderOutput)
 *   3. vignette       — escurece as bordas (LDR)
 *   4. fxaa           — anti-aliasing de pós (LDR, por último)
 *
 * Com `underwater` (padrão ligado), a cena é amostrada com a ondulação e tingida depois do
 * tone mapping pelo estado de `renderer.setUnderwater` (SPEC-0726).
 *
 * É o caminho de pós-processamento do engine porque ele é WebGPU-only
 * (ADR-0032/0035): o `EffectComposer` clássico é WebGL e não funciona aqui.
 * Para efeitos fora do que o PostFX cobre, use `RenderPipeline`/`pass`/`bloom`/
 * etc. diretamente (todos re-exportados por `cortex-game-engine`).
 *
 * A integração com Three.js fica confinada a `src/core/` (ADR-0001).
 */

import * as THREE from 'three';
import { RenderPipeline } from 'three/webgpu';
import { pass, renderOutput, screenUV, vec2, length, smoothstep, oneMinus, mix, float } from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import type { Renderer } from './Renderer.js';
import type { Scene } from './Scene.js';
import { configureNativePostFX, nativePostFXHost, nativeSceneHdrSink, type NativePostFXConfig } from './nativePostFX.js';
import { debug } from './debug.js';
import { underwaterColorize, underwaterSample, type UnderwaterUniforms } from './UnderwaterPass.js';
import { nativeUnderwaterHost } from './underwater.js';
import {
  DepthEffects,
  applyAO,
  applyDepthOfField,
  applyHeightFog,
  applyHorizonFog,
  applySunShafts,
  type AOConfig, type DepthOfFieldConfig, type HeightFogConfig, type HorizonFogConfig, type SunShaftsConfig } from './postfx/effects.js';
import { applyLensDrops, type LensDrop } from './postfx/lensDrops.js';
import { applyRain, type RainConfig } from './postfx/rain.js';
import { createPostParams, packPostParams } from './postfx/postParams.js';
import { BrowserDepthEffects } from './postfx/BrowserDepthEffects.js';
import { sceneCopy } from '../render/SceneCopy.js';

export type { AOConfig, DepthOfFieldConfig, HeightFogConfig, HorizonFogConfig, SunShaftsConfig } from './postfx/effects.js';
export { MAX_LENS_DROPS, type LensDrop } from './postfx/lensDrops.js';
export { MAX_RAIN_ZONES, type RainConfig, type RainCover, type RainZone } from './postfx/rain.js';

/** Ajustes do bloom. Alteráveis em runtime via `postfx.bloom`. */
export interface BloomConfig {
  /** Intensidade do brilho. @default 0.8 */
  strength?: number;
  /** Raio de espalhamento [0..1]. @default 0 */
  radius?: number;
  /** Luminância mínima pra brilhar [0..1]. @default 0 */
  threshold?: number;
}

/** Ajustes da vinheta (escurecimento das bordas). */
export interface VignetteConfig {
  /** Força do escurecimento [0..1]. @default 1 */
  intensity?: number;
  /** Raio (em UV de tela, do centro) onde a vinheta começa. @default 0.4 */
  inner?: number;
  /** Raio onde a vinheta fica no máximo. @default 0.75 */
  outer?: number;
}

export interface PostFXOptions {
  /** Liga o bloom. `true` usa defaults; objeto ajusta os parâmetros. @default false */
  bloom?: boolean | BloomConfig;
  /** Liga a vinheta. `true` usa defaults; objeto ajusta os parâmetros. @default false */
  vignette?: boolean | VignetteConfig;
  /** Liga o FXAA (anti-aliasing de pós-processamento). @default false */
  fxaa?: boolean;
  /**
   * Tone mapping aplicado na saída (ex.: `THREE.ACESFilmicToneMapping`,
   * `THREE.AgXToneMapping`). Quando omitido, mantém o do renderer.
   */
  toneMapping?: THREE.ToneMapping;
  /** Exposição do tone mapping. Quando omitido, mantém a do renderer. */
  exposure?: number;
  /**
   * Monta no grafo o efeito embaixo d'água de `renderer.setUnderwater` (SPEC-0726).
   * Só vale no navegador: no host o efeito é sempre do composite do C++, com ou sem
   * esta opção. Por isso vem ligado, para o Studio mostrar o mesmo que o export.
   * Custo zero com o efeito desligado: o `PostFX` monta dois grafos (com e sem a água) e
   * só usa o com água enquanto `setUnderwater` está ligado. A primeira troca compila o
   * shader, então aqueça como o caminho do `Renderer` (ligar, `precompile`, desligar).
   * `false` nem monta o grafo com água. @default true
   */
  underwater?: boolean;
  /**
   * Oclusão de ambiente pela profundidade (SPEC-0791). Desligada sem o campo;
   * `setAO` ajusta ao vivo (`intensity` 0 desliga sem recompilar).
   */
  ao?: AOConfig;
  /**
   * Neblina de altura com dispersão do sol/lua (SPEC-0792). Desligada sem o campo;
   * `setHeightFog` ajusta ao vivo. Convive com a `scene.fog` linear.
   */
  heightFog?: HeightFogConfig;
  /**
   * Névoa no pé do céu (SPEC-0815): o céu perto do horizonte puxado para a cor da
   * `scene.fog`, para o fim da névoa linear não virar uma linha reta. Desligada sem
   * o campo; `setHorizonFog` ajusta ao vivo.
   */
  horizonFog?: HorizonFogConfig;
  /**
   * Raios de sol/lua em tela (SPEC-0793). Desligados sem o campo; `setSunShafts`
   * ajusta ao vivo. A direção do astro sai da `source` a cada quadro.
   */
  sunShafts?: SunShaftsConfig;
  /**
   * Desfoque de profundidade (SPEC-0826): nítido em `focusDistance`, desfocado na
   * frente e no fundo. Desligado sem o campo; `setDepthOfField` ajusta ao vivo.
   */
  depthOfField?: DepthOfFieldConfig;
  /**
   * Gotas de água na lente (SPEC-0842): cada uma mostra a cena entortada, de cabeça para baixo. `true` só monta o
   * efeito; quem põe as gotas é `setLensDrops`. @default false
   */
  lensDrops?: boolean;
  /**
   * Chuva em fios finos (SPEC-0844), desenhada depois do desfoque e cortada pela profundidade da cena. Para câmera que
   * anda sem girar muito. Desligada sem o campo; `setRain` ajusta ao vivo.
   */
  rain?: RainConfig;
}

/** Nó de bloom — expõe `strength`/`radius`/`threshold` (UniformNode com `.value`). */
type BloomPass = ReturnType<typeof bloom>;

/**
 * Dono ATUAL do pós-FX nativo (o estado no C++ é global, um só por processo).
 * Num swap direto `setPostFX(new PostFX(...))`, o construtor do novo configura o
 * host ANTES de o `dispose()` do antigo rodar — sem este marcador, o dispose do
 * antigo apagaria a config recém-aplicada (SPEC-0152).
 */
let _activeNativeOwner: PostFX | null = null;

export class PostFX {
  private readonly _renderer: Renderer;
  /** `null` no host nativo: lá o pós-FX roda em C++, não há grafo TSL. */
  private readonly _pipeline: RenderPipeline | null;
  private readonly _bloom: BloomPass | null;
  /** Nó de saída sem a água e com ela (`null` com `underwater: false` ou no host). */
  private readonly _dry: unknown = null;
  private readonly _wet: unknown = null;
  /**
   * Nó do `pass(scene, camera)` (browser). Guardado pro {@link dispose}: o
   * `RenderPipeline.dispose()` do three NÃO desce até ele, e é ele que segura a
   * RenderTarget HDR da cena (cor + depth, resolução cheia) — sem dispor
   * explicitamente, cada troca de fase vazava essa RT (SPEC-0152).
   */
  private readonly _scenePass: { dispose(): void } | null;
  /** Delegado ao host (C++)? Guardado pra `render`/`dispose` saberem o caminho. */
  private readonly _native: ((c: NativePostFXConfig | null) => void) | null;
  /** Config entregue ao host (`null` no browser) — {@link setExposure} a reenvia com a exposição nova. */
  private readonly _nativeConfig: NativePostFXConfig | null = null;
  /** Canal da textura HDR da cena pro host (ADR-0149); `null` no browser. */
  private readonly _sceneHdr: ReturnType<typeof nativeSceneHdrSink>;
  private readonly _scene: THREE.Scene;
  private readonly _camera: THREE.Camera;
  /** Efeitos de profundidade (AO, neblina de altura, raios): estado vivo, `null` por efeito sem opção. */
  private readonly _fx: DepthEffects;
  /** Params por quadro pro host (SPEC-0790); `null` no navegador ou sem efeito de profundidade. */
  private readonly _params: Float32Array | null = null;
  /** Nós dos efeitos de profundidade no navegador; `null` sem efeito (o grafo de antes) ou no host. */
  private readonly _depthFx: BrowserDepthEffects | null = null;

  /**
   * @param renderer Renderer do engine (usa o `WebGPURenderer` interno).
   * @param scene Cena a renderizar.
   * @param camera Câmera ativa.
   * @param options Efeitos a aplicar (ex.: `{ bloom: true, fxaa: true }`).
   *
   * @example
   * const postfx = new PostFX(renderer, scene, camera, {
   *   bloom: { strength: 0.9 },
   *   vignette: true,
   *   fxaa: true,
   *   toneMapping: THREE.ACESFilmicToneMapping,
   *   exposure: 1.1,
   * });
   * // no loop, em vez de renderer.render(scene.getThreeScene(), camera):
   * postfx.render();
   */
  constructor(renderer: Renderer, scene: Scene, camera: THREE.Camera, options: PostFXOptions = {}) {
    this._renderer = renderer;
    this._scene = scene.getThreeScene();
    this._camera = camera;
    this._native = nativePostFXHost();
    this._sceneHdr = nativeSceneHdrSink();
    this._fx = new DepthEffects(options);

    // ── Caminho do HOST NATIVO (ADR-0147/0149) ───────────────────────────────
    // Lá o bloom e a vinheta rodam em C++. Não é otimização prematura: no host o
    // custo do bloom NÃO era de pixel (render scale 1.0, com ¼ dos pixels, dava o
    // mesmo FPS) e sim da travessia JS→NAPI das ~12 passadas da pirâmide.
    //
    // A cena vai pro host em **linear HDR** (`renderSceneHDR` numa RT própria):
    // o bloom precisa dos valores ACIMA de 1.0, e é ACENDER em HDR que dá a
    // PARIDADE com o Studio (o bloom LDR, sobre a imagem já tonemapeada, saía
    // fraco — ADR-0149). Quem aplica ACES é o composite do host, depois do bloom.
    if (this._native) {
      // sem `bloom` não há bloom, igual ao navegador (SPEC-0797): força 0 no composite do host
      const cfg = options.bloom === true ? {} : (options.bloom || null);
      const vig = options.vignette === true ? {} : (options.vignette || null);
      this._nativeConfig = {
        strength: cfg ? (cfg.strength ?? 0.8) : 0,
        threshold: cfg?.threshold ?? 0,
        radius: cfg?.radius ?? 0,
        exposure: options.exposure ?? renderer.threeRenderer.toneMappingExposure,
        vignette: vig !== null,
        vignetteIntensity: vig?.intensity ?? 1,
        vignetteInner: vig?.inner ?? 0.4,
        vignetteOuter: vig?.outer ?? 0.75,
      };
      configureNativePostFX(this._nativeConfig);
      // profundidade + params só com efeito que os lê (SPEC-0790): sem ele, a chamada de antes
      if (this._fx.any) this._params = createPostParams();
      this._pipeline = null;
      this._bloom = null;
      this._scenePass = null;
      _activeNativeOwner = this;
      return;
    }

    this._pipeline = new RenderPipeline(renderer.threeRenderer);
    // Aplicamos o tone mapping/colorspace manualmente via renderOutput() pra
    // controlar a ordem (vinheta/fxaa rodam DEPOIS, em LDR).
    this._pipeline.outputColorTransform = false;

    // Tone mapping/exposição ficam no renderer; renderOutput() os lê.
    if (options.toneMapping !== undefined) renderer.threeRenderer.toneMapping = options.toneMapping;
    if (options.exposure !== undefined) renderer.threeRenderer.toneMappingExposure = options.exposure;

    const scenePass = pass(scene.getThreeScene(), camera);
    this._scenePass = scenePass;
    // água de tela já pedida (SPEC-0812): a profundidade nasce copiável, sem recriar a textura depois do 1º render
    if (sceneCopy.requested) this._copyableDepth();
    // Acumulador do grafo de nós TSL: dinâmico por natureza (o "tipo" do nó muda
    // a cada efeito). A tipagem estrita do TSL não cobre uma cadeia mutável, então
    // usamos `any` localmente — a API pública do PostFX continua tipada.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sceneTexture: any = scenePass.getTextureNode();
    // efeitos de profundidade (ADR-0789): só com a opção; sem ela, nem o nó de profundidade
    if (this._fx.any) this._depthFx = new BrowserDepthEffects(scenePass, camera, this._fx);
    // ── HDR ──────────────────────────────────────────────────────────────────
    if (options.bloom) {
      const cfg = options.bloom === true ? {} : options.bloom;
      // O brilho sai da cena sem a ondulação: o deslocamento é de poucos pixels.
      this._bloom = bloom(sceneTexture, cfg.strength ?? 0.8, cfg.radius ?? 0, cfg.threshold ?? 0);
    } else {
      this._bloom = null;
    }
    // os dois grafos dividem o pass da cena e o bloom; o com água só entra com o efeito ligado
    // com o host nativo o efeito é do blit do C++ (e os uniforms ficam zerados): sem grafo com água
    const water = options.underwater !== false && !nativeUnderwaterHost() ? renderer.underwaterPass.uniforms() : null;
    this._dry = this._graph(sceneTexture, options, null);
    this._wet = water ? this._graph(sceneTexture, options, water) : null;
    this._pipeline.outputNode = this._dry as never;
  }

  /** O grafo de saída (bloom, tone map, vinheta, tinta, FXAA), com a água em `water` ou sem ela. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private _graph(sceneTexture: any, options: PostFXOptions, water: UnderwaterUniforms | null): unknown {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let node: any = water ? underwaterSample(sceneTexture, water) : sceneTexture;
    // AO → neblina → raios, na cena HDR antes do bloom (a ordem do composite do host)
    if (this._depthFx) node = this._depthFx.apply(node);
    if (this._bloom) node = node.add(this._bloom);

    // ── HDR → LDR (tone mapping + output color space) ─────────────────────────
    node = renderOutput(node);

    // ── LDR ──────────────────────────────────────────────────────────────────
    if (options.vignette) {
      const cfg = options.vignette === true ? {} : options.vignette;
      const intensity = cfg.intensity ?? 1;
      const inner = cfg.inner ?? 0.4;
      const outer = cfg.outer ?? 0.75;
      // distância do centro da tela; fator 1 no centro → 0 nas bordas.
      const dist = length(screenUV.sub(vec2(0.5, 0.5)));
      const factor = oneMinus(smoothstep(inner, outer, dist));
      node = node.mul(mix(float(1), factor, float(intensity)));
    }

    // a tinta depois da vinheta, na ordem do composite do host (vinheta → tone map → tinta):
    // a cor da água cobre a imagem já vinhetada nos dois alvos
    if (water) node = underwaterColorize(node, water);

    if (options.fxaa) {
      node = fxaa(node);
    }
    return node;
  }

  /**
   * Renderiza a cena com os efeitos. Chame uma vez por frame no lugar de
   * `renderer.render(...)`. No-op enquanto o backend WebGPU ainda inicializa
   * (mesma guarda do `Renderer.render`).
   */
  /** DIAGNOSTICO TEMPORARIO (SPEC-0241). */
  private _ramoRelatado = false;

  render(): void {
    if (!this._renderer.isReady) {
      if (!this._ramoRelatado) {
        this._ramoRelatado = true;
        debug('spike-m5', 'PostFX.render: renderer ainda nao pronto');
      }
      return;
    }
    if (!this._ramoRelatado) {
      this._ramoRelatado = true;
      debug(
        'spike-m5',
        `PostFX.render: pipeline=${this._pipeline ? 'sim' : 'nao'} ` +
          `sceneHdr=${this._sceneHdr ? 'sim' : 'nao'} native=${this._native ? 'sim' : 'nao'}`,
      );
    }
    // No host, o pós-FX é do C++: a cena vai pra uma RT HDR própria e a textura é
    // entregue ao host (`__cortexSceneHdr`), que faz bloom + ACES no seu passe.
    // Se o host não devolver a textura (backend não pronto), cai no render normal
    // pra não piscar preto.
    if (!this._pipeline) {
      if (this._params) {
        this._renderNativeWithDepth(this._params);
        return;
      }
      // água de tela (SPEC-0812): a RT da cena com Depth32Float, a profundidade que a cópia consegue copiar
      const tex = sceneCopy.requested
        ? (this._renderer.renderSceneHDRFrame(this._scene, this._camera, true)?.color ?? null)
        : this._renderer.renderSceneHDR(this._scene, this._camera);
      if (tex && this._sceneHdr) this._sceneHdr(tex);
      else this._renderer.render(this._scene, this._camera);
      return;
    }
    if (sceneCopy.requested) this._copyableDepth();
    // troca o nó de saída só quando o efeito liga ou desliga (o RenderPipeline remonta o material)
    const out = this._wet && this._renderer.underwaterPass.state ? this._wet : this._dry;
    this._depthFx?.update();
    if (this._pipeline.outputNode !== out) {
      this._pipeline.outputNode = out as never;
      this._pipeline.needsUpdate = true;
    }
    this._pipeline.render();
  }

  /** Água de tela no navegador (SPEC-0812): a profundidade do `pass()` em Depth32Float, que a cópia consegue copiar. */
  private _copyableDepth(): void {
    const depth = (this._scenePass as { renderTarget?: THREE.RenderTarget } | null)?.renderTarget?.depthTexture;
    if (!depth || depth.type === THREE.FloatType) return;
    depth.type = THREE.FloatType;
    depth.needsUpdate = true;
  }

  /** Host com efeito de profundidade: cena + profundidade + params do quadro (SPEC-0790). */
  private _renderNativeWithDepth(params: Float32Array): void {
    const frame = this._renderer.renderSceneHDRFrame(this._scene, this._camera, true);
    if (!frame || !this._sceneHdr) {
      this._renderer.render(this._scene, this._camera);
      return;
    }
    this._sceneHdr(frame.color, frame.depth, packPostParams(params, this._camera, this._fx));
  }

  /** Ajusta a oclusão de ambiente ao vivo. Sem `ao` no construtor, não faz nada. */
  setAO(partial: AOConfig): void {
    if (this._fx.ao) applyAO(this._fx.ao, partial);
  }

  /** Ajusta a neblina de altura ao vivo. Sem `heightFog` no construtor, não faz nada. */
  setHeightFog(partial: HeightFogConfig): void {
    if (this._fx.heightFog) applyHeightFog(this._fx.heightFog, partial);
  }

  /** Ajusta a névoa do horizonte ao vivo. Sem `horizonFog` no construtor, não faz nada. */
  setHorizonFog(partial: HorizonFogConfig): void {
    if (this._fx.horizonFog) applyHorizonFog(this._fx.horizonFog, partial);
  }

  /** Ajusta os raios de sol/lua ao vivo. Sem `sunShafts` no construtor, não faz nada. */
  setSunShafts(partial: Partial<SunShaftsConfig>): void {
    if (this._fx.sunShafts) applySunShafts(this._fx.sunShafts, partial);
  }

  /** Ajusta o desfoque de profundidade ao vivo. Sem `depthOfField` no construtor, não faz nada. */
  setDepthOfField(partial: DepthOfFieldConfig): void {
    if (this._fx.depthOfField) applyDepthOfField(this._fx.depthOfField, partial);
  }

  /**
   * Gotas na lente neste quadro (até `MAX_LENS_DROPS`; `[]` limpa). Sem `lensDrops` no construtor, não faz nada.
   *
   * @example
   * postfx.setLensDrops([{ x: 0.7, y: 0.3, radius: 0.008 }]);
   */
  setLensDrops(drops: readonly LensDrop[]): void {
    if (this._fx.lensDrops) applyLensDrops(this._fx.lensDrops, drops);
  }

  /**
   * Ajusta a chuva ao vivo: no mínimo o `time`, a cada quadro. Sem `rain` no construtor, não faz nada.
   *
   * @example
   * postfx.setRain({ time: seconds, cover: umbrellaOpen ? { x, y, z: 0, half: 0.2, depth: 0.4 } : null });
   */
  setRain(partial: RainConfig): void {
    if (this._fx.rain) applyRain(this._fx.rain, partial);
  }

  /**
   * Nó de bloom (ou `null` se desligado), pra ajuste em runtime:
   * `postfx.bloom?.strength.value = 1.2`.
   */
  get bloom(): BloomPass | null {
    return this._bloom;
  }

  /**
   * Troca a exposição do tone mapping em runtime (ex.: `TimeOfDay`, SPEC-0796). No browser o `renderOutput`
   * lê a `toneMappingExposure` do renderer a cada quadro; no host a exposição mora no composite do C++, então a
   * config é reenviada — só se mudou e só enquanto este `PostFX` é o dono do host.
   */
  setExposure(exposure: number): void {
    this._renderer.threeRenderer.toneMappingExposure = exposure;
    const config = this._nativeConfig;
    if (!config || _activeNativeOwner !== this || config.exposure === exposure) return;
    config.exposure = exposure;
    configureNativePostFX(config);
  }

  /** Libera os recursos GPU do pipeline. */
  dispose(): void {
    if (this._native) {
      // Desliga o bloom do host — mas SÓ se este ainda é o dono do estado
      // global: num swap direto o PostFX novo já configurou o host, e apagar
      // aqui derrubaria o bloom da fase nova (SPEC-0152). O tone mapping não
      // precisa de reset — ele nunca saiu do JS.
      if (_activeNativeOwner === this) {
        configureNativePostFX(null);
        _activeNativeOwner = null;
      }
      return;
    }
    // O dispose do RenderPipeline só solta o material do quad — as RTs de
    // verdade vivem nos NÓS e têm dispose próprio que ninguém chama por nós:
    // o `pass()` segura a RT HDR da cena (cor+depth, resolução cheia) e o
    // BloomNode segura a pirâmide inteira (bright + 5 níveis H/V). Era o grosso
    // do "GPU sobe a cada reabertura de fase" no Studio (SPEC-0152).
    this._scenePass?.dispose();
    this._depthFx?.dispose();
    (this._bloom as unknown as { dispose?: () => void } | null)?.dispose?.();
    this._pipeline?.dispose();
  }
}
