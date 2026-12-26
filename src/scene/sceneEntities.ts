/** Entidades e física dos nós da cena (SPEC-0830). */
import { type Object3D } from 'three';
import { Scene } from '../core/Scene.js';
import type { World } from '../ecs/World.js';
import { TransformComponent } from '../components/TransformComponent.js';
import { Object3DComponent } from '../components/Object3DComponent.js';
import { ScriptComponent, type ScriptDecl } from '../components/ScriptComponent.js';
import { Collider2DComponent } from '../components/Collider2DComponent.js';
import { PlatformerBodyComponent } from '../components/PlatformerBodyComponent.js';
import { FollowCameraTargetComponent } from '../components/FollowCameraTargetComponent.js';
import { PlayerAnimatorComponent } from '../components/PlayerAnimatorComponent.js';
import type { Entity } from '../ecs/Entity.js';
import { getWorldBounds } from './SceneAssets.js';
import { kitAssetFor, type KitManifest } from './Kit.js';
import { SpriteAnimationComponent } from '../components/SpriteAnimationComponent.js';
import { SpriteAnimationSystem } from '../systems/SpriteAnimationSystem.js';
import { TerrainComponent } from '../components/TerrainComponent.js';
import { TerrainCollisionSystem } from '../systems/TerrainCollisionSystem.js';
import { CharacterBodyComponent } from '../components/CharacterBodyComponent.js';
import { CharacterPhysicsSystem } from '../systems/CharacterPhysicsSystem.js';
import { RapierBodyComponent } from '../components/RapierBodyComponent.js';
import { RapierPhysicsSystem } from '../systems/RapierPhysicsSystem.js';
import { RapierPhysics } from '../physics/RapierPhysics.js';
import { Terrain } from './Terrain.js';
import { debug } from '../core/debug.js';
import { type SceneNode, type ColliderConfig, type RapierBodyConfig } from './SceneDefinition.js';
import type { SceneFileV1 } from './SceneFile.js';
import { overlayColliders, overlayPhysics, overlayPlayerAnimations, overlayScripts, type BodyType, type PhysicsOverride } from './sceneOverlay.js';

/** O que a criação das entidades usa das opções do `buildScene`. */
export interface NodeEntityOptions {
  kit?: KitManifest | KitManifest[];
  physicsPaused?: () => boolean;
}

/** Física, scripts, terrenos e sprites animados dos nós: tudo que vira entidade do mundo. */
export async function buildNodeEntities(
  placed: readonly SceneNode[],
  byId: ReadonlyMap<string, Object3D>,
  options: NodeEntityOptions,
  world: World,
  overlay: SceneFileV1 | null,
  three: import('three').Scene,
): Promise<void> {
  const editorColliders = overlayColliders(overlay);
  const editorPhysics = overlayPhysics(overlay);
  const editorScripts = overlayScripts(overlay);
  debug('scene', 'buildScene: overlayPhysics =', editorPhysics);
  const editorPlayerAnim = overlayPlayerAnimations(overlay);
  // 2) Plataforma 2.5D: nós com collider/player viram entidades ECS acopladas
  //    (posições já finais). Precedência do collider: overlay do editor
  //    (`data.colliders[id]`) > nó (`collider`) > preset do `role` no kit.
  // Rapier (física dinâmica): cria o mundo SOB DEMANDA na 1ª vez que um nó
  // `rapierBody` aparece (carrega o WASM via dynamic import) e registra o sistema
  // uma vez só. `physicsPaused` pausa no editor (não simula no F2). Ver ADR-0061.
  let rapierPhysics: RapierPhysics | undefined;
  const ensureRapier = async (): Promise<void> => {
    if (rapierPhysics) return;
    rapierPhysics = await RapierPhysics.create();
    const s = new RapierPhysicsSystem(rapierPhysics);
    if (options.physicsPaused) s.pauseWhen = options.physicsPaused;
    world.addSystem(s);
  };

  for (const node of placed) {
    // Scripts anexados (ADR-0085): overlay (`data.scripts[id]`) VENCE o nó (`node.scripts`).
    // Vale pra QUALQUER tipo de nó — entidade dedicada com o Object3D do nó. O
    // ScriptHostSystem (adicionado pelo jogo, com o contexto) roda no Play.
    const scriptDecls = editorScripts[node.id] ?? (node as { scripts?: ScriptDecl[] }).scripts;
    if (scriptDecls && scriptDecls.length) {
      const sObj = byId.get(node.id);
      if (sObj) {
        const e = world.createEntity();
        e.addComponent(new ScriptComponent(sObj, scriptDecls));
      }
    }

    // Sprite animado: acopla o SpriteAnimationComponent (stashed em userData)
    // a uma entidade ECS e liga o SpriteAnimationSystem (uma vez só).
    if (node.type === 'sprite') {
      const sObj = byId.get(node.id)!;
      const anim = (sObj.userData as Record<string, unknown>)['cortexSpriteAnim'] as
        | SpriteAnimationComponent
        | undefined;
      if (anim) {
        const e = world.createEntity();
        e.addComponent(new Object3DComponent(sObj));
        e.addComponent(anim);
        if (!world.hasSystem(SpriteAnimationSystem)) world.addSystem(new SpriteAnimationSystem());
      }
      continue;
    }
    // Terreno: vira entidade colidível (sólido por padrão) + liga o
    // TerrainCollisionSystem (uma vez) — os corpos ficam em cima da superfície.
    if (node.type === 'terrain') {
      const tObj = byId.get(node.id)!;
      const terrain = (tObj.userData as Record<string, unknown>)['cortexTerrain'] as Terrain | undefined;
      if (terrain) {
        const e = world.createEntity();
        e.addComponent(new TerrainComponent(terrain, tObj));
        if (!world.hasSystem(TerrainCollisionSystem)) world.addSystem(new TerrainCollisionSystem());
      }
      continue;
    }
    if (node.type !== 'model' && node.type !== 'primitive' && node.type !== 'mesh') continue;
    // Collider efetivo: overlay do editor (autorado) > nó (`collider`) > preset
    // do `role` no kit (ADR-0053). A overlay VENCE o código — pra a edição/
    // remoção no Inspector ter efeito (ver SPEC-0058).
    const kitPreset =
      node.type === 'model' ? kitAssetFor(options.kit, node.url)?.collider : undefined;
    const colliderCfg = editorColliders[node.id] ?? node.collider ?? kitPreset;
    const obj = byId.get(node.id)!;

    // Tipo de corpo: override do Inspector (overlay `data.physics`) é AUTORITATIVO
    // — sobrescreve o que o nó/código declara. `player` NÃO é um override do
    // Inspector (só o nó declara); sem override, deriva do nó.
    const phys = editorPhysics[node.id] as PhysicsOverride | undefined;

    // Corpo rígido do Rapier (física dinâmica 3D): override 'rigid' do Inspector
    // (autoritativo) OU o nó `rapierBody` (quando não há override dizendo outra
    // coisa). Cria o componente + garante o mundo/sistema (lazy). Vence a 2.5D.
    const rapierCfg: RapierBodyConfig | undefined =
      phys?.type === 'rigid'
        ? (phys.rapier ?? node.rapierBody ?? {})
        : !phys && node.rapierBody
          ? node.rapierBody
          : undefined;
    if (node.rapierBody || phys) {
      debug('scene', 'nó', node.id, 'rapierBody=', node.rapierBody, 'override=', phys, '=> rapierCfg=', rapierCfg);
    }
    if (rapierCfg) {
      await ensureRapier();
      const e = world.createEntity();
      e.addComponent(new Object3DComponent(obj));
      e.addComponent(new RapierBodyComponent(rapierCfg));
      continue;
    }

    if (!phys && node.player) {
      // Mapa ação→clipe do player: overlay (editor) > nó (`animations`) — auto-map
      // por nome completa o que faltar dentro do createPlatformerEntity.
      const playerAnim =
        node.type === 'model' && node.player ? (editorPlayerAnim[node.id] ?? node.animations) : undefined;
      createPlatformerEntity(world, obj, node, colliderCfg, playerAnim);
      continue;
    }

    const type: BodyType =
      phys?.type ?? (node.character ? 'character' : colliderCfg ? 'static' : 'none');

    if (type === 'character') {
      // Character (UPBGE): cápsula + gravidade + pulo. Aterra num piso plano
      // (estável, sem raycast) em `groundY` — default 0 (o chão), então colocar o
      // personagem no alto faz ele CAIR até 0. Edite groundY pra outro piso.
      const cfg = phys?.character ?? node.character ?? {};
      const e = world.createEntity();
      e.addComponent(new TransformComponent(obj.position.x, obj.position.y, obj.position.z, obj.rotation.y));
      e.addComponent(new Object3DComponent(obj));
      // footOffset: distância da origem do mesh até os pés (base). Primitivas têm
      // origem no centro → sem isso o mesh AFUNDA metade no chão (a física ancora os
      // pés). Modelos com origem nos pés → ~0. Ver CharacterBodyComponent.
      const footOffset = Math.max(0, obj.position.y - getWorldBounds(obj).bottomY);
      e.addComponent(new CharacterBodyComponent({ ...cfg, groundY: cfg.groundY ?? 0, footOffset }));
      // PERF: o personagem é uma malha SKINADA (raycast por vértice com os ossos é
      // caríssimo na CPU) e NUNCA é obstáculo (câmera/chão/carro). Desliga o raycast
      // dele — o que derrubava o FPS no play. A seleção no editor usa o fallback por
      // bbox (ObjectEditSystem), então continua clicável.
      obj.traverse((o) => {
        if ((o as { isMesh?: boolean }).isMesh) o.raycast = (): void => {};
      });
      ensureCharacterSystems(world, [three], options.physicsPaused);
    } else if (type === 'static') {
      // Estático sólido: collider de plataforma. Sem dims em lugar nenhum (ex.: o
      // Inspector marcou Estático num objeto "pelado"), deriva do bbox dentro do
      // createPlatformerEntity passando um collider sólido mínimo.
      createPlatformerEntity(world, obj, node, colliderCfg ?? { solid: true });
      // Marca SÓLIDO: o CharacterPhysicsSystem trata como PAREDE (colisão horizontal
      // por cápsula). Sem isso, o player (Character/raycast) atravessa o blockout
      // estático — o Collider2D acima é do mundo 2.5D, que o Character ignora.
      // `solid: false` é GATILHO (ADR-0220): declara "não sou parede", então NÃO
      // marca — senão o poder do kart-racer entrava no trimesh da pista e o carro
      // batia nele em vez de coletar.
      if (colliderCfg?.solid !== false) {
        (obj.userData as Record<string, unknown>)['cortexSolid'] = true;
      }
    }
    // type === 'none' → nenhuma física (override pode ter DESLIGADO um collider do código).
  }
}

/**
 * Registra (uma vez) o {@link CharacterPhysicsSystem} (gravidade/pulo + colisão de
 * chão por raycast na cena + piso `groundY` de fallback) no mundo. `roots` =
 * raízes da cena pra colisão real (tipo Unity). `paused` vira o `pauseWhen` do
 * sistema (ex.: `() => game.editorActive`) pra o personagem não cair durante a
 * edição no F2.
 */
function ensureCharacterSystems(world: World, roots: Object3D[], paused?: () => boolean): void {
  if (!world.hasSystem(CharacterPhysicsSystem)) {
    const s = new CharacterPhysicsSystem(roots);
    if (paused) s.pauseWhen = paused;
    world.addSystem(s);
  }
}

/**
 * Cria a entidade ECS de um nó de plataforma — **acoplada à mesh** (Object3D +
 * Transform + Collider2D), então o collider e o objeto movem juntos. `col` é a
 * config de collider resolvida (código `node.collider` tem precedência sobre o
 * overlay do editor; ver {@link overlayColliders}).
 */
function createPlatformerEntity(
  world: World,
  obj: Object3D,
  node: Extract<SceneNode, { type: 'model' | 'primitive' | 'mesh' }>,
  col: ColliderConfig | undefined,
  playerAnimations?: Record<string, string>,
): Entity {
  const e = world.createEntity();
  // rotationY do Object3D (já com override do overlay aplicado) entra no Transform —
  // senão o Object3DSyncSystem zera a rotação Y restaurada todo frame (rotação
  // editada no editor se perdia ao recarregar). pos idem; rotX/Z ficam no Object3D.
  e.addComponent(new TransformComponent(obj.position.x, obj.position.y, obj.position.z, obj.rotation.y));
  e.addComponent(new Object3DComponent(obj));

  const shape = col?.shape ?? 'box';
  const points = shape === 'heightfield' ? col?.points : undefined;

  let halfW: number;
  let halfH: number;
  // Offset do CORPO real em relação ao pivô (SPEC-0161): modelos de kit com
  // origem na ARESTA de encaixe têm o bbox todo de um lado só — sem isto, o
  // collider/gizmo ficava centrado no pivô, deslocado meia-peça do corpo
  // (parecia "uma plataforma dentro da outra" no editor do Mundo 4).
  let boundsOffX = 0;
  let boundsOffY = 0;
  if (points && points.length > 0) {
    // Heightfield: bbox derivado dos pontos (broadphase/gizmo).
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [px, py] of points) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    halfW = (maxX - minX) / 2;
    halfH = Math.max((maxY - minY) / 2, 0.01);
  } else if (col?.width !== undefined && col?.height !== undefined) {
    halfW = col.width / 2;
    halfH = col.height / 2;
  } else {
    const b = getWorldBounds(obj);
    halfW = b.size.x / 2;
    halfH = b.size.y / 2;
    boundsOffX = b.center.x - obj.position.x;
    boundsOffY = b.center.y - obj.position.y;
  }
  const offX = (col?.offsetX ?? 0) + boundsOffX;
  const offY = (col?.offsetY ?? 0) + boundsOffY;

  if (node.player) {
    // Player: collider não-sólido (não é parede) + corpo + alvo da câmera.
    e.addComponent(new Collider2DComponent(halfW, halfH, false, false, offX, offY, shape, points));
    const p = typeof node.player === 'object' ? node.player : {};
    e.addComponent(new PlatformerBodyComponent(p.moveSpeed, p.jumpSpeed, p.gravity, p.maxFall));
    e.addComponent(new FollowCameraTargetComponent());
    // Animação por ação: se o modelo tem clipes, o player ganha o mapa ação→clipe
    // — APENAS o que estiver EXPLÍCITO (JSON `animations` ou overlay do editor).
    // NÃO auto-mapeia em runtime (nada escondido): mapa vazio = sem animação
    // (animação não é obrigatória). A inferência por nome é uma conveniência do
    // editor (botão "Auto-mapear") que GRAVA o resultado — ou a IA escreve no JSON.
    const animator = (obj.userData as Record<string, unknown>)['cortexAnim'] as
      | { clipNames(): string[] }
      | undefined;
    if (animator) {
      e.addComponent(new PlayerAnimatorComponent({ ...(playerAnimations ?? {}) }));
    }
  } else if (col) {
    e.addComponent(
      new Collider2DComponent(halfW, halfH, col.solid ?? true, col.oneWay ?? false, offX, offY, shape, points),
    );
  }
  return e;
}
