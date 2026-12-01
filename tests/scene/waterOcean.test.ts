/**
 * Água Gerstner na cena (SPEC-0808): `Water` com `style: 'ocean'` e `material: { type: 'water' }` num nó. Tudo opt-in:
 * os estilos de antes seguem com o material de antes, e `standard` desfaz a água.
 */
import { describe, it, expect } from 'vitest';
import { BoxGeometry, Mesh, MeshStandardMaterial, PerspectiveCamera } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { Water } from '../../src/scene/Water.js';
import { Scene } from '../../src/core/Scene.js';
import { applyMaterial } from '../../src/scene/Materials.js';
import { NATIVE_MATERIAL_KEY } from '../../src/render/native/RendererClassifier.js';
import { WATER_FLOW_ATTRIBUTE, WATER_SURFACE_MATERIAL } from '../../src/render/native/models/waterSurface.js';
import { parseSceneDefinition } from '../../src/scene/SceneDefinition.js';

describe('Water style ocean (SPEC-0808)', () => {
  it('usa a superfície Gerstner, marcada para o modelo nativo e fora da fusão', () => {
    const water = new Water(new Scene(), { style: 'ocean', size: 100, segments: 20 });
    expect(water.surface).not.toBeNull();
    expect(water.mesh.material).toBe(water.surface!.material);
    expect(water.surface!.material.userData[NATIVE_MATERIAL_KEY]).toBe(WATER_SURFACE_MATERIAL);
    expect(water.mesh.userData['cortexWater']).toBe(true);
    expect(water.surface!.rows.waves.value.z).toBeCloseTo(0.7);
  });

  it('segue a câmera em passos de uma célula (vértices presos ao mundo)', () => {
    const camera = new PerspectiveCamera();
    camera.position.set(12.4, 5, -7.6);
    const water = new Water(new Scene(), { style: 'ocean', size: 100, segments: 20, camera });
    water.update(0.016);
    expect(water.mesh.position.x).toBe(10);
    expect(water.mesh.position.z).toBe(-10);
  });

  it('opt-in: simple e cartoon continuam com o material de antes', () => {
    expect(new Water(new Scene(), {}).mesh.material).toBeInstanceOf(MeshStandardMaterial);
    expect(new Water(new Scene(), {}).surface).toBeNull();
    const cartoon = new Water(new Scene(), { style: 'cartoon' });
    expect(cartoon.mesh.material).toBeInstanceOf(MeshStandardNodeMaterial);
    expect(cartoon.surface).toBeNull();
  });

  it('refreshShoreline liga a máscara do contorno à superfície', () => {
    const scene = new Scene();
    const island = new Mesh(new BoxGeometry(10, 4, 10));
    scene.add(island);
    const water = new Water(scene, { style: 'ocean', size: 100, segments: 20 });
    water.refreshShoreline();
    expect(water.surface!.rows.shoreBounds.value.z).toBeGreaterThan(10);
  });

  it('o schema do nó water aceita o estilo ocean', () => {
    const def = parseSceneDefinition({ version: 1, nodes: [{ type: 'water', id: 'mar', style: 'ocean' }] });
    expect(def!.nodes[0]).toMatchObject({ style: 'ocean' });
  });
});

describe("material: { type: 'water' } (SPEC-0808 §Rio)", () => {
  it('troca o material, marca a malha e grava a correnteza pelo traçado', () => {
    const mesh = new Mesh(new BoxGeometry(4, 0.1, 20), new MeshStandardMaterial());
    applyMaterial(mesh, { type: 'water', depth: 1.2, flow: [[0, -10], [0, 10]] });
    expect((mesh.material as MeshStandardMaterial).userData[NATIVE_MATERIAL_KEY]).toBe(WATER_SURFACE_MATERIAL);
    expect(mesh.userData['cortexWater']).toBe(true);
    expect(mesh.geometry.getAttribute(WATER_FLOW_ATTRIBUTE)).toBeDefined();
  });

  it('standard devolve o material original e tira a marca', () => {
    const original = new MeshStandardMaterial();
    const mesh = new Mesh(new BoxGeometry(), original);
    applyMaterial(mesh, { type: 'water' });
    applyMaterial(mesh, { type: 'standard' });
    expect(mesh.material).toBe(original);
    expect(mesh.userData['cortexWater']).toBeUndefined();
  });

  it('o schema do material aceita a água com traçado', () => {
    const def = parseSceneDefinition({
      version: 1,
      nodes: [{ type: 'mesh', id: 'rio', positions: [[0, 0, 0], [1, 0, 0], [1, 0, 1]], faces: [[0, 1, 2]],
        material: { type: 'water', depth: 1.2, flowSpeed: 0.8, flow: [[0, 0], [10, 0]] } }],
    });
    expect(def!.nodes[0]).toMatchObject({ material: { type: 'water', flow: [[0, 0], [10, 0]] } });
  });
});
