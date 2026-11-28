/**
 * Grade de alturas no shim do Rapier nativo (SPEC-0759): o `ColliderDesc.heightfield` do rapier3d-compat chega ao
 * `__rapierNative.colliderHeightfield` com as linhas, as colunas, as alturas (o mesmo array, sem cópia) e a escala;
 * o trimesh e as formas simples seguem pelos caminhos de antes.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ColliderDesc, RigidBodyDesc, World } from '../../native/js/src/shims/rapier-compat.js';

interface NativeBridge {
  __rapierNative?: unknown;
}
const g = globalThis as NativeBridge;

const COLLIDER_HANDLE = 42;
const ROWS = 3;
const COLS = 2;
const XYZ = 3;
const TRIS_PER_CELL = 2;

let calls: { fn: string; args: unknown[] }[];

beforeEach(() => {
  let nextBody = 1;
  calls = [];
  g.__rapierNative = {
    worldNew: () => 1,
    worldScratch: () => new Float64Array(32).buffer,
    worldFree: () => {},
    bodyCreate: () => nextBody++,
    colliderShape: (...args: unknown[]) => (calls.push({ fn: 'colliderShape', args }), 1),
    colliderTrimesh: (...args: unknown[]) => (calls.push({ fn: 'colliderTrimesh', args }), 2),
    colliderHeightfield: (...args: unknown[]) => (calls.push({ fn: 'colliderHeightfield', args }), COLLIDER_HANDLE),
  };
});
afterEach(() => {
  delete g.__rapierNative;
});

describe('ColliderDesc.heightfield no host (SPEC-0759)', () => {
  it('vai ao colliderHeightfield com linhas, colunas, alturas e escala', () => {
    const world = new World({ x: 0, y: -9.81, z: 0 });
    const body = world.createRigidBody(RigidBodyDesc.fixed().setTranslation(1, 2, 3));
    const heights = new Float32Array((ROWS + 1) * (COLS + 1));
    world.createCollider(ColliderDesc.heightfield(ROWS, COLS, heights, { x: 260, y: 1, z: 180 }), body);
    expect(calls).toHaveLength(1);
    const [fn, args] = [calls[0]!.fn, calls[0]!.args];
    expect(fn).toBe('colliderHeightfield');
    expect(args[1]).toBe(body.handle);
    expect(args.slice(2, 4)).toEqual([ROWS, COLS]);
    expect(args[4]).toBe(heights);
    expect(args.slice(5)).toEqual([260, 1, 180]);
  });

  it('trimesh e caixa seguem pelos caminhos de antes', () => {
    const world = new World({ x: 0, y: 0, z: 0 });
    const body = world.createRigidBody(RigidBodyDesc.fixed());
    world.createCollider(ColliderDesc.trimesh(new Float32Array(9), new Uint32Array([0, 1, 2])), body);
    world.createCollider(ColliderDesc.cuboid(1, 1, 1), body);
    expect(calls.map((c) => c.fn)).toEqual(['colliderTrimesh', 'colliderShape']);
  });

  it('host sem colliderHeightfield (anterior à SPEC-0759): a grade vai ao colliderTrimesh', () => {
    delete (g.__rapierNative as Record<string, unknown>)['colliderHeightfield'];
    const world = new World({ x: 0, y: 0, z: 0 });
    const body = world.createRigidBody(RigidBodyDesc.fixed());
    const heights = new Float32Array((ROWS + 1) * (COLS + 1));
    world.createCollider(ColliderDesc.heightfield(ROWS, COLS, heights, { x: 260, y: 1, z: 180 }), body);
    expect(calls.map((c) => c.fn)).toEqual(['colliderTrimesh']);
    const [, handle, verts, indices] = calls[0]!.args as [number, number, Float32Array, Uint32Array];
    expect(handle).toBe(body.handle);
    expect(verts).toHaveLength((ROWS + 1) * (COLS + 1) * XYZ);
    expect(indices).toHaveLength(ROWS * COLS * TRIS_PER_CELL * XYZ);
  });
});
