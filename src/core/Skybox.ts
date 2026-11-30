/**
 * Skybox — iluminação e fundo baseados em imagem (HDRI).
 *
 * Carrega um HDRI equiretangular (`.hdr`) e o aplica como `environment`
 * (iluminação/reflexos PBR) e, opcionalmente, como `background` visível da cena.
 *
 * Funciona com o backend **WebGPU** (ADR-0032) sem `PMREMGenerator`: o
 * `WebGPURenderer` aceita uma textura equiretangular diretamente em
 * `scene.environment`/`scene.background` (com `mapping =
 * EquirectangularReflectionMapping`), gerando a convolução internamente.
 *
 * A integração com Three.js fica confinada a `src/core/` (ADR-0001).
 */
import { bootAcc, bootSync } from './bootProfile.js';

import * as THREE from 'three';
import { decodeHdr } from './hdrDecode.js';
import { attachEnvironmentFold } from '../scene/NativeEnvironmentFold.js';
import type { Scene } from './Scene.js';
import type { Renderer } from './Renderer.js';

/**
 * Aplica a textura como environment: com `renderer` PRONTO, via
 * {@link Scene.setEnvironment} (PMREM possuído pelo engine, disposto na troca
 * de fase — SPEC-0152); sem renderer (ou backend ainda iniciando), atribuição
 * crua (o three gera o PMREM interno — caminho legado, que vazava a RT).
 */
function applyEnvironment(scene: Scene, tex: THREE.Texture, renderer?: Renderer): void {
  if (renderer?.isReady) scene.setEnvironment(renderer, tex);
  else scene.getThreeScene().environment = tex;
}

export interface HDRISkyboxOptions {
  /**
   * Usar o HDRI também como fundo VISÍVEL da cena, não só pra iluminação/reflexo.
   * @default true
   */
  asBackground?: boolean;
  /**
   * Desfoque do fundo, de `0` (nítido) a `1` (totalmente borrado). Útil pra um
   * céu suave sem distrair. Só tem efeito quando `asBackground` é `true`.
   * @default 0
   */
  backgroundBlurriness?: number;
  /**
   * Intensidade da iluminação que o environment lança na cena.
   * @default 1
   */
  environmentIntensity?: number;
  /**
   * No export nativo com o renderer próprio, desenha este environment como **aproximação**
   * (irradiância SH L1 no hemisfério + especular borrado, SPEC-0786) em vez de mandar a cena
   * inteira para o three em JS. Muda o visual (sem reflexo nítido do HDRI), por isso é opt-in.
   * No navegador/Studio não muda nada.
   * @default false
   */
  nativeApproximation?: boolean;
}

/** Opções do {@link Skybox.fromGradient} (céu gradiente procedural). */
export interface GradientSkyOptions {
  /** Cor do zênite (topo). @default '#1f72d8' (azul forte) */
  top?: string | number;
  /** Cor do horizonte (meio). @default '#d6ecfb' (azul pálido) */
  middle?: string | number;
  /** Cor abaixo do horizonte (chão/IBL). @default '#8f8268' */
  bottom?: string | number;
  /** Resolução vertical do gradiente. @default 128 */
  resolution?: number;
  /** Intensidade da luz que o céu lança (environment). @default 1 */
  environmentIntensity?: number;
}

/** Opções do {@link Skybox.fromPanorama} (céu desenhado PNG/JPG/KTX2). */
export interface PanoramaSkyOptions {
  /**
   * Também iluminar a cena com o panorama (environment/IBL). Sem isto ele é só
   * o fundo visível e a luz continua vindo do céu já instalado (ADR-0295).
   * @default false
   */
  lighting?: boolean;
  /** Intensidade da luz do panorama, quando `lighting`. @default 1 */
  environmentIntensity?: number;
}

/**
 * Carrega um `.hdr` como `DataTexture` half-float.
 *
 * Usa o {@link decodeHdr} do engine no lugar do `HDRLoader` do three: a
 * conversão RGBE→half do three custa ~1,7 s num equirect 2048×1024 sem JIT
 * (SPEC-0217). A textura sai configurada igual à do three — inclusive o
 * `flipY = true`, que é o que mantém o céu na orientação certa.
 */
async function loadHdrTexture(url: string): Promise<THREE.DataTexture> {
  const response = await bootAcc('HDR: fetch', () => fetch(url));
  if (!response.ok) throw new Error(`Skybox: não consegui ler o HDRI "${url}" (${response.status}).`);
  const buffer = await response.arrayBuffer();
  const { width, height, data } = bootSync('HDR: decode', () => decodeHdr(buffer));

  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.flipY = true;
  texture.needsUpdate = true;
  return texture;
}

export class Skybox {
  /**
   * Aplica um **panorama equiretangular** já carregado (PNG/JPG/KTX2 2:1, céu
   * desenhado) como fundo da cena — e, com `lighting`, também como environment.
   * Declarado na cena por `outdoorLighting.skybox` (SPEC-0296).
   *
   * @param scene Cena onde aplicar.
   * @param texture Textura do panorama (ex.: de `loadTexture(url, false)`).
   * @param options Luz opcional e intensidade.
   * @returns A própria textura, já configurada.
   *
   * @example
   * Skybox.fromPanorama(scene, await loadTexture('assets/sky/ceu.png', false));
   */
  static fromPanorama(
    scene: Scene,
    texture: THREE.Texture,
    options: PanoramaSkyOptions = {},
    renderer?: Renderer,
  ): THREE.Texture {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    // PNG de céu é cor: sem sRGB o three o trata como linear e o céu sai lavado.
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const three = scene.getThreeScene();
    three.background = texture;
    if (options.lighting) {
      applyEnvironment(scene, texture, renderer);
      three.environmentIntensity = options.environmentIntensity ?? 1;
    }
    return texture;
  }

  /**
   * Carrega um HDRI equiretangular e o aplica como iluminação (e fundo) da cena.
   *
   * @param scene Cena do engine onde aplicar o environment.
   * @param url Caminho/URL do arquivo `.hdr` (equiretangular).
   * @param options Ajustes de fundo e intensidade.
   * @returns A `DataTexture` carregada (pra dispose manual, se necessário).
   *
   * @example
   * await Skybox.fromHDRI(scene, 'assets/sky.hdr', { backgroundBlurriness: 0.3 });
   */
  static async fromHDRI(
    scene: Scene,
    url: string,
    options: HDRISkyboxOptions = {},
    renderer?: Renderer,
  ): Promise<THREE.DataTexture> {
    const {
      asBackground = true,
      backgroundBlurriness = 0,
      environmentIntensity = 1,
      nativeApproximation = false,
    } = options;

    const texture = await loadHdrTexture(url);
    texture.mapping = THREE.EquirectangularReflectionMapping;

    const three = scene.getThreeScene();
    bootSync('HDR: applyEnvironment (PMREM)', () => applyEnvironment(scene, texture, renderer));
    three.environmentIntensity = environmentIntensity;
    if (nativeApproximation) bootSync('HDR: dobra SH L1 (nativo)', () => attachEnvironmentFold(three.environment, texture));

    if (asBackground) {
      three.background = texture;
      three.backgroundBlurriness = backgroundBlurriness;
    }

    return texture;
  }

  /**
   * Céu **gradiente procedural** (sem arquivo) — zênite → horizonte → chão, aplicado
   * como `background` visível E `environment` (luz/reflexo suave). Ideal pra um céu
   * limpo e ensolarado (ex.: Brasília: azul forte). Funciona em WebGPU usando uma
   * `DataTexture` equiretangular 2:1 (gradiente vertical), igual ao HDRI.
   *
   * @example
   * Skybox.fromGradient(scene, { top: '#1f72d8', middle: '#d6ecfb' }); // céu azul limpo
   */
  static fromGradient(scene: Scene, options: GradientSkyOptions = {}, renderer?: Renderer): THREE.DataTexture {
    const zenith = new THREE.Color(options.top ?? '#1f72d8');
    const horizon = new THREE.Color(options.middle ?? '#d6ecfb');
    const ground = new THREE.Color(options.bottom ?? '#8f8268');
    // PMREM derives the cube-face size from panorama width / 4 (minimum 16).
    const h = Math.max(32, Math.floor(options.resolution ?? 128));
    const w = h * 2;

    // equirectUV: V = asin(direction.y) / PI + 0.5. With DataTexture/flipY=false,
    // row 0 is V=0 (nadir), and the last row is V=1 (zenith). Lerp em espaço
    // linear, grava em sRGB (a textura é sRGB) pras cores baterem com o hex informado.
    const data = new Uint8Array(w * h * 4);
    const c = new THREE.Color();
    const out = { r: 0, g: 0, b: 0 };
    for (let i = 0; i < h; i++) {
      const t = i / (h - 1);
      if (t < 0.5) c.copy(ground).lerp(horizon, t / 0.5);
      else c.copy(horizon).lerp(zenith, (t - 0.5) / 0.5);
      c.getRGB(out, THREE.SRGBColorSpace);
      for (let x = 0; x < w; x++) {
        const o = (i * w + x) * 4;
        data[o] = Math.round(out.r * 255);
        data[o + 1] = Math.round(out.g * 255);
        data[o + 2] = Math.round(out.b * 255);
        data[o + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    const three = scene.getThreeScene();
    three.background = tex;
    three.backgroundBlurriness = 0;
    applyEnvironment(scene, tex, renderer);
    three.environmentIntensity = options.environmentIntensity ?? 1;
    return tex;
  }

  /**
   * Remove o environment/background da cena (volta ao fundo padrão).
   * Não dá `dispose()` na textura — guarde o retorno de `fromHDRI` se quiser.
   */
  static clear(scene: Scene): void {
    const three = scene.getThreeScene();
    three.environment = null;
    three.background = null;
  }
}
