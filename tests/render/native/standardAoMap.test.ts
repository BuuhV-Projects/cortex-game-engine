/**
 * SPEC-0787 — `aoMap` no `standard` nativo: variante própria (params e textura só nela), WGSL de
 * antes sem ela (hash), canal de UV ≠ 0 recusa e os outros modelos seguem recusando `map:aoMap`.
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { BoxGeometry, Mesh, MeshLambertMaterial, MeshStandardMaterial, Texture } from 'three';
import { classifyDrawable, type Classification } from '../../../src/render/native/RendererClassifier.js';
import { STANDARD_PARAM_FLOATS, standardModel, standardRefusal, standardWgsl } from '../../../src/render/native/models/standard.js';

type Covered = Classification & { kind: 'covered' };
/** sha256 do WGSL de antes da SPEC-0787 (os mesmos do standardPbrTuning.test.ts). */
const WGSL_BEFORE: Record<string, string> = {
  fog: '7f4e59ab543d5b0f51bba140c67391d1e2f77399bf80489235117d303dea4140',
  'map+metalRoughMap+normalMap+fog': '0633dadedd9b00ca3f7a57820ae9cb480cced76f13521fe7e98732a96a27cfff',
};
const AO_INTENSITY = 0.6;

function orm(): Mesh {
  const tex = new Texture();
  return new Mesh(new BoxGeometry(), new MeshStandardMaterial({ map: tex, roughnessMap: tex, metalnessMap: tex, aoMap: tex, aoMapIntensity: AO_INTENSITY }));
}

describe('aoMap no standard nativo (SPEC-0787)', () => {
  it('sem aoMap o WGSL é o de antes', () => {
    for (const [key, hash] of Object.entries(WGSL_BEFORE)) {
      expect(createHash('sha256').update(standardWgsl(key.split('+'))).digest('hex')).toBe(hash);
    }
  });

  it('com aoMap: feature, textura antes da LUT, intensidade nos params e oclusão no indireto', () => {
    const mesh = orm();
    const material = mesh.material as MeshStandardMaterial;
    const c = classifyDrawable(mesh, material) as Covered;
    expect(c.features).toContain('aoMap');
    const variant = standardModel.variant(c, mesh, material)!;
    expect(variant).toContain('aoMap');
    const textures = standardModel.textures(material, variant);
    expect(textures[textures.length - 2]).toBe(material.aoMap);
    const wgsl = standardWgsl(variant);
    expect(wgsl).toContain('var aoTexture');
    expect(wgsl).toContain('* vec3<f32>(ambientOcclusion)');
    const out = new Float32Array(standardModel.paramFloats);
    standardModel.writeParams(material, out);
    expect(out[STANDARD_PARAM_FLOATS]).toBeCloseTo(AO_INTENSITY);
  });

  it('canal de UV ≠ 0 recusa; lambert segue recusando map:aoMap', () => {
    const mesh = orm();
    (mesh.material as MeshStandardMaterial).aoMap!.channel = 1;
    expect(standardRefusal(mesh, mesh.material as MeshStandardMaterial)).toBe('uvChannel');
    const lambert = new Mesh(new BoxGeometry(), new MeshLambertMaterial({ aoMap: new Texture() }));
    expect(classifyDrawable(lambert, lambert.material)).toEqual({ kind: 'refused', reason: 'map:aoMap' });
  });
});
