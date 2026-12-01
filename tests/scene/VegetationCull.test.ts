/**
 * Corte por distância da vegetação (SPEC-0806, ADR-0805): só as instâncias próximas da câmera são desenhadas, com
 * encolhimento na borda; as instâncias em si não mudam.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Quaternion, Raycaster, Vector3 } from 'three';
import { Vegetation } from '../../src/scene/Vegetation.js';
import { applyVegetationCulls, compactVisible, distanceCulledCount, sanitizeCull, updateVegetationCulls } from '../../src/scene/vegetationCull.js';
import { VegetationCullSystem } from '../../src/systems/VegetationCullSystem.js';
import { Scene } from '../../src/core/Scene.js';
import { buildScene } from '../../src/scene/SceneBuilder.js';
import type { SceneDefinition } from '../../src/scene/SceneDefinition.js';

const made: Vegetation[] = [];
afterEach(() => {
  for (const v of made.splice(0)) v.dispose();
});

/** Vegetação de cubos com uma instância a cada 10 m no eixo x (x = 0, 10, 20, ...). */
function row(n: number): Vegetation {
  const veg = new Vegetation(new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial()));
  const flat: number[] = [];
  for (let i = 0; i < n; i++) flat.push(i * 10, 0, 0, 0, 1);
  veg.setInstances(flat);
  made.push(veg);
  return veg;
}
const mesh = (v: Vegetation): InstancedMesh => v.group.children[0] as InstancedMesh;
/** Posição x e escala da instância desenhada `i`. */
function drawn(v: Vegetation, i: number): { x: number; s: number } {
  const m = new Matrix4();
  mesh(v).getMatrixAt(i, m);
  const p = new Vector3();
  const s = new Vector3();
  m.decompose(p, new Quaternion(), s);
  return { x: Math.round(p.x * 1000) / 1000, s: Math.round(s.x * 1000) / 1000 };
}

describe('corte por distância da vegetação', () => {
  it('sem corte (ou antes da primeira posição) desenha todas', () => {
    const veg = row(6);
    expect(mesh(veg).count).toBe(6);
    veg.setDistanceCull({ distance: 25 });
    expect(mesh(veg).count).toBe(6);
  });

  it('com a câmera, só as instâncias a menos da distância, na ordem original', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 25 });
    veg.updateDistanceCull(20, 5, 0);
    expect(mesh(veg).count).toBe(5); // x = 0, 10, 20, 30, 40 (50 fica a 30 m)
    expect([0, 1, 2, 3, 4].map((i) => drawn(veg, i).x)).toEqual([0, 10, 20, 30, 40]);
    expect(veg.count).toBe(6); // as instâncias não mudam
    expect(veg.instanceData[25]).toBe(50);
  });

  it('encolhe na faixa antes da borda', () => {
    const veg = row(3);
    veg.setDistanceCull({ distance: 25, fade: 10 });
    veg.updateDistanceCull(0, 0, 0);
    expect(drawn(veg, 0).s).toBe(1); // 0 m
    expect(drawn(veg, 1).s).toBe(1); // 10 m: antes da faixa (15–25)
    expect(drawn(veg, 2).s).toBe(0.5); // 20 m: metade da faixa
  });

  it('câmera parada (menos de 0,5 m) não refaz; setInstances com corte recompacta', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 15 });
    veg.updateDistanceCull(0, 0, 0);
    expect(mesh(veg).count).toBe(2);
    veg.updateDistanceCull(0.3, 0, 0);
    expect(mesh(veg).count).toBe(2);
    veg.setInstances([0, 0, 0, 0, 1, 5, 0, 0, 0, 1, 8, 0, 0, 0, 1, 40, 0, 0, 0, 1]);
    expect(mesh(veg).count).toBe(3);
  });

  it('escrita por faixa com corte não reescreve tudo: recompacta no próximo tick, mesmo parado', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 15 });
    veg.updateDistanceCull(0, 0, 0);
    expect(mesh(veg).count).toBe(2);
    veg.writeInstances(5, [5, 0, 0, 0, 1]); // a de x = 50 vem para x = 5
    expect(mesh(veg).count).toBe(2);
    veg.updateDistanceCull(0, 0, 0);
    expect(mesh(veg).count).toBe(3);
    expect(drawn(veg, 2).x).toBe(5);
  });

  it('o clique (raycast) devolve o índice da instância em data, não o desenhado', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 15 });
    veg.updateDistanceCull(40, 0, 0); // desenha x = 30, 40, 50 (índices 3, 4, 5) nas posições 0, 1, 2
    veg.group.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(50, 5, 0), new Vector3(0, -1, 0));
    expect(ray.intersectObject(veg.group, true)[0]?.instanceId).toBe(5);
    veg.setDistanceCull(null);
    veg.group.updateMatrixWorld(true);
    expect(ray.intersectObject(veg.group, true)[0]?.instanceId).toBe(5);
  });

  it('near: só desenha a partir do raio interno, sem encolher (LOD com dois nós)', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 45, near: 15, fade: 5 });
    veg.updateDistanceCull(0, 0, 0);
    expect(mesh(veg).count).toBe(3); // x = 20, 30, 40 (0 e 10 dentro do raio, 50 fora)
    expect([0, 1].map((i) => drawn(veg, i))).toEqual([{ x: 20, s: 1 }, { x: 30, s: 1 }]);
  });

  it('o sistema com raiz liga o cull de vegetação nova mesmo aninhada num grupo', () => {
    const root = new Group();
    const sys = new VegetationCullSystem(new PerspectiveCamera(), root);
    sys.update([], 1 / 60);
    const veg = row(3);
    Object.assign(veg.group.userData, { cortexVegetation: veg, cortexNodeDef: { cull: { distance: 12 } } });
    const group = new Group();
    group.add(veg.group);
    root.add(group); // a contagem de filhos da raiz muda só por causa do grupo; um 2º no mesmo grupo não a mudaria
    sys.update([], 1 / 60);
    expect(veg.distanceCull?.distance).toBe(12);
    const other = row(2);
    Object.assign(other.group.userData, { cortexVegetation: other, cortexNodeDef: { cull: { distance: 8 } } });
    group.add(other.group);
    sys.update([], 1 / 60);
    expect(other.distanceCull?.distance).toBe(8);
  });

  it('null volta a desenhar todas e sai do registro', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 15 });
    veg.updateDistanceCull(0, 0, 0);
    expect(distanceCulledCount()).toBe(1);
    veg.setDistanceCull(null);
    expect(mesh(veg).count).toBe(6);
    expect(distanceCulledCount()).toBe(0);
  });

  it('a esfera de frustum continua a do conjunto inteiro', () => {
    const veg = row(6);
    const full = mesh(veg).boundingSphere!.clone();
    veg.setDistanceCull({ distance: 15 });
    veg.updateDistanceCull(0, 0, 0);
    expect(mesh(veg).boundingSphere!.radius).toBeCloseTo(full.radius);
    expect(mesh(veg).boundingSphere!.center.x).toBeCloseTo(full.center.x);
  });

  it('instância escondida pela estrada continua fora', () => {
    const veg = row(3);
    veg.setHidden(new Uint8Array([0, 1, 0]));
    veg.setDistanceCull({ distance: 100 });
    veg.updateDistanceCull(0, 0, 0);
    expect(mesh(veg).count).toBe(2);
    expect(drawn(veg, 1).x).toBe(20);
  });

  it('o registro passa a posição a todas; dispose sai do registro', () => {
    const a = row(4);
    const b = row(4);
    a.setDistanceCull({ distance: 15 });
    b.setDistanceCull({ distance: 25 });
    updateVegetationCulls({ x: 0, y: 0, z: 0 });
    expect([mesh(a).count, mesh(b).count]).toEqual([2, 3]);
    a.dispose();
    made.splice(made.indexOf(a), 1);
    expect(distanceCulledCount()).toBe(1);
  });

  it('o sistema usa a posição de mundo da câmera', () => {
    const veg = row(6);
    veg.setDistanceCull({ distance: 15 });
    const cam = new PerspectiveCamera();
    cam.position.set(50, 2, 0);
    cam.updateMatrixWorld();
    new VegetationCullSystem(cam).update([], 1 / 60);
    expect(mesh(veg).count).toBe(2); // x = 40 e 50
    // com função: segue a câmera devolvida a cada tick (a do editor ou a de inspeção)
    const other = new PerspectiveCamera();
    other.position.set(0, 2, 0);
    other.updateMatrixWorld();
    new VegetationCullSystem(() => other).update([], 1 / 60);
    expect(mesh(veg).count).toBe(2); // x = 0 e 10
    expect(drawn(veg, 0).x).toBe(0);
  });

  it('valida o corte: distância inválida desliga; fade vai para 0..distância', () => {
    expect(sanitizeCull({ distance: 0 })).toBeNull();
    expect(sanitizeCull({ distance: Number.NaN })).toBeNull();
    expect(sanitizeCull({ distance: 10, fade: -2 })).toEqual({ distance: 10, fade: 0, near: 0 });
    expect(sanitizeCull({ distance: 10, fade: 30 })).toEqual({ distance: 10, fade: 10, near: 0 });
    expect(sanitizeCull({ distance: 10, near: 40 })?.near).toBe(10);
    const out = new Float32Array(10);
    expect(compactVisible([0, 0, 0, 0, 1, 3, 0, 4, 0, 1], 2, null, 0, 0, { distance: 5, fade: 0, near: 0 }, out)).toBe(1); // (3,4) = 5 m: fora
  });

  it('o campo cull do nó vegetation liga o corte (applyVegetationCulls e o sistema com a raiz)', async () => {
    const scene = new Scene();
    const def = { version: 1, nodes: [{ type: 'vegetation', id: 'mata', kind: 'grass', instances: [0, 0, 0, 0, 1, 30, 0, 0, 0, 1], cull: { distance: 20, fade: 4 } }] };
    await buildScene(scene, [def as unknown as SceneDefinition]);
    const root = scene.getThreeScene();
    const group = root.getObjectByName('mata')!;
    const veg = group.userData['cortexVegetation'] as Vegetation;
    made.push(veg);
    expect(veg.distanceCull).toBeNull(); // o buildScene não liga sozinho
    expect(applyVegetationCulls(root)).toBe(1);
    expect(veg.distanceCull).toEqual({ distance: 20, fade: 4, near: 0 });
    expect(applyVegetationCulls(root)).toBe(0); // mesmo corte: não refaz
    veg.setDistanceCull(null);
    const cam = new PerspectiveCamera();
    cam.updateMatrixWorld();
    new VegetationCullSystem(cam, root).update([], 1 / 60); // o sistema com a raiz liga e já corta
    expect(mesh(veg).count).toBe(1);
  });
});
