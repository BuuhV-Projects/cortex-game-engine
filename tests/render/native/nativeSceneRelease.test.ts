import { afterEach, describe, it, expect } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene as ThreeScene } from 'three';
import { Scene } from '../../../src/core/Scene.js';
import { NativeRenderer, createNativeRenderer } from '../../../src/render/native/NativeRenderer.js';
import type { DrawBatchBridge } from '../../../src/render/DrawBatch.js';
import type { Inst } from '../../../src/render/native/nativeRendererShared.js';

// SPEC-0840: a troca de fase solta as receitas de TODA malha da cena, não só as dos filhos diretos.

const TARGET = {};

function fakeHost() {
  const make = () => ({ createView: () => ({}) });
  const data = new WeakMap<object, Record<string, unknown>>();
  const get = (o: object) => {
    if (!data.has(o)) data.set(o, {});
    return data.get(o)!;
  };
  const device = {
    createBuffer: make, createSampler: make, createTexture: make, createBindGroupLayout: make, createBindGroup: make,
    createPipelineLayout: make, createShaderModule: make, createRenderPipeline: make, queue: { writeBuffer: () => undefined },
  };
  const utils = { getCurrentColorFormat: () => 'rgba16float', getCurrentDepthStencilFormat: () => 'depth24plus', getSampleCountRenderContext: () => 1 };
  const alive = new Set<number>();
  let next = 0;
  const bridge: DrawBatchBridge = { record: () => (alive.add(next), next++), release: (id) => void alive.delete(id), flush: () => 0 };
  return { host: { backend: { device, get, utils }, _textures: { updateTexture: () => undefined, updateSampler: () => undefined }, toneMapping: 0 }, bridge, alive };
}

function draw(nr: NativeRenderer, mesh: Mesh): Inst {
  const camera = new PerspectiveCamera();
  nr.beginFrame(camera, new ThreeScene());
  const inst = nr.take(mesh, mesh.material, mesh.geometry) as Inst;
  nr.recipeFor(inst, TARGET);
  return inst;
}

/** Como um GLB: a malha fica dois níveis abaixo da cena. */
function nested(): { root: Group; mesh: Mesh } {
  const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
  return { root: new Group().add(new Group().add(mesh)), mesh };
}

describe('NativeRenderer scene release (SPEC-0840)', () => {
  // O renderer criado por último fica ativo no módulo: um host vazio no fim não segura nada deste arquivo.
  afterEach(() => void createNativeRenderer(fakeHost().host, fakeHost().bridge));

  it('disposeAll releases the recipes of nested meshes and reuses their slots', () => {
    const t = fakeHost();
    const nr = createNativeRenderer(t.host, t.bridge)!;
    const scene = new Scene();
    const first = nested();
    const direct = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    scene.add(first.root, direct);
    const slots = [draw(nr, first.mesh).slot, draw(nr, direct).slot];
    expect(t.alive.size).toBe(2);
    scene.disposeAll();
    expect(t.alive.size).toBe(0);
    const second = nested();
    scene.add(second.root);
    expect(slots).toContain(draw(nr, second.mesh).slot);
  });

  it('keeps the editor overlays, and an object drawn again later is built again', () => {
    const t = fakeHost();
    const nr = createNativeRenderer(t.host, t.bridge)!;
    const scene = new Scene();
    const [kept, gone] = [nested(), nested()];
    kept.root.userData['editorInternal'] = true;
    scene.add(kept.root, gone.root);
    const before = draw(nr, kept.mesh);
    const dropped = draw(nr, gone.mesh);
    scene.disposeAll();
    expect(t.alive.size).toBe(1);
    expect(draw(nr, kept.mesh)).toBe(before);
    expect(draw(nr, gone.mesh)).not.toBe(dropped);
    expect(t.alive.size).toBe(2);
  });
});
