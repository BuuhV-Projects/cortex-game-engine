/**
 * O terreno vai ao raycast nativo como grade de alturas (SPEC-0759): o `Terrain` marca a geometria, o roteamento
 * registra pela `addGrid` (sem índice nem BVH), o resto segue pela `addGeometry`, e host sem `addGrid` ou que recusa
 * a grade cai na `addGeometry`.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Matrix4, Mesh, MeshBasicMaterial, type Object3D } from 'three';
import { nativeRoutable, setNativeRaycastBridge, type RaycastBridge } from '../../src/physics/nativeRaycast.js';
import { Terrain } from '../../src/scene/Terrain.js';

const RES = 8;
const SIDE = RES + 1;
const XYZ = 3;

interface GridCall {
  stride: number;
  offset: number;
  columns: number;
  rows: number;
  length: number;
}

function fakeBridge(opts: { grid?: boolean; refuse?: boolean } = {}) {
  let nextId = 0;
  const calls = { addGeometry: 0, grids: [] as GridCall[] };
  const bridge: RaycastBridge = {
    addGeometry: () => (calls.addGeometry++, { id: nextId++ }),
    addInstances: () => ({ id: nextId++ }),
    setInstances: () => true,
    first: () => -1,
  };
  if (opts.grid !== false) {
    bridge.addGrid = (positions, stride, offset, columns, rows) => {
      calls.grids.push({ stride, offset, columns, rows, length: positions.length });
      return opts.refuse ? null : { id: nextId++ };
    };
  }
  return { bridge, calls };
}

/** No export o `matrixWorld.elements` é um Float64Array sobre o espelho (SPEC-0234). */
function float64World(o: Object3D): void {
  o.updateMatrixWorld(true);
  o.matrixWorld.elements = Float64Array.from(o.matrixWorld.elements) as unknown as Matrix4['elements'];
}

function terrain(): Mesh {
  const t = new Terrain({ size: 40, resolution: RES });
  float64World(t.mesh);
  return t.mesh;
}

afterEach(() => setNativeRaycastBridge(undefined));

describe('raycast nativo do terreno como grade (SPEC-0759)', () => {
  it('o Terrain marca a geometria com a resolução', () => {
    expect(terrain().geometry.userData['cortexHeightGrid']).toBe(RES);
  });

  it('o terreno vai pela addGrid; a caixa, pela addGeometry', () => {
    const { bridge, calls } = fakeBridge();
    setNativeRaycastBridge(bridge);
    expect(nativeRoutable(terrain())).toBe(true);
    expect(calls.grids).toEqual([{ stride: XYZ, offset: 0, columns: SIDE, rows: SIDE, length: SIDE * SIDE * XYZ }]);
    expect(calls.addGeometry).toBe(0);
    const box = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    float64World(box);
    expect(nativeRoutable(box)).toBe(true);
    expect(calls.addGeometry).toBe(1);
    expect(calls.grids).toHaveLength(1);
  });

  it('o corte das estradas (posição nova) registra a grade de novo', () => {
    const { bridge, calls } = fakeBridge();
    setNativeRaycastBridge(bridge);
    const t = new Terrain({ size: 40, resolution: RES });
    float64World(t.mesh);
    nativeRoutable(t.mesh);
    t.setRoadMolding(new Float32Array(SIDE * SIDE).fill(-1));
    nativeRoutable(t.mesh);
    expect(calls.grids).toHaveLength(2);
    expect(calls.addGeometry).toBe(0);
  });

  it('host sem addGrid ou que recusa a grade: cai na addGeometry', () => {
    const old = fakeBridge({ grid: false });
    setNativeRaycastBridge(old.bridge);
    expect(nativeRoutable(terrain())).toBe(true);
    expect(old.calls.addGeometry).toBe(1);
    const refusing = fakeBridge({ refuse: true });
    setNativeRaycastBridge(refusing.bridge);
    expect(nativeRoutable(terrain())).toBe(true);
    expect(refusing.calls.grids).toHaveLength(1);
    expect(refusing.calls.addGeometry).toBe(1);
  });

  it('geometria com a marca mas fora da grade (vértices a mais) vai pela addGeometry', () => {
    const { bridge, calls } = fakeBridge();
    setNativeRaycastBridge(bridge);
    const box = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
    box.geometry.userData['cortexHeightGrid'] = RES;
    float64World(box);
    nativeRoutable(box);
    expect(calls.grids).toHaveLength(0);
    expect(calls.addGeometry).toBe(1);
  });
});
