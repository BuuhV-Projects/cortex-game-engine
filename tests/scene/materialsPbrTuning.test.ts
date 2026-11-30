/**
 * SPEC-0781 — ajuste PBR de `{ type: 'standard' }` e `materialDefaults` da cena.
 * Sem campos, nada muda (material original, sem preset).
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Texture, Vector2 } from 'three';
import { applyMaterial, clearMaterialPresetCache, getMaterialType } from '../../src/scene/Materials.js';
import { PBR_TUNING_KEY } from '../../src/scene/pbrTuning.js';
import { withMaterialDefaults } from '../../src/scene/materialDefaults.js';
import { parseSceneDefinition, type SceneDefinition } from '../../src/scene/SceneDefinition.js';

function model(material: MeshStandardMaterial | MeshBasicMaterial | (MeshStandardMaterial | MeshBasicMaterial)[]): { root: Group; mesh: Mesh } {
  const root = new Group();
  const mesh = new Mesh(new BoxGeometry(), material);
  root.add(mesh);
  return { root, mesh };
}

beforeEach(() => clearMaterialPresetCache());

describe('ajuste PBR por objeto (SPEC-0781)', () => {
  it('sem campos: o material continua o original, sem preset nem cópia', () => {
    const orig = new MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 });
    const { root, mesh } = model(orig);
    applyMaterial(root, { type: 'standard' });
    expect(mesh.material).toBe(orig);
    expect(mesh.userData['cortexOrigMaterial']).toBeUndefined();
    expect(orig.userData[PBR_TUNING_KEY]).toBeUndefined();
    expect(getMaterialType(root)).toBe('standard');
  });

  it('multiplica rugosidade/metalicidade (clamp em [0, 1]) e relevo; intensidades e anisotropia como valor', () => {
    const tex = new Texture();
    const orig = new MeshStandardMaterial({ roughness: 0.6, metalness: 0.4, normalMap: tex, roughnessMap: tex, metalnessMap: tex, normalScale: new Vector2(1, -1) });
    const { root, mesh } = model(orig);
    applyMaterial(root, { type: 'standard', roughness: 0.5, metalness: 3, normalScale: 2, envMapIntensity: 1.5, aoMapIntensity: 0.7, anisotropy: 8 });
    const tuned = mesh.material as MeshStandardMaterial;
    expect(tuned).not.toBe(orig);
    expect(tuned.roughness).toBeCloseTo(0.3);
    expect(tuned.metalness).toBe(1);
    expect(tuned.normalScale.toArray()).toEqual([2, -2]);
    expect(tuned.envMapIntensity).toBe(1.5);
    expect(tuned.aoMapIntensity).toBe(0.7);
    // ORM: a mesma textura de origem vira UMA cópia com anisotropia; o original fica intacto
    expect(tuned.roughnessMap).toBe(tuned.metalnessMap);
    expect(tuned.roughnessMap!.anisotropy).toBe(8);
    expect(tex.anisotropy).toBe(1);
    expect(orig.roughness).toBe(0.6);
    expect(tuned.userData[PBR_TUNING_KEY]).toEqual({ roughness: 0.5, metalness: 3, normalScale: 2, envMapIntensity: 1.5, aoMapIntensity: 0.7, anisotropy: 8 });
  });

  it('preset compartilhado por (material de origem × config)', () => {
    const orig = new MeshStandardMaterial();
    const a = model(orig);
    const b = model(orig);
    applyMaterial(a.root, { type: 'standard', roughness: 0.5 });
    applyMaterial(b.root, { roughness: 0.5, type: 'standard' });
    expect(a.mesh.material).toBe(b.mesh.material);
    applyMaterial(b.root, { type: 'standard', roughness: 0.4 });
    expect(a.mesh.material).not.toBe(b.mesh.material);
  });

  it("'standard' sem campos desfaz o ajuste (volta o original)", () => {
    const orig = new MeshPhysicalMaterial({ ior: 1.4 });
    const { root, mesh } = model(orig);
    applyMaterial(root, { type: 'standard', metalness: 0.5 });
    expect(mesh.material).not.toBe(orig);
    applyMaterial(root, { type: 'standard' });
    expect(mesh.material).toBe(orig);
  });

  it('material que não é Standard/Physical fica intacto (e não é disposto)', () => {
    const basic = new MeshBasicMaterial();
    const std = new MeshStandardMaterial();
    let disposed = false;
    basic.addEventListener('dispose', () => { disposed = true; });
    const { root, mesh } = model([basic, std]);
    applyMaterial(root, { type: 'standard', roughness: 2 });
    const mats = mesh.material as unknown as MeshBasicMaterial[];
    expect(mats[0]).toBe(basic);
    expect(mats[1]).not.toBe(std);
    applyMaterial(root, { type: 'standard', roughness: 0.5 });
    applyMaterial(root, { type: 'standard' });
    expect(mesh.material).toEqual([basic, std]);
    expect(disposed).toBe(false);
  });
});

describe('materialDefaults da cena (SPEC-0781)', () => {
  const level = (extra: Record<string, unknown>): SceneDefinition => parseSceneDefinition({
    version: 1,
    nodes: [
      { type: 'model', id: 'carro', url: 'carro.glb' },
      { type: 'model', id: 'moeda', url: 'moeda.glb', material: { type: 'unlit' } },
      { type: 'primitive', id: 'chao', shape: 'box' },
    ],
    ...extra,
  })!;

  it('o schema aceita os campos e o padrão da cena', () => {
    const def = level({ materialDefaults: { roughness: 0.8, anisotropy: 4 } });
    expect(def.materialDefaults).toEqual({ roughness: 0.8, anisotropy: 4 });
    expect(parseSceneDefinition({ version: 1, nodes: [{ type: 'model', id: 'a', url: 'a.glb', material: { type: 'standard', normalScale: 2 } }] })).not.toBeNull();
  });

  it('aplica em glb sem material; o material do nó vence; primitiva fica de fora', () => {
    const [def] = withMaterialDefaults([level({ materialDefaults: { roughness: 0.8 } })]);
    expect(def!.nodes.map((n) => ('material' in n ? n.material : undefined))).toEqual([
      { type: 'standard', roughness: 0.8 },
      { type: 'unlit' },
      undefined,
    ]);
  });

  it('sem materialDefaults: a definição volta a mesma', () => {
    const def = level({});
    expect(withMaterialDefaults([def])[0]).toBe(def);
  });
});
