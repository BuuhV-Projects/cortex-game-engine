/** Cria o `Object3D` de cada nó da cena (SPEC-0830). */
import {
  Mesh,
  Group,
  BoxGeometry,
  CylinderGeometry,
  PlaneGeometry,
  SphereGeometry,
  MeshStandardMaterial,
  MeshBasicMaterial,
  DoubleSide,
  DirectionalLight,
  HemisphereLight,
  AmbientLight,
  type Object3D,
  type PerspectiveCamera,
  type OrthographicCamera,
} from 'three';
import { Scene } from '../core/Scene.js';
import { loadGLB, loadTexture, instance, placeOnGround, setShadows } from './SceneAssets.js';
import { createSprite } from './Sprite.js';
import { Spritesheet, createAnimatedSprite } from './Spritesheet.js';
import { SpriteAnimationComponent } from '../components/SpriteAnimationComponent.js';
import { SpriteAnimationSystem } from '../systems/SpriteAnimationSystem.js';
import { Water } from './Water.js';
import { ParticleEmitter } from './Particles.js';
import { toBufferGeometry, type EditableMesh } from '../probuilder/EditableMesh.js';
import { buildShape } from '../probuilder/shapes.js';
import { Terrain } from './Terrain.js';
import { applyRoad, buildRoads, makeRoad, moldTerrainToRoads } from './RoadBuild.js';
import { Vegetation, makePlaceholderVegetation } from './Vegetation.js';
import { debug } from '../core/debug.js';
import { type SceneNode } from './SceneDefinition.js';

/**
 * Instancia UM nó de cena e o adiciona à `scene` (modelo `.glb`, primitiva, luz
 * ou água), já nomeado por `id` e com `place`/`transform` aplicado. Usado pelo
 * {@link buildScene} e pelo editor pra **adicionar um objeto ao vivo** (F2).
 *
 * Nota: água adicionada por aqui não é animada (sem o tick do `buildScene`) até
 * recarregar — adicionar água ao vivo é caso raro.
 *
 * @returns O `Object3D` criado, ou `null` se o tipo for desconhecido.
 */
export async function addSceneNode(scene: Scene, node: SceneNode): Promise<Object3D | null> {
  const three = scene.getThreeScene();
  const obj = await instantiate(node, scene, three);
  // Estrada criada ao vivo (F2): gera a pista e remolda os terrenos (SPEC-0631 §6).
  if (obj && node.type === 'road') {
    await applyRoad(obj as Mesh, node, three);
    moldTerrainToRoads(three);
  }
  // Mesma garantia do buildScene: o objeto pode ser raycastado no mesmo tick em
  // que foi adicionado (antes do próximo render), então o matrixWorld da subtree
  // precisa estar computado já.
  obj?.updateMatrixWorld(true);
  return obj;
}

export async function instantiate(
  node: SceneNode,
  scene: Scene,
  three: import('three').Scene,
  waters?: Water[],
  meshGeometry?: EditableMesh,
  camera?: import('three').PerspectiveCamera | import('three').OrthographicCamera,
  emitters?: ParticleEmitter[],
): Promise<Object3D | null> {
  let obj: Object3D;
  switch (node.type) {
    case 'model':
      obj = instance(await loadGLB(node.url), { castShadow: node.castShadow, receiveShadow: node.receiveShadow });
      three.add(obj);
      applyPlacement(obj, node);
      break;
    case 'primitive':
      obj = makePrimitive(node);
      three.add(obj);
      applyPlacement(obj, node);
      break;
    case 'mesh':
      obj = makeEditableMesh(node, meshGeometry);
      three.add(obj);
      applyPlacement(obj, node);
      break;
    case 'vegetation':
      obj = await makeVegetation(node);
      three.add(obj);
      applyPlacement(obj, node);
      break;
    case 'light':
      obj = makeLight(node);
      three.add(obj);
      break;
    case 'underlay':
      obj = await makeUnderlay(node);
      three.add(obj);
      applyPlacement(obj, node);
      break;
    case 'water': {
      const water = new Water(scene, {
        style: node.style,
        waveHeight: node.waveHeight,
        waveLength: node.waveLength,
        waveSpeed: node.waveSpeed,
        foamStrength: node.foamStrength,
        foamWidth: node.foamWidth,
        segments: node.segments,
        y: node.y,
        color: node.color,
        causticsUrl: node.causticsUrl,
        repeat: node.repeat,
        causticsIntensity: node.causticsIntensity,
        flowSpeed: node.flowSpeed,
        size: node.size,
        // Mar "infinito": segue a câmera (a borda quadrada some no fog). Requer a
        // câmera; sem ela, plano fixo. Data-driven: `follow: false` no nó = fixo.
        camera,
        follow: node.follow,
      });
      waters?.push(water);
      obj = water.mesh;
      break;
    }
    case 'particles': {
      // Emissor de efeito (ADR-0168): a textura é opcional — sem ela o emissor
      // gera o disco suave por código, então efeito não exige asset novo.
      const emitter = new ParticleEmitter({
        max: node.max,
        rate: node.rate,
        burst: node.burst,
        loop: node.loop,
        life: node.life,
        size: node.size,
        speed: node.speed,
        spin: node.spin,
        direction: node.direction,
        spread: node.spread,
        gravity: node.gravity,
        drag: node.drag,
        color: node.color,
        opacity: node.opacity,
        blending: node.blending,
        texture: node.texture ? await loadTexture(node.texture, false) : undefined,
      });
      emitters?.push(emitter);
      obj = emitter.object;
      three.add(obj);
      applyPlacement(obj, node);
      break;
    }
    case 'sprite': {
      const texture = await loadTexture(node.url, node.pixelated !== false);
      obj = makeSprite(node, texture);
      three.add(obj);
      applyPlacement(obj, node);
      break;
    }
    case 'terrain': {
      const terrain = new Terrain({
        size: node.size,
        resolution: node.resolution,
        heights: node.heights,
        color: node.color,
      });
      obj = terrain.mesh; // o controlador fica em mesh.userData.cortexTerrain (editor esculpe)
      three.add(obj);
      applyPlacement(obj, node);
      break;
    }
    case 'road':
      obj = makeRoad(node); // geometria no pós-passo buildRoads (precisa dos terrenos)
      three.add(obj);
      break;
    case 'background':
      // Backdrop precisa da câmera — é criado no buildScene, não por aqui.
      throw new Error('Nó background não é instanciável isoladamente (use buildScene com options.camera).');
  }
  obj.name = node.id;
  if ((node as { visible?: boolean }).visible === false) obj.visible = false;
  // Marca como NÓ da cena: o editor só deixa autorar física (collider/character/
  // Rapier) em nós (o overlay reconcilia no boot). Objetos criados em código não
  // têm essa marca → o Inspector bloqueia, pra não enganar com edição que se perde.
  (obj.userData as Record<string, unknown>)['cortexSceneNode'] = true;
  // Guarda o DEF do nó (referência, custo zero): o editor usa pra duplicar o
  // objeto com tudo (url, scripts, collider…) — CTRL+C/CTRL+V (SPEC-0095).
  (obj.userData as Record<string, unknown>)['cortexNodeDef'] = node;
  return obj;
}

/**
 * Cria o mesh de um nó `sprite`: estático ({@link createSprite}) ou animado
 * ({@link createAnimatedSprite}, quando há `animations`). No caso animado, o
 * {@link SpriteAnimationComponent} fica em `userData.cortexSpriteAnim` — o
 * {@link buildScene} (com `world`) o acopla a uma entidade ECS e liga o
 * {@link SpriteAnimationSystem}. A grade vem de `frameWidth/frameHeight` ou de
 * `columns/rows` (derivado do tamanho da textura).
 */
function makeSprite(
  node: Extract<SceneNode, { type: 'sprite' }>,
  texture: import('three').Texture,
): Object3D {
  const img = texture.image as { width?: number; height?: number } | undefined;
  const texW = img?.width ?? 0;
  const texH = img?.height ?? 0;
  const animations = node.animations;
  const columns = node.columns;
  const rows = node.rows;
  const common = {
    pixelsPerUnit: node.pixelsPerUnit,
    width: node.width,
    height: node.height,
    alphaTest: node.alphaTest,
  };

  if (animations && Object.keys(animations).length > 0) {
    const frameWidth = Math.max(1, node.frameWidth ?? (columns ? Math.floor(texW / columns) : texW));
    const frameHeight = Math.max(1, node.frameHeight ?? (rows ? Math.floor(texH / rows) : texH));
    const sheet = new Spritesheet(texture, {
      frameWidth,
      frameHeight,
      ...(columns ? { columns } : {}),
      ...(rows ? { rows } : {}),
    });
    const { sprite, animation } = createAnimatedSprite(sheet, animations, {
      ...common,
      initial: node.initial,
    });
    (sprite.userData as Record<string, unknown>)['cortexSpriteAnim'] = animation;
    return sprite;
  }

  return createSprite(texture, { ...common, pixelated: node.pixelated });
}

/** Aplica `place` (grounding) ou `transform` (pose direta) a um mesh. */
function applyPlacement(obj: Object3D, node: { place?: unknown; transform?: unknown }): void {
  const place = node.place as
    | { x?: number; y?: number; z?: number; rotY?: number; scale?: number }
    | undefined;
  const transform = node.transform as
    | { position?: number[]; rotation?: number[]; scale?: number | number[] }
    | undefined;
  if (place) {
    placeOnGround(obj, place);
  } else if (transform) {
    if (transform.position) obj.position.set(transform.position[0]!, transform.position[1]!, transform.position[2]!);
    if (transform.rotation) obj.rotation.set(transform.rotation[0]!, transform.rotation[1]!, transform.rotation[2]!);
    if (transform.scale !== undefined) {
      if (typeof transform.scale === 'number') obj.scale.setScalar(transform.scale);
      else obj.scale.set(transform.scale[0]!, transform.scale[1]!, transform.scale[2]!);
    }
  }
}

/**
 * Underlay — plano texturizado deitado no chão (imagem de referência pra blockout).
 * `userData.cortexUnderlay` aponta pra o mesh (o Inspector edita material/altura).
 */
async function makeUnderlay(node: Extract<SceneNode, { type: 'underlay' }>): Promise<Object3D> {
  const size = node.size ?? 128;
  const mat = new MeshBasicMaterial({
    transparent: true,
    opacity: node.opacity ?? 0.6,
    depthWrite: false,
    depthTest: false, // overlay: desenha SEM testar profundidade → sem z-fight com o terreno
    toneMapped: false, // a referência sai com a cor da imagem (sem ACES)
    side: DoubleSide,
  });
  if (node.image) mat.map = await loadTexture(node.image, false);
  const plane = new Mesh(new PlaneGeometry(size, size), mat);
  plane.rotation.x = -Math.PI / 2; // deita no plano XZ (chão)
  plane.position.y = node.height ?? 0.05;
  plane.renderOrder = 10; // desenha por cima da cena (translúcido); blockouts aparecem através
  plane.raycast = () => {}; // clica ATRAVÉS → dá pra posicionar blockouts por cima
  const group = new Group();
  group.add(plane);
  const ud = group.userData as Record<string, unknown>;
  ud['cortexUnderlay'] = plane;
  ud['cortexUnderlayImage'] = node.image ?? '';
  return group;
}

function makePrimitive(node: Extract<SceneNode, { type: 'primitive' }>): Mesh {
  const s = node.size;
  const dims: [number, number, number] =
    s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : [s[0], s[1], s[2]];
  let geometry;
  switch (node.shape) {
    case 'cylinder':
      geometry = new CylinderGeometry(dims[0] / 2, dims[0] / 2, dims[1], 32);
      break;
    case 'plane':
      geometry = new PlaneGeometry(dims[0], dims[2] || dims[0]);
      break;
    case 'sphere':
      geometry = new SphereGeometry(dims[0] / 2, 32, 16);
      break;
    default:
      geometry = new BoxGeometry(dims[0], dims[1], dims[2]);
  }
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({
      color: node.color ?? 0xcccccc,
      roughness: node.roughness ?? 1,
      metalness: node.metalness ?? 0,
    }),
  );
  if (node.shape === 'plane') mesh.rotation.x = -Math.PI / 2;
  mesh.castShadow = node.castShadow ?? true;
  mesh.receiveShadow = node.receiveShadow ?? true;
  return mesh;
}

/**
 * Cria o mesh de um nó `mesh` (blockout editável — SPEC-0071). Precedência da
 * geometria: `geomOverride` (overlay do editor) > geometria explícita do nó
 * (`positions`/`faces`) > receita `shape` > cubo default. Flat-shaded + DoubleSide
 * (look facetado, sem fragilidade de winding). Os **mapas de picking** e a malha
 * lógica ficam em `userData.cortexMesh` (a edição de elementos lê daqui).
 */
function makeEditableMesh(node: Extract<SceneNode, { type: 'mesh' }>, geomOverride?: EditableMesh): Mesh {
  const logical: EditableMesh =
    geomOverride ??
    (node.positions && node.faces
      ? { positions: node.positions as EditableMesh['positions'], faces: node.faces }
      : node.shape
        ? buildShape(node.shape.kind, node.shape.params)
        : buildShape('cube'));
  const { geometry, maps } = toBufferGeometry(logical);
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({
      color: node.color ?? 0xb0b4bd,
      roughness: node.roughness ?? 1,
      metalness: node.metalness ?? 0,
      side: DoubleSide,
    }),
  );
  mesh.castShadow = node.castShadow ?? true;
  mesh.receiveShadow = node.receiveShadow ?? true;
  (mesh.userData as Record<string, unknown>)['cortexMesh'] = { logical, maps };
  return mesh;
}

/**
 * **Vegetação instanciada** (SPEC-0077): carrega o `.glb` do `model` (ou um placeholder
 * procedural se omitido), cria a {@link Vegetation} (uma {@link InstancedMesh} por
 * sub-malha) e espalha as `instances` do nó. O controlador fica em
 * `group.userData.cortexVegetation` — o pincel do editor espalha/apaga por ali.
 */
async function makeVegetation(node: Extract<SceneNode, { type: 'vegetation' }>): Promise<Object3D> {
  // Modelo `.glb` quando houver; se faltar/falhar, cai no placeholder (não quebra a cena).
  let source: Object3D;
  if (node.model) {
    try {
      source = instance(await loadGLB(node.model), { castShadow: true });
    } catch {
      debug('vegetation', 'modelo falhou, usando placeholder:', node.model);
      source = makePlaceholderVegetation(node.kind ?? 'tree');
    }
  } else {
    source = makePlaceholderVegetation(node.kind ?? 'tree');
  }
  const veg = new Vegetation(source, node.capacity ?? 8192);
  setShadows(veg.group, { castShadow: node.castShadow, receiveShadow: node.receiveShadow }); // omitido = fica o do modelo (SPEC-0830)
  if (node.instances && node.instances.length) veg.setInstances(node.instances);
  const ud = veg.group.userData as Record<string, unknown>;
  ud['cortexVegetation'] = veg;
  ud['cortexVegetationKind'] = node.kind ?? (node.model ? 'model' : 'tree');
  // Colisão (player não atravessa os troncos). Default: liga, exceto grama.
  if (node.collide ?? node.kind !== 'grass') ud['cortexSolid'] = true;
  return veg.group;
}

function makeLight(node: Extract<SceneNode, { type: 'light' }>): Object3D {
  if (node.light === 'hemisphere') {
    return new HemisphereLight(node.color ?? 0x9fd6ee, node.groundColor ?? 0xb6e2a8, node.intensity ?? 0.6);
  }
  if (node.light === 'ambient') {
    return new AmbientLight(node.color ?? 0xffffff, node.intensity ?? 0.2);
  }
  const sun = new DirectionalLight(node.color ?? 0xfff2cc, node.intensity ?? 3);
  const p = node.position ?? [35, 55, 25];
  sun.position.set(p[0], p[1], p[2]);
  if (node.castShadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    const cam = sun.shadow.camera;
    cam.left = -60;
    cam.right = 60;
    cam.top = 60;
    cam.bottom = -60;
    cam.near = 1;
    cam.far = 240;
    cam.updateProjectionMatrix();
  }
  return sun;
}
