/**
 * SPEC-0780 — terreno PBR opt-in no modelo nativo `terrainSplat`.
 *
 * O que estes testes travam: sem os campos novos o WGSL gerado é byte a byte o de antes (hash do WGSL anterior à
 * SPEC-0780, também do `standard` e do `lambert`, que ganharam ganchos); com os campos, a variante ganha as features,
 * o WGSL amostra normal/ARM, as texturas entram antes do DFG, a rugosidade por camada vai para `layerRoughness` e
 * normal + ARM juntos (14 texturas, acima do orçamento ao lado das cascatas) recusam para o three.
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { DataTexture, Mesh, PlaneGeometry, Texture } from 'three';
import { classifyDrawable, type Classification } from '../../../src/render/native/RendererClassifier.js';
import { terrainSplatModel } from '../../../src/render/native/models/terrainSplat.js';
import { STANDARD_PARAM_FLOATS, dfgTexture, standardModel } from '../../../src/render/native/models/standard.js';
import { lambertModel } from '../../../src/render/native/models/lambert.js';
import { buildTerrainSplatMaterial, type TerrainSplatOptions } from '../../../src/scene/terrainSplatMaterial.js';

type Covered = Classification & { kind: 'covered' };
const sha = (s: string): string => createHash('sha256').update(s).digest('hex');
const ROW = 4;

/** Hashes do WGSL gerado ANTES da SPEC-0780 (mesmas variantes). */
const BEFORE: [readonly string[], string, typeof terrainSplatModel][] = [
  [['fog', 'splat'], '1c13901f8ed6fb1a4aad1060579abbc1699a9904dc4fd56f96818fa3cb28e9d9', terrainSplatModel],
  [['fog', 'receiveShadow', 'splat'], '4b5bd21127bdab887a1999af53e5d6f639acb97a007577828c3c1a5df2bba6ed', terrainSplatModel],
  [['fog', 'alpha', 'receiveShadow', 'splat', 'doubleSide'], '33b32a36533144b3f87fb3dfc4c74eccc64cb109f7b01031c5daab510ffb1cc2', terrainSplatModel],
  [['map', 'fog'], '0a6fef9599fff59989eff7e17e86ea073b7a94782fa51aedac49c57cf337507d', standardModel],
  [['map', 'normalMap', 'metalRoughMap', 'fog', 'receiveShadow', 'doubleSide'], '5941a7a6b11cf18d04c83469997b10e9ca42cefe7e27969154cb0a858e5aa5c3', standardModel],
  [['map', 'fog', 'doubleSide'], 'fdb405f87bafcdcdaffb4373326b6c07948ca477af161d22f1ecbd382bcc5d34', lambertModel],
];

/** Variante do material montado com `options` (sem a sombra, que depende do bloco de sombra). */
function variantOf(options: TerrainSplatOptions): { variant: string[] | null; built: ReturnType<typeof buildTerrainSplatMaterial> } {
  const built = buildTerrainSplatMaterial(new DataTexture(new Uint8Array(ROW), 1, 1), options);
  const mesh = new Mesh(new PlaneGeometry(), built.material);
  const c = classifyDrawable(mesh, built.material) as Covered;
  return { variant: terrainSplatModel.variant({ ...c, features: c.features.filter((f) => f !== 'receiveShadow') }, mesh, built.material), built };
}

describe('terrainSplat opt-in (SPEC-0780)', () => {
  it('sem opção, o WGSL do terrainSplat, standard e lambert é byte a byte o de antes', () => {
    for (const [variant, hash, model] of BEFORE) expect(sha(model.wgsl(variant)), `${model.name} ${variant.join()}`).toBe(hash);
    // e o material sem opção pede a mesma variante de antes
    expect(variantOf({}).variant).toEqual(['fog', 'splat']);
    expect(variantOf({ normal: false, antiTile: false }).variant).toEqual(['fog', 'splat']);
  });

  it('normal: variante, 4 texturas antes do DFG e o TBN sobre o blend', () => {
    const { variant, built } = variantOf({ normal: true });
    expect(variant).toEqual(['fog', 'splat', 'splatNormal']);
    const code = terrainSplatModel.wgsl(variant!);
    expect(code).toContain('var splatNormal3Texture');
    expect(code.indexOf('var splatNormal3Texture')).toBeLessThan(code.indexOf('var dfgTexture'));
    expect(code).toContain('let normal0 = textureSample(splatNormal0Texture, splatNormal0Sampler, layerUv0);');
    expect(code).toContain('let normalSample = (vec4<f32>(splatNormal, 1.0) * vec4<f32>(2.0)) - vec4<f32>(1.0);');
    expect(code).not.toContain('layerRoughness');
    const normal = new Texture();
    built.normals[2]!.value = normal;
    const textures = terrainSplatModel.textures(built.material, variant!);
    expect(textures).toHaveLength(6 + ROW);
    expect(textures[1 + ROW + 2]).toBe(normal); // splat, 4 camadas, normais, DFG
    expect(textures.at(-1)).toBe(dfgTexture());
  });

  it('ARM: G na rugosidade × layerRoughness, B no metal; rugosidade por camada nos params', () => {
    const { variant, built } = variantOf({ arm: true, roughness: true });
    expect(variant).toEqual(['fog', 'splat', 'splatArm', 'splatRough']);
    const code = terrainSplatModel.wgsl(variant!);
    expect(code).toContain('layerRoughness : vec4<f32>,');
    expect(code).toContain('let arm1 = textureSample(splatArm1Texture, splatArm1Sampler, layerUv1);');
    expect(code).toContain('(arm0.y * params.layerRoughness.x)');
    expect(code).toContain('metalness = mix(metalness, ');
    expect(code).toContain('arm3.z');
    // a rugosidade entra depois da do standard e antes da iluminação
    expect(code.indexOf('roughnessFactor = mix(roughnessFactor')).toBeLessThan(code.indexOf('let normalDelta'));
    built.roughness[1]!.value = 0.4;
    const out = new Float32Array(terrainSplatModel.paramFloats);
    terrainSplatModel.writeParams(built.material, out);
    expect([...out.slice(STANDARD_PARAM_FLOATS + ROW, STANDARD_PARAM_FLOATS + 2 * ROW)].map((v) => +v.toFixed(3))).toEqual([1, 0.4, 1, 1]);
    expect(terrainSplatModel.textures(built.material, variant!)).toHaveLength(6 + ROW);
  });

  it('rugosidade sem ARM não amostra textura extra', () => {
    const { variant } = variantOf({ roughness: true });
    expect(variant).toEqual(['fog', 'splat', 'splatRough']);
    const code = terrainSplatModel.wgsl(variant!);
    expect(code).toContain('params.layerRoughness.w');
    expect(code).not.toContain('splatArm0Texture');
    expect(code).not.toContain('metalness = mix(');
  });

  it('anti-ladrilho: segunda amostra em escala 0,23 misturada pelo ruído, também no normal', () => {
    const { variant } = variantOf({ antiTile: true, normal: true });
    expect(variant).toEqual(['fog', 'splat', 'splatNormal', 'splatAntiTile']);
    const code = terrainSplatModel.wgsl(variant!);
    expect(code).toContain('let antiTileMix = smoothstep(');
    expect(code).toContain('textureSample(layer0Texture, layer0Sampler, (layerUv0 * 0.23) + vec2<f32>(0.37, 0.61))');
    expect(code).toContain('textureSample(splatNormal2Texture, splatNormal2Sampler, (layerUv2 * 0.23)');
  });

  it('normal + ARM não cabem no orçamento de texturas: recusa (o three desenha)', () => {
    expect(variantOf({ normal: true, arm: true }).variant).toBeNull();
  });

  it('normalRough: 4 camadas + anti-ladrilho cabem (10 texturas), Z reconstruído e B na rugosidade', () => {
    const { variant, built } = variantOf({ normalRough: true, antiTile: true });
    expect(variant).toEqual(['fog', 'splat', 'splatNormalRough', 'splatRough', 'splatAntiTile']);
    const code = terrainSplatModel.wgsl(variant!);
    expect(code).toContain('textureSample(splatNormalRough3Texture, splatNormalRough3Sampler, (layerUv3 * 0.23)');
    expect(code).toContain('let normalRoughXy0 = (normalRough0.xy * 2.0) - vec2<f32>(1.0);');
    expect(code).toContain('(sqrt(max(1.0 - dot(normalRoughXy0, normalRoughXy0), 0.0)) * 0.5) + 0.5');
    expect(code).toContain('(normalRough2.z * params.layerRoughness.z)');
    expect(code).toContain('let normalSample = (vec4<f32>(splatNormal, 1.0) * vec4<f32>(2.0)) - vec4<f32>(1.0);');
    expect(code).not.toContain('splatNormal0Texture');
    expect(code).not.toContain('metalness = mix(');
    const nr = new Texture();
    built.normalRoughs[0]!.value = nr;
    const textures = terrainSplatModel.textures(built.material, variant!);
    expect(textures).toHaveLength(6 + ROW);
    expect(textures[1 + ROW]).toBe(nr);
  });

  it('normalRough junto de normal ou ARM em outra camada passa do orçamento: recusa', () => {
    expect(variantOf({ normalRough: true, normal: true }).variant).toBeNull();
    expect(variantOf({ normalRough: true, arm: true }).variant).toBeNull();
  });
});
