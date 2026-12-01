// Bancada da água Gerstner (SPEC-0808): uma ilha com relevo, um rio em curva com o canal escavado (a lâmina em seções
// de 2 m, como o `riverMesh` do INFERNO) e o oceano em volta. `?view=river` aproxima a câmera do rio; `?view=shore`
// mostra a margem do mar; `?water=0` esconde as duas águas (o braço sem água do A/B de desempenho). A água é a mesma no
// navegador e no export nativo.
// o bundler do export nativo exige cada import numa linha só
import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, Fog, Game, HemisphereLight, Mesh, MeshStandardMaterial, PlaneGeometry, Water, applyMaterial, setWaterLighting } from '../../src/index-runtime.js';

/** Eixo do rio [x, z], da nascente para a foz. */
const RIVER_PATH: [number, number][] = [[-34, -30], [-20, -16], [-8, -10], [4, 4], [10, 20], [22, 34]];
const RIVER_Y = 1.6;
const RIVER_DEPTH = 1.2;
const RIVER_HALF_WIDTH = 3.2;
/** A lâmina passa da borda molhada para sumir sob a margem (m). */
const RIVER_TUCK = 1.6;
const BANK_RAMP = 3;
const SECTION_STEP = 2;
const ISLAND_TOP = 3.6;
const ISLAND_RADIUS = 60;
const ISLAND_SHELF = 14;
const SEABED = -9;
const TERRAIN_SIZE = 180;
const TERRAIN_SEGMENTS = 180;
const SAND = new Color(0xd8c39a);
const WET_SAND = new Color(0x9c8a66);
const GRASS = new Color(0x6f8f4a);
const SUN_POSITION: [number, number, number] = [-40, 60, 30];

const VIEWS: Record<string, { position: [number, number, number]; target: [number, number, number] }> = {
  ocean: { position: [95, 34, 95], target: [0, 0, 0] },
  river: { position: [-14, 9, -28], target: [0, RIVER_Y, 2] },
  shore: { position: [58, 6, 30], target: [30, 0, 10] },
};

/** Ponto do eixo a `s` metros da nascente e `offset` metros para a direita, mais a direção local. */
function axisAt(s: number, offset = 0): { x: number; z: number; dx: number; dz: number } {
  let rest = s;
  for (let i = 0; i + 1 < RIVER_PATH.length; i++) {
    const [ax, az] = RIVER_PATH[i]!;
    const [bx, bz] = RIVER_PATH[i + 1]!;
    const len = Math.hypot(bx - ax, bz - az);
    if (rest <= len || i + 2 === RIVER_PATH.length) {
      const dx = (bx - ax) / len;
      const dz = (bz - az) / len;
      const t = Math.min(rest, len);
      return { x: ax + dx * t - dz * offset, z: az + dz * t + dx * offset, dx, dz };
    }
    rest -= len;
  }
  return { x: 0, z: 0, dx: 1, dz: 0 };
}

const riverLength = RIVER_PATH.slice(1).reduce((sum, [x, z], i) => sum + Math.hypot(x - RIVER_PATH[i]![0], z - RIVER_PATH[i]![1]), 0);

/** Distância do ponto ao eixo do rio. */
function riverDistance(x: number, z: number): number {
  let best = Infinity;
  for (let s = 0; s <= riverLength; s += 1) {
    const p = axisAt(s);
    best = Math.min(best, Math.hypot(x - p.x, z - p.z));
  }
  return best;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Ilha (platô que desce ao fundo do mar) com o canal do rio escavado. */
function terrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z) + Math.sin(x * 0.09) * 3 + Math.cos(z * 0.07) * 3;
  const island = SEABED + (ISLAND_TOP - SEABED) * (1 - smooth(ISLAND_RADIUS - ISLAND_SHELF, ISLAND_RADIUS, r));
  const d = riverDistance(x, z);
  if (island < RIVER_Y || d > RIVER_HALF_WIDTH + BANK_RAMP) return island;
  const bed = RIVER_Y - RIVER_DEPTH;
  return bed + (island - bed) * smooth(RIVER_HALF_WIDTH * 0.5, RIVER_HALF_WIDTH + BANK_RAMP, d);
}

function buildTerrain(): Mesh {
  const geometry = new PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.getAttribute('position');
  const colors: number[] = [];
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const h = terrainHeight(pos.getX(i), pos.getZ(i));
    pos.setY(i, h);
    c.copy(WET_SAND).lerp(SAND, smooth(-1, 1, h)).lerp(GRASS, smooth(2.4, 3.4, h));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
}

/** Lâmina do rio: duas bordas por seção, a cada `SECTION_STEP` m (o `riverMesh` do jogo). */
function buildRiver(): Mesh {
  const positions: number[] = [];
  const index: number[] = [];
  const half = RIVER_HALF_WIDTH + RIVER_TUCK;
  for (let s = 0, k = 0; s <= riverLength; s += SECTION_STEP, k++) {
    const l = axisAt(s, -half);
    const r = axisAt(s, half);
    positions.push(l.x, RIVER_Y, l.z, r.x, RIVER_Y, r.z);
    if (k > 0) {
      const a = (k - 1) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new Mesh(geometry, new MeshStandardMaterial({ color: 0x2e3d37 }));
}

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const game = new Game({ canvas, far: 2000 });
game.maxFps = 0;
const params = new URLSearchParams(location.search);
const showWater = params.get('water') !== '0';
const three = game.scene.getThreeScene();
three.background = new Color(0xa9c8e8);
three.fog = new Fog(0xa9c8e8, 250, 900);
game.scene.add(new HemisphereLight(0xcfe6ff, 0x5a4a32, 1.6));
const sun = new DirectionalLight(0xfff1dc, 2.6);
sun.position.set(...SUN_POSITION);
game.scene.add(sun);
setWaterLighting({ sunDirection: SUN_POSITION, sunColor: 0xfff1dc, skyColor: 0x4f8fd6, horizonColor: 0xa9c8e8 });

game.scene.add(buildTerrain());
const river = buildRiver();
game.scene.add(river);
// o mesmo caminho do nó `mesh` com `material: { type: 'water', flow }` no level.json
applyMaterial(river, { type: 'water', depth: RIVER_DEPTH, flow: RIVER_PATH, flowSpeed: 1.1, color: 0x5fae9c, deepColor: 0x1d3b33 });

const view = VIEWS[params.get('view') ?? 'ocean'] ?? VIEWS.ocean!;
game.camera.position.set(...view.position);
game.camera.lookAt(...view.target);
const ocean = new Water(game.scene, { style: 'ocean', size: 1600, segments: 200, y: 0, camera: game.camera, waveHeight: 0.45 });
ocean.refreshShoreline();
river.visible = showWater;
ocean.mesh.visible = showWater;

game.onUpdate((deltaSeconds) => ocean.update(deltaSeconds));
await game.precompile();
game.start();
