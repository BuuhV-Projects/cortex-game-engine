/**
 * O terreno como grade de alturas no Rapier (SPEC-0759): no WASM, o raio no heightfield acerta onde acertava no
 * trimesh do mesmo `Terrain` (morros, corte das estradas, bordas e dois ladrilhos lado a lado), e o nó com giro cai
 * no trimesh.
 */
import { describe, expect, it } from 'vitest';
import { Object3D } from 'three';
import { RapierPhysics } from '../../src/physics/RapierPhysics.js';
import { rapier } from '../../src/physics/rapierRuntime.js';
import { terrainHeightfield } from '../../src/physics/terrainHeightfield.js';
import { Terrain } from '../../src/scene/Terrain.js';
import { heightfieldTrimesh } from '../../native/js/src/shims/rapier-compat-heightfield.js';

const WIDTH = 260;
const DEPTH = 180;
const RES = 32;
/** Ladrilho deslocado, como os regionais. */
const OFFSET = { x: 1000, y: 5, z: -300 };
const RAY_TOP = 120;
const RAY_REACH = 400;
const RANDOM_RAYS = 400;
/** O X do parry sai em float, o do `Terrain` em double → float: diferença de arredondamento. */
const TOI_TOLERANCE = 1e-3;
const SEED = 759;
const LCG_A = 1664525;
const LCG_C = 1013904223;
const UINT32 = 2 ** 32;
const XYZ = 3;

/** Morros e um degrau (o da estrada cortada). */
function hills(res = RES): Float32Array {
  const n = res + 1;
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) h[j * n + i] = 12 * Math.sin(i * 0.4) * Math.cos(j * 0.3) + (i > res / 2 ? 3 : 0) + j * 0.2;
  }
  return h;
}

function tile(x: number, z: number, heights = hills()): Terrain {
  const t = new Terrain({ size: [WIDTH, DEPTH], resolution: RES, heights });
  t.mesh.position.set(x, OFFSET.y, z);
  t.mesh.updateMatrixWorld(true);
  return t;
}

function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, LCG_A) + LCG_C) >>> 0;
    return s / UINT32;
  };
}

/** Distância do raio de cima para baixo em (x, z), ou `null`. */
function down(physics: RapierPhysics, x: number, z: number): number | null {
  const R = rapier();
  const hit = physics.world.castRay(new R.Ray({ x, y: RAY_TOP, z }, { x: 0, y: -1, z: 0 }), RAY_REACH, true) as
    | { timeOfImpact?: number; toi?: number }
    | null;
  return hit ? (hit.timeOfImpact ?? hit.toi ?? null) : null;
}

/** Raio inclinado qualquer, para o teste não depender só do vertical. */
function slanted(physics: RapierPhysics, o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number | null {
  const R = rapier();
  const hit = physics.world.castRay(new R.Ray(o, d), RAY_REACH, true) as { timeOfImpact?: number; toi?: number } | null;
  return hit ? (hit.timeOfImpact ?? hit.toi ?? null) : null;
}

function expectSame(a: number | null, b: number | null): void {
  expect(a === null).toBe(b === null);
  if (a !== null && b !== null) expect(Math.abs(a - b)).toBeLessThan(TOI_TOLERANCE);
}

describe('terreno como heightfield (SPEC-0759)', () => {
  it('a grade sai em column-major com a escala e a translação do nó', () => {
    const t = tile(OFFSET.x, OFFSET.z);
    const g = terrainHeightfield(t.mesh)!;
    expect(g.rows).toBe(RES);
    expect(g.cols).toBe(RES);
    expect(g.scale).toEqual({ x: WIDTH, y: 1, z: DEPTH });
    expect(g.translation).toEqual(OFFSET);
    const n = RES + 1;
    const pos = t.mesh.geometry.attributes['position']!;
    // vértice (i = 5 em X, j = 7 em Z) → heights[j + i·n]
    expect(g.heights[7 + 5 * n]).toBe(pos.getY(7 * n + 5));
  });

  it('raios verticais e inclinados acertam o mesmo que o trimesh, com o corte das estradas', async () => {
    const t = tile(OFFSET.x, OFFSET.z);
    const delta = new Float32Array((RES + 1) ** 2).fill(-0.75); // corte e aterro (SPEC-0631): muda só o Y
    t.setRoadMolding(delta);
    t.mesh.updateMatrixWorld(true);
    const trimesh = await RapierPhysics.create();
    trimesh.addTrimeshFromObject(t.mesh);
    const grid = await RapierPhysics.create();
    grid.addTerrainFromObject(t.mesh);
    for (const p of [trimesh, grid]) p.step(); // o passo atualiza o pipeline de consulta
    const rnd = random(SEED);
    let hits = 0;
    for (let k = 0; k < RANDOM_RAYS; k++) {
      const x = OFFSET.x + (rnd() - 0.5) * WIDTH * 1.1;
      const z = OFFSET.z + (rnd() - 0.5) * DEPTH * 1.1;
      const a = down(trimesh, x, z);
      expectSame(a, down(grid, x, z));
      if (a !== null) hits++;
      const o = { x, y: RAY_TOP, z };
      const d = { x: rnd() - 0.5, y: -1, z: rnd() - 0.5 };
      expectSame(slanted(trimesh, o, d), slanted(grid, o, d));
    }
    expect(hits).toBeGreaterThan(RANDOM_RAYS / 2);
  });

  it('dois ladrilhos lado a lado: a borda comum não tem fresta', async () => {
    const left = tile(OFFSET.x, OFFSET.z);
    const right = tile(OFFSET.x + WIDTH, OFFSET.z);
    const physics = await RapierPhysics.create();
    physics.addTerrainFromObject(left.mesh);
    physics.addTerrainFromObject(right.mesh);
    physics.step();
    const seam = OFFSET.x + WIDTH / 2;
    for (let k = 0; k <= RES; k++) {
      const z = OFFSET.z + (k / RES - 0.5) * DEPTH * 0.98;
      for (const dx of [-1e-3, 0, 1e-3]) expect(down(physics, seam + dx, z)).not.toBeNull();
    }
  });

  it('nó com giro não vira grade e cai no trimesh', async () => {
    const t = tile(OFFSET.x, OFFSET.z);
    t.mesh.rotation.y = Math.PI / 2;
    t.mesh.updateMatrixWorld(true);
    expect(terrainHeightfield(t.mesh)).toBeNull();
    const physics = await RapierPhysics.create();
    const parent = new Object3D();
    parent.add(t.mesh);
    physics.addTerrainFromObject(parent);
    physics.step();
    expect(physics.world.colliders.len()).toBe(1);
    expect(down(physics, OFFSET.x, OFFSET.z)).not.toBeNull();
  });

  it('Rapier sem ColliderDesc.heightfield (shim do Studio anterior): o terreno cai no trimesh', async () => {
    const t = tile(OFFSET.x, OFFSET.z);
    const desc = rapier().ColliderDesc as unknown as Record<string, unknown>;
    const original = desc['heightfield'];
    const physics = await RapierPhysics.create();
    const trimesh = await RapierPhysics.create();
    trimesh.addTrimeshFromObject(t.mesh);
    try {
      desc['heightfield'] = undefined;
      physics.addTerrainFromObject(t.mesh);
    } finally {
      desc['heightfield'] = original;
    }
    for (const p of [physics, trimesh]) p.step();
    expect(physics.world.colliders.len()).toBe(1);
    const rnd = random(SEED);
    for (let k = 0; k < RANDOM_RAYS / 4; k++) {
      const x = OFFSET.x + (rnd() - 0.5) * WIDTH;
      const z = OFFSET.z + (rnd() - 0.5) * DEPTH;
      expectSame(down(physics, x, z), down(trimesh, x, z));
    }
  });

  it('o trimesh do shim para o host sem colliderHeightfield acerta o mesmo que o heightfield', async () => {
    const t = tile(OFFSET.x, OFFSET.z);
    const g = terrainHeightfield(t.mesh)!;
    const grid = await RapierPhysics.create();
    grid.addHeightfield(g);
    const mesh = heightfieldTrimesh({ nrows: g.rows, ncols: g.cols, heights: g.heights, scale: g.scale });
    const flat = new Float32Array(mesh.vertices);
    for (let k = 0; k < flat.length; k += XYZ) {
      flat[k] += g.translation.x;
      flat[k + 1] += g.translation.y;
      flat[k + 2] += g.translation.z;
    }
    const trimesh = await RapierPhysics.create();
    trimesh.addTrimesh(flat, mesh.indices);
    for (const p of [grid, trimesh]) p.step();
    const rnd = random(SEED + 1);
    for (let k = 0; k < RANDOM_RAYS; k++) {
      const x = OFFSET.x + (rnd() - 0.5) * WIDTH * 1.1;
      const z = OFFSET.z + (rnd() - 0.5) * DEPTH * 1.1;
      expectSame(down(grid, x, z), down(trimesh, x, z));
      const d = { x: rnd() - 0.5, y: -1, z: rnd() - 0.5 };
      expectSame(slanted(grid, { x, y: RAY_TOP, z }, d), slanted(trimesh, { x, y: RAY_TOP, z }, d));
    }
  });

  it('nó que não é terreno não vira grade', () => {
    const t = tile(0, 0);
    delete (t.mesh.userData as Record<string, unknown>)['cortexTerrain'];
    expect(terrainHeightfield(t.mesh)).toBeNull();
  });
});
