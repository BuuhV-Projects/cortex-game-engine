import { bootMark, bootAcc, bootSync, bootDump } from '../core/bootProfile.js';
import { frameBudgetExpired, yieldOnBudget, resetFrameBudget, beginLoadingScope, endLoadingScope } from '../core/frameYield.js';
import { Mesh, MeshBasicMaterial, type Object3D, type PerspectiveCamera, type OrthographicCamera } from 'three';
import { Scene } from '../core/Scene.js';
import type { Renderer } from '../core/Renderer.js';
import type { World } from '../ecs/World.js';
import { loadGLB, loadTexture, setMatte, setShadows, setFog } from './SceneAssets.js';
import { type KitManifest } from './Kit.js';
import { applyMaterial, type MaterialConfig } from './Materials.js';
import { CharacterPhysicsSystem } from '../systems/CharacterPhysicsSystem.js';
import { Water } from './Water.js';
import { ParticleEmitter } from './Particles.js';
import { mergeStaticScene, wrapStaticInBundle, isNativeHost } from './StaticMerge.js';
import { Background } from './Background.js';
import { Terrain } from './Terrain.js';
import { buildRoads, overlayRoad, resolveRoadNode } from './RoadBuild.js';
import { type SceneDefinition, type SceneNode } from './SceneDefinition.js';
import { SceneAnimator } from './SceneAnimator.js';
import {
  overlayDeleted,
  overlayAdded,
  overlayShadow,
  overlayMatte,
  overlayVehicle,
  overlayUnderlay,
  overlayMaterial,
  overlayTerrain,
  overlayTerrainPaint,
  overlayGeometry,
  overlayAnimation,
} from './sceneOverlay.js';
import { setupEnvironment } from './sceneEnvironment.js';
import { buildNodeEntities } from './sceneEntities.js';
import { resolveAttachments } from './sceneAttach.js';
import { instantiate } from './sceneNodes.js';

export * from './sceneOverlay.js';
export { addSceneNode } from './sceneNodes.js';

import type { SceneFileV1 } from './SceneFile.js';

/**
 * Constrói a cena a partir de {@link SceneDefinition}(s) data-driven — o ÚNICO
 * ponto de instanciação. Aplica a **overlay** do editor (um {@link SceneFileV1}):
 * pula nós deletados (nunca instancia → sem desperdício), sobrescreve transforms
 * editadas e instancia nós adicionados. Resolve delete/add/persistência de forma
 * limpa, sem create-then-remove. Ver ADR.
 */

/** Handle da cena construída. */
export interface SceneHandle {
  /** Objetos instanciados, por `id`. */
  byId: Map<string, Object3D>;
  /** Chame no loop com dt em **segundos** — anima águas (cáusticas). */
  update(deltaSeconds: number): void;
}

export interface BuildSceneOptions {
  /** Necessário se alguma definição usa o preset `outdoorLighting`. */
  renderer?: Renderer;
  /** Overlay do editor (overrides de transform + `data.deleted`/`data.added`). */
  overlay?: SceneFileV1 | null;
  /**
   * Mundo ECS — quando presente, nós com `collider`/`player` viram entidades
   * (Transform + Object3D + Collider2D [+ PlatformerBody + FollowCameraTarget]),
   * pra a física de plataforma agir. Registre os sistemas (Object3DSync,
   * PlatformerPhysics/Input, FollowCamera2D) — ou use `setupPlatformer`.
   */
  world?: World;
  /**
   * Deixa **todos** os modelos foscos (mata o brilho PBR → look cartoon/desenho).
   * Um nó pode sobrescrever com `matte: false`. Atalho global do {@link setMatte}.
   */
  matte?: boolean;
  /**
   * Câmera do jogo — **necessária** se a cena tem nós `background` (o backdrop
   * segue a câmera e rola em parallax). Passe `game.camera`.
   */
  camera?: PerspectiveCamera | OrthographicCamera;
  /**
   * Predicado pra **pausar a física de Character** (gravidade/pulo) — o
   * `CharacterPhysicsSystem` que o `buildScene` registra pra nós `character`
   * recebe isso como `pauseWhen`. Passe `() => game.editorActive` pra o personagem
   * não cair enquanto você edita a cena no F2. Sem isso, a física roda sempre.
   */
  physicsPaused?: () => boolean;
  /**
   * Manifesto(s) de kit (`kit.json` parseado com {@link parseKit}; ADR-0053) —
   * habilita o encaixe por socket (`attach` nos nós) e o preset de collider por
   * `role` do asset (o `collider` do nó/overlay vence o preset).
   */
  kit?: KitManifest | KitManifest[];
  /**
   * Funde a geometria ESTÁTICA da cena em poucas malhas por material ao final do
   * build (SPEC-0120, {@link mergeStaticScene}) — derruba draw calls onde o render
   * é CPU-bound (host nativo/Hermes). Default: **liga sozinho no host nativo**
   * (`isNativeHost()`), desligado no browser/Studio (o editor F2 precisa dos
   * objetos individuais). `true`/`false` força.
   */
  mergeStatic?: boolean;
  /**
   * Envolve a geometria estática FUNDIDA num `BundleGroup` (render bundles do
   * WebGPU — M-perf-2b/SPEC-0136): o renderer grava os draws uma vez e no replay
   * vira 1 `executeBundles` por pass, cortando as milhares de travessias NAPI por
   * frame no host nativo. Só faz efeito com `mergeStatic` (é o estático fundido
   * que entra). `BundleGroup` assume estrutura estática — reconstrua a cena
   * (novo `buildScene`) pra mudar.
   *
   * **Default: DESLIGADO, inclusive no host** (ADR-0215). No bundle os objetos
   * são desenhados com a matriz de câmera de quando ele foi gravado e ficam
   * presos na tela. É opt-in explícito (`true`) até isso ser corrigido no host.
   */
  renderBundles?: boolean;
  /**
   * **Pré-aquece os pipelines** ao final do build ({@link Renderer.precompile},
   * SPEC-0196) — tira o hitch de compilação da primeira aparição de cada
   * material. Exige `renderer` e `camera`. Default `true`.
   */
  precompile?: boolean;
  /**
   * **Progresso da montagem** (SPEC-0219) — chamado a cada fatia de ~100 ms e
   * em cada troca de etapa, pra alimentar uma tela de carregamento.
   *
   * O retorno é AGUARDADO: devolva a promessa do próximo frame (é o que o
   * `progress` do {@link runWithLoadingScreen} faz) pra barra andar de verdade
   * no export. Devolver `void` só atualiza estado — o build cede o frame
   * sozinho de qualquer jeito (ADR-0218).
   *
   * Exceção lançada aqui derruba o build: é callback de UI do jogo, o engine
   * não engole o erro.
   *
   * @example
   * ```ts
   * await buildScene(scene, defs, {
   *   onProgress: (p) => ui.setProgress(`Montando… ${Math.round(p.fraction * 100)}%`),
   * })
   * ```
   */
  onProgress?: (progress: BuildProgress) => void | Promise<void>;
}

/** Etapa corrente do {@link buildScene} (ver {@link BuildProgress}). */
export type BuildPhase = 'cena' | 'nós' | 'física' | 'merge';

/** Progresso da montagem da cena (SPEC-0219). */
export interface BuildProgress {
  /** Nós já instanciados. */
  done: number;
  /** Total de nós a instanciar. */
  total: number;
  /** Fração `0..1` da etapa de instanciação (0 fora dela, 1 depois dela). */
  fraction: number;
  /** Em que etapa o build está. */
  phase: BuildPhase;
}

/**
 * Cenas em montagem no momento (contador por cena: builds podem se aninhar).
 * O {@link Game} consulta isto pra NÃO apresentar uma cena pela metade enquanto
 * o build cede frames (SPEC-0219) — renderizar a cena parcial a cada frame cedido
 * custa caro (sobe buffers e compila pipeline do que acabou de nascer) e ainda
 * mostra o cenário nascendo aos pedaços.
 */
const _building = new Map<Scene, number>();

/** A cena está sendo montada por um {@link buildScene} agora? */
export function isSceneBuilding(scene: Scene): boolean {
  return (_building.get(scene) ?? 0) > 0;
}

function beginBuilding(scene: Scene): void {
  _building.set(scene, (_building.get(scene) ?? 0) + 1);
}

function endBuilding(scene: Scene): void {
  const n = (_building.get(scene) ?? 0) - 1;
  if (n > 0) _building.set(scene, n);
  else _building.delete(scene);
}

/**
 * Constrói a cena. `defs` pode ser uma definição ou um array (multi-arquivo —
 * os `nodes` são concatenados; configs de cena como `background`/`fog`/
 * `outdoorLighting`: o último definido vence).
 */
export async function buildScene(
  scene: Scene,
  defs: SceneDefinition | SceneDefinition[],
  options: BuildSceneOptions = {},
): Promise<SceneHandle> {
  bootMark('buildScene: início');
  beginBuilding(scene);
  beginLoadingScope();
  try {
    return await buildSceneInner(scene, defs, options);
  } finally {
    endBuilding(scene);
    endLoadingScope();
  }
}

async function buildSceneInner(
  scene: Scene,
  defs: SceneDefinition | SceneDefinition[],
  options: BuildSceneOptions,
): Promise<SceneHandle> {
  // Cessão de frame + progresso (ADR-0218/SPEC-0219): sem isto a montagem roda
  // numa virada única de JS e, no host, NADA é apresentado até o fim — nem a
  // splash da engine.
  let nodesDone = 0;
  let nodesTotal = 0;
  // Reporta o progresso e garante que o frame foi cedido. Se o callback devolve
  // uma promessa (o `progress` do runWithLoadingScreen devolve a do próximo
  // frame), ela JÁ é a cessão — reinicia o orçamento em vez de ceder de novo.
  const tick = async (phase: BuildPhase, fraction: number): Promise<void> => {
    const pending = options.onProgress?.({ done: nodesDone, total: nodesTotal, fraction, phase });
    if (pending && typeof (pending as Promise<void>).then === 'function') {
      await pending;
      resetFrameBudget();
      return;
    }
    await yieldOnBudget();
  };
  const list = Array.isArray(defs) ? defs : [defs];
  const three = scene.getThreeScene();
  const byId = new Map<string, Object3D>();
  const waters: Water[] = [];
  const emitters: ParticleEmitter[] = [];
  const backgrounds: Background[] = [];
  const animators: SceneAnimator[] = [];
  const overlay = options.overlay ?? null;
  const deleted = new Set<string>(overlayDeleted(overlay));
  const overrides = overlay?.objects ?? {};
  const editorMatte = overlayMatte(overlay);
  const editorShadow = overlayShadow(overlay);
  const editorMaterial = overlayMaterial(overlay);
  const editorTerrain = overlayTerrain(overlay);
  const editorTerrainPaint = overlayTerrainPaint(overlay);
  const editorGeometry = overlayGeometry(overlay);
  const editorAnim = overlayAnimation(overlay);
  const editorVehicle = overlayVehicle(overlay);
  const editorUnderlay = overlayUnderlay(overlay);
  const editorRoad = overlayRoad(overlay);

  await setupEnvironment(scene, list, options.renderer);

  bootMark('buildScene: iluminação/céu prontos');
  await tick('cena', 0);
  // ── Nós: base (arquivos) + adicionados (overlay) ─────────────────────────────
  const allNodes: SceneNode[] = [...list.flatMap((d) => d.nodes), ...overlayAdded(overlay)];
  nodesTotal = allNodes.length;
  bootMark(`buildScene: ${allNodes.length} nós a instanciar`);

  // 1) Instancia todos os nós (sem criar entidades ainda — `attach` pode mover a
  //    pose depois, e a entidade ECS copia a posição final).
  const placed: SceneNode[] = [];
  for (const node of allNodes) {
    nodesDone++;
    // Fatia de ~100 ms: cede o frame e reporta. No laço inteiro (não só nos nós
    // instanciados) porque `continue` também consome tempo de decisão.
    if (frameBudgetExpired()) await tick('nós', nodesDone / Math.max(nodesTotal, 1));
    if (deleted.has(node.id) || byId.has(node.id)) continue;
    // Backdrop 2D com parallax — segue a câmera, então precisa dela.
    if (node.type === 'background') {
      if (!options.camera) throw new Error(`buildScene: nó background "${node.id}" requer options.camera`);
      const bg = new Background(scene, options.camera, {
        url: node.image,
        parallax: node.parallax,
        distance: node.distance,
        height: node.height,
        widthFactor: node.widthFactor,
      });
      backgrounds.push(bg);
      byId.set(node.id, bg.mesh);
      continue;
    }
    // Estrada (SPEC-0631 §5): o overlay `data.road[id]` vence o nó.
    const eff = node.type === 'road' ? resolveRoadNode(node, editorRoad[node.id]) : node;
    const obj = await instantiate(eff, scene, three, waters, editorGeometry[node.id], options.camera, emitters);
    if (!obj) continue;
    // Veículo (ADR-0081): config do nó + overlay → userData.cortexVehicle (o jogo lê pra
    // criar o veículo; o Inspector edita). Marca o nó como veículo pro Inspector mostrar a seção.
    if (node.type === 'model' && (node.vehicle || editorVehicle[node.id])) {
      (obj.userData as Record<string, unknown>)['cortexVehicle'] = { ...node.vehicle, ...editorVehicle[node.id] };
    }
    // Underlay: aplica imagem/opacidade/altura autoradas no editor (overlay) — sobrevive ao reload.
    if (node.type === 'underlay' && editorUnderlay[node.id]) {
      const ov = editorUnderlay[node.id]!;
      const plane = (obj.userData as Record<string, unknown>)['cortexUnderlay'] as Mesh | undefined;
      const mat = plane?.material as MeshBasicMaterial | undefined;
      if (plane && mat) {
        if (typeof ov.opacity === 'number') mat.opacity = ov.opacity;
        if (typeof ov.height === 'number') plane.position.y = ov.height;
        if (ov.image) {
          (obj.userData as Record<string, unknown>)['cortexUnderlayImage'] = ov.image;
          void loadTexture(ov.image, false).then((t) => { mat.map = t; mat.needsUpdate = true; });
        }
      }
    }
    // Terreno: heightmap/pintura autorados no editor (overlay) vencem o nó (JSON).
    if (node.type === 'terrain' && (editorTerrain[node.id] || editorTerrainPaint[node.id])) {
      const terrain = (obj.userData as Record<string, unknown>)['cortexTerrain'] as Terrain | undefined;
      if (editorTerrain[node.id]) terrain?.setHeights(editorTerrain[node.id]!);
      if (editorTerrainPaint[node.id]) terrain?.setPaint(editorTerrainPaint[node.id]!);
    }
    // Override do editor (transform exata salva) tem precedência sobre place/transform/attach.
    const ov = overrides[node.id];
    if (ov) {
      obj.position.set(ov.position[0], ov.position[1], ov.position[2]);
      obj.rotation.set(ov.rotation[0], ov.rotation[1], ov.rotation[2]);
      obj.scale.set(ov.scale[0], ov.scale[1], ov.scale[2]);
    }
    byId.set(node.id, obj);
    placed.push(node);

    // Look fosco/cartoon. Precedência: overlay do editor (autorado) > nó (`matte`)
    // > global (`options.matte`). Overlay `false` sobrescreve um matte do código.
    if (node.type === 'model' || node.type === 'primitive' || node.type === 'mesh') {
      if (editorMatte[node.id] ?? node.matte ?? options.matte) setMatte(obj);
      // Material/shader por objeto (SPEC-0058) — aplicado DEPOIS do matte, então
      // um `material` (unlit/toon) que troca a malha vence o tweak de matte.
      // Precedência: overlay do editor (autorado) > nó (JSON).
      const matCfg = editorMaterial[node.id] ?? node.material;
      if (matCfg) applyMaterial(obj, matCfg as MaterialConfig);
    } else if (node.type === 'water' && editorMatte[node.id]) {
      // Água: o matte AUTORADO no Inspector persiste (sem isso o toggle sumia no
      // reload). Só o overlay — sem herdar `options.matte` global, pra não mudar
      // o default brilhante da água nos projetos que ligam matte global.
      setMatte(obj);
    }

    // Sombras autoradas no Inspector (`data.shadow` — Projeta/Recebe): reaplica
    // no boot POR CIMA do default do nó. Campo ausente = sem opinião.
    const shadowOv = editorShadow[node.id];
    if (shadowOv) {
      setShadows(obj, { castShadow: shadowOv.cast, receiveShadow: shadowOv.recv });
    }

    // Névoa por objeto: `fog: false` isenta o nó da névoa global (planetas e
    // marcos de horizonte mantêm a cor própria). Vem DEPOIS do material porque
    // `applyMaterial` pode ter trocado as malhas — o ajuste tem de cair na
    // versão final delas.
    if ('fog' in node && node.fog !== undefined) setFog(obj, node.fog);

    // Animação: modelos `.glb` com clipes ganham um SceneAnimator (em
    // `userData.cortexAnim` — o editor controla por ali). Toca o clipe se o nó/
    // overlay pedir. Precedência: overlay (editor) > nó (JSON).
    if (node.type === 'model') {
      const gltf = await loadGLB(node.url);
      if (gltf.animations && gltf.animations.length > 0) {
        const animator = new SceneAnimator(obj, gltf.animations);
        (obj.userData as Record<string, unknown>)['cortexAnim'] = animator;
        animators.push(animator);
        const cfg = editorAnim[node.id] ?? node.animation;
        if (cfg && cfg.autoplay !== false) {
          animator.play(cfg.clip ?? gltf.animations[0]!.name, { loop: cfg.loop, speed: cfg.speed });
        }
      }
    }
  }

  // 1.5) attach (ADR-0053 §2): encaixe por socket, resolvido em ordem de
  //      dependência ANTES das entidades (que copiam a pose final). Falha alto
  //      em alvo/socket ausente ou ciclo. Override do editor vence o attach.
  resolveAttachments(placed, byId, options.kit, overrides);
  // Estradas (SPEC-0631): pista + corte/aterro nos terrenos, com todos os nós no lugar
  // e o heightmap do overlay já aplicado (o greide parte da base final).
  await buildRoads(three);

  bootMark('buildScene: nós instanciados');
  await tick('física', 1);
  if (options.world) await buildNodeEntities(placed, byId, options, options.world, overlay, three);

  bootMark('buildScene: física/ECS pronta');
  // Captura as margens antes da fusão, enquanto os limites de cada objeto são pequenos.
  for (const water of waters) water.refreshShoreline();
  await tick('merge', 1);
  // ── Merge estático (SPEC-0120) — POR ÚLTIMO: colliders/entidades já derivaram
  // dos nós individuais; daqui pra frente só o render enxerga a fusão. Default:
  // liga no host nativo (CPU-bound por draw call), fica fora no browser/Studio
  // (o editor F2 seleciona/move objetos individuais).
  if (options.mergeStatic ?? isNativeHost()) {
    // Objetos com animação de cena (SceneAnimator) são dinâmicos — o mixer anima
    // ESSAS malhas; fundidas, congelariam.
    const animated = animators.map((a) => a.mixer.getRoot() as Object3D);
    bootSync('mergeStaticScene', () => mergeStaticScene(three, options.world, animated));
  }
  bootMark('buildScene: merge estático pronto');
  // O merge é síncrono e longo (0,65 s no kart-racer). Sem ceder DEPOIS dele, o
  // trecho entre o merge e a carga seguinte do jogo vira um buraco sem frames —
  // e a splash, que só avança quando o loop roda, fica presa na tela muito além
  // do tempo dela.
  await tick('merge', 1);

  // Render bundles (M-perf-2b): grava os draws do estático UMA vez → 1
  // executeBundles/pass. Independe do merge (bundla até .glb interleaved).
  //
  // DESLIGADO por padrão, inclusive no host (ADR-0215): no bundle os objetos
  // são desenhados com a matriz de câmera do momento em que ele foi GRAVADO,
  // então ficam presos na tela enquanto o resto da cena acompanha a câmera —
  // no kart-racer, uma faixa inteira do cenário parava e o lago da ponte
  // aparecia no céu. É opt-in explícito até a câmera dentro do bundle
  // ser corrigida no host.
  if (options.renderBundles === true) {
    const animated = animators.map((a) => a.mixer.getRoot() as Object3D);
    wrapStaticInBundle(three, options.world, animated);
  }

  // O 1º tick do world roda ANTES do 1º render, e o three só computa matrixWorld
  // no render — sem esta passada, qualquer raycast nesse tick (spring arm da
  // câmera, chão do CharacterPhysicsSystem) vê TODO mesh na identidade (origem =
  // spawn do player) e "colide" com objeto distante (câmera colada no player).
  three.updateMatrixWorld(true);
  // Pré-aquecimento (SPEC-0196): compila os pipelines da cena montada aqui, em
  // vez de no primeiro frame em que cada material aparece. Não bloqueia o build
  // — quem quiser esperar (tela de loading) aguarda a promessa.
  if ((options.precompile ?? true) && options.renderer && options.camera) {
    const renderer = options.renderer;
    const camera = options.camera;
    void bootAcc('renderer.precompile', () => renderer.precompile(three, camera));
  }
  bootMark('buildScene: fim');
  bootDump('fim do buildScene');

  return {
    byId,
    update(dt: number): void {
      for (const w of waters) w.update(dt);
      for (const b of backgrounds) b.update();
      for (const a of animators) a.update(dt);
      // A câmera orienta os quads (billboard); sem ela o emissor mantém a última
      // orientação, o que é o certo pro editor sem câmera de jogo.
      for (const e of emitters) e.update(dt, options.camera);
    },
  };
}
