/**
 * SPEC-0781 — o modelo nativo `standard` com o ajuste PBR: roughness/metalness/
 * normalScale são params (mesmo WGSL), anisotropia é do sampler, e só
 * `envMapIntensity` ligado recusa. Hashes capturados antes da mudança.
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three';
import { classifyDrawable, type Classification } from '../../../src/render/native/RendererClassifier.js';
import { standardModel, standardRefusal, standardWgsl } from '../../../src/render/native/models/standard.js';
import { applyMaterial } from '../../../src/scene/Materials.js';

type Covered = Classification & { kind: 'covered' };
const CORE = new Set(['doubleSide']);
const METALNESS_AT = 32;

/** sha256 do WGSL de antes da SPEC-0781, por variante. */
const WGSL_BEFORE: Record<string, string> = {
  fog: '7f4e59ab543d5b0f51bba140c67391d1e2f77399bf80489235117d303dea4140',
  'map+metalRoughMap+normalMap+fog': '0633dadedd9b00ca3f7a57820ae9cb480cced76f13521fe7e98732a96a27cfff',
  'map+emissiveMap+fog+doubleSide': '99cd6ffd2922d7e5cabe65225101a824cf99ac4813942f7cbbeb904848cd093b',
};

function variant(mesh: Mesh): string[] | null {
  const c = classifyDrawable(mesh, mesh.material as MeshStandardMaterial) as Covered;
  return standardModel.variant({ ...c, features: c.features.filter((f) => !CORE.has(f)) }, mesh, mesh.material as MeshStandardMaterial);
}

function tuned(config: Parameters<typeof applyMaterial>[1]): Mesh {
  const tex = new Texture();
  const root = new Group();
  const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ map: tex, normalMap: tex, roughnessMap: tex, metalnessMap: tex, metalness: 0.5 }));
  root.add(mesh);
  applyMaterial(root, config);
  return mesh;
}

describe('standard nativo com ajuste PBR (SPEC-0781)', () => {
  it('WGSL idêntico ao de antes (hash), com e sem ajuste', () => {
    for (const [key, hash] of Object.entries(WGSL_BEFORE)) {
      expect(createHash('sha256').update(standardWgsl(key.split('+'))).digest('hex')).toBe(hash);
    }
    expect(variant(tuned({ type: 'standard' }))).toEqual(variant(tuned({ type: 'standard', roughness: 0.5, metalness: 2, normalScale: 2, anisotropy: 8, aoMapIntensity: 0.5 })));
  });

  it('roughness/metalness/normalScale ajustados chegam nos params', () => {
    const mesh = tuned({ type: 'standard', metalness: 1.5, roughness: 0.5, normalScale: 3 });
    const out = new Float32Array(standardModel.paramFloats);
    standardModel.writeParams(mesh.material as MeshStandardMaterial, out);
    expect(out[METALNESS_AT]).toBeCloseTo(0.75);
    expect(out[METALNESS_AT + 1]).toBeCloseTo(0.5);
    expect([...out.slice(METALNESS_AT + 8, METALNESS_AT + 10)]).toEqual([3, 3]);
  });

  it('recusa só envMapIntensity ligado pelo ajuste (o matte, que zera o envMapIntensity, segue aceito)', () => {
    const on = tuned({ type: 'standard', envMapIntensity: 2 });
    expect(standardRefusal(on, on.material as MeshStandardMaterial)).toBe('envMapIntensity');
    const matte = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ envMapIntensity: 0 }));
    expect(standardRefusal(matte, matte.material as MeshStandardMaterial)).toBeNull();
  });
});
