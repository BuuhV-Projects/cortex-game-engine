/**
 * `RealisticWater` (SPEC-0808): módulo novo ao lado do `Water`, que segue como estava, e o material do rio
 * (`material: { type: 'realisticWater' }`). Tudo opt-in: `standard` desfaz a água do rio.
 */
import { describe, it, expect } from 'vitest';
import { BoxGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { RealisticWater } from '../../src/scene/RealisticWater.js';
import { Water } from '../../src/scene/Water.js';
import { Scene } from '../../src/core/Scene.js';
import { applyMaterial } from '../../src/scene/Materials.js';
import { NATIVE_MATERIAL_KEY } from '../../src/render/native/RendererClassifier.js';
import { WATER_FLOW_ATTRIBUTE, WATER_SURFACE_MATERIAL } from '../../src/render/native/models/waterSurface.js';
import { parseSceneDefinition } from '../../src/scene/SceneDefinition.js';

describe('RealisticWater (SPEC-0808)', () => {
  it('usa a superfície Gerstner, marcada para o modelo nativo e fora da fusão', () => {
    const sea = new RealisticWater(new Scene(), { size: 100, segments: 20 });
    expect(sea.mesh.material).toBe(sea.surface.material);
    expect(sea.surface.material.userData[NATIVE_MATERIAL_KEY]).toBe(WATER_SURFACE_MATERIAL);
    expect(sea.mesh.userData['cortexWater']).toBe(true);
    expect(sea.mesh.castShadow).toBe(false);
    expect(sea.surface.rows.waves.value.z).toBeCloseTo(0.7);
    expect(sea.surface.rows.body.value.w).toBe(30);
  });

  it('segue a câmera em passos de uma célula (vértices presos ao mundo)', () => {
    const camera = new PerspectiveCamera();
    camera.position.set(12.4, 5, -7.6);
    const sea = new RealisticWater(new Scene(), { size: 100, segments: 20, camera });
    sea.update();
    expect(sea.mesh.position.x).toBe(10);
    expect(sea.mesh.position.z).toBe(-10);
  });

  it('refreshShoreline liga a máscara do contorno à superfície', () => {
    const scene = new Scene();
    scene.add(new Mesh(new BoxGeometry(10, 4, 10)));
    const sea = new RealisticWater(scene, { size: 100, segments: 20 });
    sea.refreshShoreline();
    expect(sea.surface.rows.shoreBounds.value.z).toBeGreaterThan(10);
  });

  it('o Water de antes não muda: simples e cartoon com os materiais de sempre', () => {
    expect(new Water(new Scene(), {}).mesh.material).toBeInstanceOf(MeshStandardMaterial);
    expect(new Water(new Scene(), { style: 'cartoon' }).mesh.material).toBeInstanceOf(MeshStandardNodeMaterial);
  });
});

describe("material: { type: 'realisticWater' } (SPEC-0808 §Rio)", () => {
  it('troca o material, marca a malha e grava a correnteza pelo traçado', () => {
    const mesh = new Mesh(new BoxGeometry(4, 0.1, 20), new MeshStandardMaterial());
    applyMaterial(mesh, { type: 'realisticWater', depth: 1.2, flow: [[0, -10], [0, 10]] });
    expect((mesh.material as MeshStandardMaterial).userData[NATIVE_MATERIAL_KEY]).toBe(WATER_SURFACE_MATERIAL);
    expect(mesh.userData['cortexWater']).toBe(true);
    expect(mesh.geometry.getAttribute(WATER_FLOW_ATTRIBUTE)).toBeDefined();
  });

  it('o traçado vai numa cópia da geometria: clones que a compartilham não recebem o atributo', () => {
    const shared = new BoxGeometry(4, 0.1, 20);
    const river = new Mesh(shared, new MeshStandardMaterial());
    const other = new Mesh(shared, new MeshStandardMaterial());
    applyMaterial(river, { type: 'realisticWater', flow: [[0, -10], [0, 10]] });
    expect(river.geometry).not.toBe(shared);
    expect(other.geometry.getAttribute(WATER_FLOW_ATTRIBUTE)).toBeUndefined();
    const own = river.geometry;
    applyMaterial(river, { type: 'realisticWater', flow: [[0, 10], [0, -10]] });
    expect(river.geometry).toBe(own);
  });

  it('a água não projeta sombra e devolve o castShadow de antes ao sair (preset, standard, reaplicar)', () => {
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    mesh.castShadow = true;
    applyMaterial(mesh, { type: 'realisticWater', flow: [[0, -1], [0, 1]] });
    expect(mesh.castShadow).toBe(false);
    applyMaterial(mesh, { type: 'realisticWater', depth: 2 });
    expect(mesh.castShadow).toBe(false);
    applyMaterial(mesh, { type: 'toon' });
    expect(mesh.castShadow).toBe(true);
    applyMaterial(mesh, { type: 'realisticWater' });
    applyMaterial(mesh, { type: 'standard' });
    expect(mesh.castShadow).toBe(true);
    expect(mesh.userData['cortexWaterCastShadow']).toBeUndefined();
  });

  it('standard devolve o material original e tira a marca', () => {
    const original = new MeshStandardMaterial();
    const mesh = new Mesh(new BoxGeometry(), original);
    applyMaterial(mesh, { type: 'realisticWater' });
    applyMaterial(mesh, { type: 'standard' });
    expect(mesh.material).toBe(original);
    expect(mesh.userData['cortexWater']).toBeUndefined();
  });

  it('outro preset no lugar da água tira a marca (volta à fusão e ao chão)', () => {
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    applyMaterial(mesh, { type: 'realisticWater', flow: [[0, -1], [0, 1]] });
    applyMaterial(mesh, { type: 'toon' });
    expect(mesh.userData['cortexWater']).toBeUndefined();
    expect(mesh.geometry.getAttribute(WATER_FLOW_ATTRIBUTE)).toBeUndefined();
    expect((mesh.material as MeshStandardMaterial).userData[NATIVE_MATERIAL_KEY]).toBeUndefined();
  });

  it('o schema do material aceita a água com traçado', () => {
    const def = parseSceneDefinition({
      version: 1,
      nodes: [{ type: 'mesh', id: 'rio', positions: [[0, 0, 0], [1, 0, 0], [1, 0, 1]], faces: [[0, 1, 2]],
        material: { type: 'realisticWater', depth: 1.2, flowSpeed: 0.8, flow: [[0, 0], [10, 0]] } }],
    });
    expect(def!.nodes[0]).toMatchObject({ material: { type: 'realisticWater', flow: [[0, 0], [10, 0]] } });
  });
});
