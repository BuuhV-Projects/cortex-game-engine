/**
 * `standard` model (R1.2, SPEC-0535): `MeshStandard(Node)Material`, opaque, lit by the lights block.
 *
 * Math ported from the WGSL the three 0.184 generates for the DDD 61 (R0 reference dump, classes
 * `standard+fog+map`, `+doubleSide+emissiveMap`): geometry roughness
 * `min(max(r, 0.0525) + max(|dpdx n|, |dpdy n|), 1)`, `F0 = mix(0.04, diffuse, metalness)`,
 * diffuse `* (1 - metalness)`, direct specular = `BRDF_GGX_Multiscatter` (Schlick fresnel,
 * `V_GGX_SmithCorrelated`, `D_GGX` and the multiscatter term read from the DFG LUT). The IBL terms
 * the three emits without `scene.environment` multiply by zero (`radiance`, `iblIrradiance`) and
 * are left out, like the dead loops of `unlit`. Shared parts come from `lambert.ts`.
 *
 * SPEC-0659: `specularF0` param (the Physical's `ior`/`specular*`, 0.04 otherwise), one sample of
 * the glTF metal/rough texture (`.z` metalness, `.y` roughness), the derivative TBN normal map
 * (`lambert.ts`) and vertex colors.
 *
 * SPEC-0787: `aoMap` (own variant: params and texture only in it). SPEC-0786 (opt-in): `envSpecular`,
 * the environment specular read from the folded hemisphere, only while `environmentFoldActive()`.
 */
import { ClampToEdgeWrapping, DataTexture, HalfFloatType, LinearFilter, RGFormat, type Material, type Object3D } from 'three';
import type { NativeModelDef } from './NativeModel.js';
import { PBR_TUNING_KEY, type PbrTuning } from '../../../scene/pbrTuning.js';
import { environmentFoldActive } from '../frame/lights.js';
import {
  LIT_PARAM_FLOATS, litAttributes, litOutputWgsl, litRefusalCounts, litSurfaceWgsl, litTextures, litVariant, litVertexWgsl, writeLitParams, writeUvTransform,
  type MapLike,
} from './lambert.js';

const ROW_FLOATS = 4;
const MAT3_FLOATS = 3 * ROW_FLOATS;
const METALNESS_AT = LIT_PARAM_FLOATS;
const ROUGHNESS_AT = LIT_PARAM_FLOATS + 1;
const SPECULAR_F0_AT = LIT_PARAM_FLOATS + ROW_FLOATS;
const NORMAL_SCALE_AT = SPECULAR_F0_AT + ROW_FLOATS;
const METAL_ROUGH_TRANSFORM_AT = NORMAL_SCALE_AT + ROW_FLOATS;
const NORMAL_TRANSFORM_AT = METAL_ROUGH_TRANSFORM_AT + MAT3_FLOATS;
/** Lit params + metalness/roughness, specularF0, normalScale, metal/rough and normal uv transforms. */
export const STANDARD_PARAM_FLOATS = NORMAL_TRANSFORM_AT + MAT3_FLOATS;
const PARAM_FLOATS = STANDARD_PARAM_FLOATS;
/** `aoMap` params after the standard ones (SPEC-0787): intensity row and uv transform. */
const AO_INTENSITY_AT = STANDARD_PARAM_FLOATS;
const AO_TRANSFORM_AT = AO_INTENSITY_AT + ROW_FLOATS;
const STANDARD_MODEL_PARAM_FLOATS = AO_TRANSFORM_AT + MAT3_FLOATS;
const AO_PARAMS_WGSL = `aoMapIntensity : f32,
  aoMapTransform : mat3x3<f32>,`;
/** The three's specular occlusion (`PhysicalLightingModel.ambientOcclusion`): `exp2(-16·roughness - 1)`. */
const SPECULAR_OCCLUSION_ROUGHNESS = 16;
const SPECULAR_OCCLUSION_BIAS = 1;
/** `Params` fields after the lit ones, in the layout above (WGSL pads the vec3 and vec2 rows). */
const STANDARD_PARAMS_WGSL = `metalness : f32,
  roughness : f32,
  specularF0 : vec3<f32>,
  normalScale : vec2<f32>,
  metalRoughMapTransform : mat3x3<f32>,
  normalMapTransform : mat3x3<f32>,`;
const DIELECTRIC_F0 = 0.04;
const RGB = 3;

/** `specularIor` has no variant of its own: the F0 is a param (SPEC-0659). */
export const STANDARD_ACCEPTED: readonly string[] = [
  'map', 'emissiveMap', 'metalRoughMap', 'normalMap', 'aoMap', 'vertexColors', 'instanceColor', 'fog', 'alpha', 'alphaTest', 'receiveShadow', 'specularIor',
];
const ACCEPTED = STANDARD_ACCEPTED;
/** three's TangentSpaceNormalMap. */
const TANGENT_SPACE_NORMAL_MAP = 0;

type StandardMaterial = Material & {
  metalness: number;
  roughness: number;
  metalnessMap?: MapLike | null;
  roughnessMap?: MapLike | null;
  normalMap?: MapLike | null;
  aoMap?: MapLike | null;
  aoMapIntensity?: number;
  normalMapType?: number;
  normalScale?: { x: number; y: number };
  flatShading?: boolean;
  ior?: number;
  specularIntensity?: number;
  specularColor?: { r: number; g: number; b: number };
  specularIntensityMap?: unknown;
  specularColorMap?: unknown;
};

/** What `standard` refuses beyond `litRefusal` (SPEC-0659), or `null`. */
export function standardRefusal(object: Object3D, material: Material): string | null {
  const m = material as StandardMaterial;
  if ((m.metalnessMap || m.roughnessMap) && m.metalnessMap !== m.roughnessMap) return 'metalRoughSplit';
  // o shader só lê `uv`: um glTF com `uv1` (Texture.channel = 1) amostraria nas coordenadas erradas
  if ((m.metalnessMap?.channel ?? 0) !== 0 || (m.normalMap?.channel ?? 0) !== 0 || (m.aoMap?.channel ?? 0) !== 0) return 'uvChannel';
  if (m.normalMap) {
    if (m.normalMapType !== TANGENT_SPACE_NORMAL_MAP) return 'normalMapType';
    if ((object as Object3D & { geometry?: { attributes: Record<string, unknown> } }).geometry?.attributes['tangent']) return 'tangent';
  }
  if (m.flatShading) return 'flatShading';
  if (m.specularIntensityMap || m.specularColorMap) return 'specularMap';
  // Ajuste PBR (SPEC-0781): roughness/metalness/normalScale já são params e a anisotropia vem do
  // sampler do three; o host não desenha o reflexo do ambiente, então `envMapIntensity` ligado recusa.
  // `aoMapIntensity` age com `aoMap` (SPEC-0787): é o `material.aoMapIntensity`, um param.
  if ((m.userData?.[PBR_TUNING_KEY] as PbrTuning | undefined)?.envMapIntensity !== undefined) return 'envMapIntensity';
  return null;
}

/** The three's direct-specular F0 before the metalness mix: 0.04, or the Physical's ior/specular. */
export function writeSpecularF0(material: Material, out: Float32Array, at: number): void {
  const m = material as StandardMaterial;
  if (m.ior === undefined) {
    out.fill(DIELECTRIC_F0, at, at + RGB);
    return;
  }
  const r = (m.ior - 1) / (m.ior + 1);
  const c = m.specularColor ?? { r: 1, g: 1, b: 1 };
  const k = m.specularIntensity ?? 1;
  out[at] = Math.min(r * r * c.r, 1) * k;
  out[at + 1] = Math.min(r * r * c.g, 1) * k;
  out[at + 2] = Math.min(r * r * c.b, 1) * k;
}

/** Model textures after the lit ones, in binding order (the DFG LUT is always last). */
function extraTextures(variant: readonly string[], more: readonly string[] = []): string[] {
  const has = (f: string): boolean => variant.includes(f);
  return [...(has('metalRoughMap') ? ['metalRough'] : []), ...(has('normalMap') ? ['normal'] : []), ...(has('aoMap') ? ['ao'] : []), ...more, 'dfg'];
}

/** What a model built on `standard` adds (SPEC-0662): `Params` fields after the standard ones, textures bound before the DFG LUT, and the WGSL that sets `diffuse`. */
export interface StandardExtras {
  params?: string;
  textures?: readonly string[];
  diffuse?: string;
  /** WGSL after the metal/rough sample that may change `roughnessFactor`/`metalness` (SPEC-0780). */
  surface?: string;
  /** vec4 WGSL expression of a tangent-space normal sample in [0, 1]: turns the normal map on (SPEC-0780). */
  normalSample?: string;
}

const DFG_SIZE = 16;
/**
 * The three's DFG LUT (16x16, RG16F: scale, bias), copied from
 * `three/src/nodes/functions/BSDF/DFGLUT.js` (r184, MIT): the three keeps it private to that module.
 */
const DFG_DATA = new Uint16Array([
  0x30b5, 0x3ad1, 0x314c, 0x3a4d, 0x33d2, 0x391c, 0x35ef, 0x3828, 0x37f3, 0x36a6, 0x38d1, 0x3539, 0x3979, 0x3410, 0x39f8, 0x3252, 0x3a53, 0x30f0, 0x3a94, 0x2fc9, 0x3abf, 0x2e35, 0x3ada, 0x2d05, 0x3ae8, 0x2c1f, 0x3aed, 0x2ae0, 0x3aea, 0x29d1, 0x3ae1, 0x28ff,
  0x3638, 0x38e4, 0x364a, 0x38ce, 0x3699, 0x385e, 0x374e, 0x372c, 0x3839, 0x35a4, 0x38dc, 0x3462, 0x396e, 0x32c4, 0x39de, 0x3134, 0x3a2b, 0x3003, 0x3a59, 0x2e3a, 0x3a6d, 0x2ce1, 0x3a6e, 0x2bba, 0x3a5f, 0x2a33, 0x3a49, 0x290a, 0x3a2d, 0x2826, 0x3a0a, 0x26e8,
  0x3894, 0x36d7, 0x3897, 0x36c9, 0x38a3, 0x3675, 0x38bc, 0x35ac, 0x38ee, 0x349c, 0x393e, 0x3332, 0x3997, 0x3186, 0x39e2, 0x3038, 0x3a13, 0x2e75, 0x3a29, 0x2cf5, 0x3a2d, 0x2bac, 0x3a21, 0x29ff, 0x3a04, 0x28bc, 0x39dc, 0x2790, 0x39ad, 0x261a, 0x3978, 0x24fa,
  0x39ac, 0x34a8, 0x39ac, 0x34a3, 0x39ae, 0x3480, 0x39ae, 0x3423, 0x39b1, 0x330e, 0x39c2, 0x31a9, 0x39e0, 0x3063, 0x39fc, 0x2eb5, 0x3a0c, 0x2d1d, 0x3a14, 0x2bcf, 0x3a07, 0x29ff, 0x39e9, 0x28a3, 0x39be, 0x273c, 0x3989, 0x25b3, 0x394a, 0x2488, 0x3907, 0x2345,
  0x3a77, 0x3223, 0x3a76, 0x321f, 0x3a73, 0x3204, 0x3a6a, 0x31b3, 0x3a58, 0x3114, 0x3a45, 0x303b, 0x3a34, 0x2eb6, 0x3a26, 0x2d31, 0x3a1e, 0x2bef, 0x3a0b, 0x2a0d, 0x39ec, 0x28a1, 0x39c0, 0x271b, 0x3987, 0x2580, 0x3944, 0x2449, 0x38fa, 0x22bd, 0x38ac, 0x2155,
  0x3b07, 0x2fca, 0x3b06, 0x2fca, 0x3b00, 0x2fb8, 0x3af4, 0x2f7c, 0x3adb, 0x2eea, 0x3ab4, 0x2e00, 0x3a85, 0x2cec, 0x3a5e, 0x2bc5, 0x3a36, 0x2a00, 0x3a0d, 0x2899, 0x39dc, 0x2707, 0x39a0, 0x2562, 0x395a, 0x2424, 0x390b, 0x2268, 0x38b7, 0x20fd, 0x385f, 0x1fd1,
  0x3b69, 0x2cb9, 0x3b68, 0x2cbb, 0x3b62, 0x2cbb, 0x3b56, 0x2cae, 0x3b3b, 0x2c78, 0x3b0d, 0x2c0a, 0x3acf, 0x2ae3, 0x3a92, 0x2998, 0x3a54, 0x2867, 0x3a17, 0x26d0, 0x39d3, 0x253c, 0x3989, 0x2402, 0x3935, 0x2226, 0x38dc, 0x20bd, 0x387d, 0x1f54, 0x381d, 0x1db3,
  0x3ba9, 0x296b, 0x3ba8, 0x296f, 0x3ba3, 0x297b, 0x3b98, 0x2987, 0x3b7f, 0x2976, 0x3b4e, 0x2927, 0x3b0e, 0x2895, 0x3ac2, 0x27b7, 0x3a73, 0x263b, 0x3a23, 0x24e7, 0x39d0, 0x239b, 0x3976, 0x21d9, 0x3917, 0x207e, 0x38b2, 0x1ee7, 0x384b, 0x1d53, 0x37c7, 0x1c1e,
  0x3bd2, 0x25cb, 0x3bd1, 0x25d3, 0x3bcd, 0x25f0, 0x3bc2, 0x261f, 0x3bad, 0x2645, 0x3b7d, 0x262d, 0x3b3e, 0x25c4, 0x3aec, 0x250f, 0x3a93, 0x243a, 0x3a32, 0x22ce, 0x39d0, 0x215b, 0x3969, 0x202a, 0x38fe, 0x1e6e, 0x388f, 0x1cf1, 0x381f, 0x1b9b, 0x3762, 0x19dd,
  0x3be9, 0x21ab, 0x3be9, 0x21b7, 0x3be5, 0x21e5, 0x3bdd, 0x2241, 0x3bc9, 0x22a7, 0x3ba0, 0x22ec, 0x3b62, 0x22cd, 0x3b0f, 0x2247, 0x3aae, 0x2175, 0x3a44, 0x2088, 0x39d4, 0x1f49, 0x3960, 0x1dbe, 0x38e9, 0x1c77, 0x3870, 0x1ae8, 0x37f1, 0x1953, 0x3708, 0x181b,
  0x3bf6, 0x1cea, 0x3bf6, 0x1cfb, 0x3bf3, 0x1d38, 0x3bec, 0x1dbd, 0x3bda, 0x1e7c, 0x3bb7, 0x1f25, 0x3b7d, 0x1f79, 0x3b2c, 0x1f4c, 0x3ac6, 0x1ea6, 0x3a55, 0x1dbb, 0x39da, 0x1cbd, 0x395a, 0x1b9d, 0x38d8, 0x1a00, 0x3855, 0x18ac, 0x37ab, 0x173c, 0x36b7, 0x1598,
  0x3bfc, 0x1736, 0x3bfc, 0x1759, 0x3bf9, 0x17e7, 0x3bf4, 0x1896, 0x3be4, 0x1997, 0x3bc6, 0x1aa8, 0x3b91, 0x1b84, 0x3b43, 0x1bd2, 0x3ade, 0x1b8a, 0x3a65, 0x1acd, 0x39e2, 0x19d3, 0x3957, 0x18cd, 0x38ca, 0x17b3, 0x383e, 0x1613, 0x376d, 0x14bf, 0x366f, 0x135e,
  0x3bff, 0x101b, 0x3bff, 0x1039, 0x3bfc, 0x10c8, 0x3bf9, 0x1226, 0x3bea, 0x1428, 0x3bcf, 0x1584, 0x3b9f, 0x16c5, 0x3b54, 0x179a, 0x3af0, 0x17ce, 0x3a76, 0x1771, 0x39ea, 0x16a4, 0x3956, 0x15a7, 0x38bf, 0x14a7, 0x3829, 0x1379, 0x3735, 0x11ea, 0x362d, 0x10a1,
  0x3c00, 0x061b, 0x3c00, 0x066a, 0x3bfe, 0x081c, 0x3bfa, 0x0a4c, 0x3bed, 0x0d16, 0x3bd5, 0x0fb3, 0x3ba9, 0x114d, 0x3b63, 0x127c, 0x3b01, 0x132f, 0x3a85, 0x1344, 0x39f4, 0x12d2, 0x3957, 0x120d, 0x38b5, 0x1122, 0x3817, 0x103c, 0x3703, 0x0ed3, 0x35f0, 0x0d6d,
  0x3c00, 0x007a, 0x3c00, 0x0089, 0x3bfe, 0x011d, 0x3bfb, 0x027c, 0x3bf0, 0x04fa, 0x3bda, 0x0881, 0x3bb1, 0x0acd, 0x3b6f, 0x0c97, 0x3b10, 0x0d7b, 0x3a93, 0x0df1, 0x39fe, 0x0def, 0x3959, 0x0d8a, 0x38af, 0x0ce9, 0x3808, 0x0c31, 0x36d5, 0x0af0, 0x35b9, 0x09a3,
  0x3c00, 0x0000, 0x3c00, 0x0001, 0x3bff, 0x0015, 0x3bfb, 0x0059, 0x3bf2, 0x00fd, 0x3bdd, 0x01df, 0x3bb7, 0x031c, 0x3b79, 0x047c, 0x3b1d, 0x05d4, 0x3aa0, 0x06d5, 0x3a08, 0x075a, 0x395d, 0x075e, 0x38aa, 0x06f7, 0x37f4, 0x0648, 0x36ac, 0x0576, 0x3586, 0x049f
]);

let dfgLut: DataTexture | null = null;

/** The DFG LUT, built like the three's (linear filter, clamp, no mipmaps). */
export function dfgTexture(): DataTexture {
  if (dfgLut === null) {
    dfgLut = new DataTexture(DFG_DATA, DFG_SIZE, DFG_SIZE, RGFormat, HalfFloatType);
    dfgLut.name = 'native.DFG_LUT';
    dfgLut.minFilter = LinearFilter;
    dfgLut.magFilter = LinearFilter;
    dfgLut.wrapS = ClampToEdgeWrapping;
    dfgLut.wrapT = ClampToEdgeWrapping;
    dfgLut.generateMipmaps = false;
    dfgLut.needsUpdate = true;
  }
  return dfgLut;
}

/** BRDF functions of the three's PhysicalLightingModel, as it generates them. */
const BRDF_WGSL = /* wgsl */ `
const DIELECTRIC_F0 = 0.04;
const MIN_ROUGHNESS = 0.0525;
const FRESNEL_A = -5.55473;
const FRESNEL_B = 6.98316;
const FAVG_FACTOR = 0.047619;
const DIVISION_EPSILON = 0.000001;

fn V_GGX_SmithCorrelated(alpha : f32, dotNL : f32, dotNV : f32) -> f32 {
  let a2 = alpha * alpha;
  return 0.5 / max((dotNL * sqrt(a2 + ((1.0 - a2) * (dotNV * dotNV)))) + (dotNV * sqrt(a2 + ((1.0 - a2) * (dotNL * dotNL)))), DIVISION_EPSILON);
}

fn D_GGX(alpha : f32, dotNH : f32) -> f32 {
  let a2 = alpha * alpha;
  let denom = 1.0 - ((dotNH * dotNH) * (1.0 - a2));
  return (a2 / (denom * denom)) * RECIPROCAL_PI;
}

/** DFG LUT at (roughness, dot): no mipmaps, so level 0 equals the three's textureSample. */
fn nativeDfg(roughness : f32, dotNX : f32) -> vec2<f32> {
  return textureSampleLevel(dfgTexture, dfgSampler, vec2<f32>(roughness, dotNX), 0.0).xy;
}

fn BRDF_GGX_Multiscatter(lightDirection : vec3<f32>, viewDirection : vec3<f32>, normal : vec3<f32>, specularColor : vec3<f32>, roughness : f32) -> vec3<f32> {
  let halfDirection = normalize(lightDirection + viewDirection);
  let dotVH = clamp(dot(viewDirection, halfDirection), 0.0, 1.0);
  let fresnel = exp2(((dotVH * FRESNEL_A) - FRESNEL_B) * dotVH);
  let alpha = roughness * roughness;
  let dotNV = clamp(dot(normal, viewDirection), 0.0, 1.0);
  let dotNL = clamp(dot(normal, lightDirection), 0.0, 1.0);
  let dfgV = nativeDfg(roughness, dotNV);
  let dfgL = nativeDfg(roughness, dotNL);
  let fAvg = specularColor + ((vec3<f32>(1.0) - specularColor) * vec3<f32>(FAVG_FACTOR));
  let essV = 1.0 - (dfgV.x + dfgV.y);
  let essL = 1.0 - (dfgL.x + dfgL.y);
  let single = (((specularColor * vec3<f32>(1.0 - fresnel)) + vec3<f32>(1.0 * fresnel)) * vec3<f32>(V_GGX_SmithCorrelated(alpha, dotNL, dotNV))) * vec3<f32>(D_GGX(alpha, clamp(dot(normal, halfDirection), 0.0, 1.0)));
  let multi = ((((specularColor * vec3<f32>(dfgV.x)) + vec3<f32>(1.0 * dfgV.y)) * ((specularColor * vec3<f32>(dfgL.x)) + vec3<f32>(1.0 * dfgL.y))) * fAvg) / ((vec3<f32>(1.0) - ((vec3<f32>(essV * essL) * fAvg) * fAvg)) + vec3<f32>(DIVISION_EPSILON));
  return single + (multi * vec3<f32>(essV * essL));
}
`;

export const standardModel: NativeModelDef = {
  name: 'standard',
  paramFloats: STANDARD_MODEL_PARAM_FLOATS,

  variant(c, object: Object3D, material) {
    const why = standardRefusal(object, material);
    if (why !== null) {
      const key = `standard:${why}|${material.name || material.type}`;
      litRefusalCounts.set(key, (litRefusalCounts.get(key) ?? 0) + 1);
      return null;
    }
    const variant = litVariant(c, material, ACCEPTED)?.filter((f) => f !== 'specularIor') ?? null;
    if (variant && environmentFoldActive()) variant.push('envSpecular');
    return variant;
  },

  attributes: litAttributes,

  wgsl: (variant) => standardWgsl(variant),

  writeParams(material, out) {
    writeStandardParams(material, out);
    const m = material as StandardMaterial;
    out.fill(0, AO_INTENSITY_AT, STANDARD_MODEL_PARAM_FLOATS);
    out[AO_INTENSITY_AT] = m.aoMapIntensity ?? 1;
    writeUvTransform(out, AO_TRANSFORM_AT, m.aoMap ?? null);
  },

  textures(material, variant) {
    const m = material as StandardMaterial;
    const out = litTextures(material, variant);
    if (variant.includes('metalRoughMap')) out.push(m.metalnessMap);
    if (variant.includes('normalMap')) out.push(m.normalMap);
    if (variant.includes('aoMap')) out.push(m.aoMap);
    return [...out, dfgTexture()];
  },
};

/** WGSL of the `standard` model; `extras` lets a model reuse its lighting with its own base color (SPEC-0662). */
export function standardWgsl(variant: readonly string[], extras: StandardExtras = {}): string {
  const metalRough = variant.includes('metalRoughMap')
    ? `let metalRough = textureSample(metalRoughTexture, metalRoughSampler, (params.metalRoughMapTransform * vec3<f32>(in.uv, 1.0)).xy);
  metalness = metalness * metalRough.z;
  roughnessFactor = roughnessFactor * metalRough.y;`
    : '';
  const ao = variant.includes('aoMap');
  const envSpecular = variant.includes('envSpecular');
  const params = STANDARD_PARAMS_WGSL + (ao ? AO_PARAMS_WGSL : '') + (extras.params ?? '');
  return /* wgsl */ `${litVertexWgsl(variant, params, extraTextures(variant, extras.textures))}
${BRDF_WGSL}
@fragment
fn fs(in : VOut, @builtin(front_facing) isFront : bool) -> @location(0) vec4<f32> {
${litSurfaceWgsl(variant, extras.diffuse, extras.normalSample)}
  var metalness = params.metalness;
  var roughnessFactor = params.roughness;
  ${metalRough}${extras.surface ?? ''}${ao ? AO_SAMPLE_WGSL : ''}
  let normalDelta = max(abs(dpdx(normalGeometry)), abs(-dpdy(normalGeometry)));
  let roughness = min(max(roughnessFactor, MIN_ROUGHNESS) + max(max(normalDelta.x, normalDelta.y), normalDelta.z), 1.0);
  let specularColor = mix(params.specularF0, diffuse.xyz, metalness);
  let diffuseContribution = diffuse.xyz * vec3<f32>(1.0 - metalness);
  let viewDirection = normalize(-in.positionView);
  let sunIrradiance = vec3<f32>(clamp(dot(normal, sunDirection), 0.0, 1.0)) * sunColor;
  var directDiffuse = sunIrradiance * (diffuseContribution * vec3<f32>(RECIPROCAL_PI));
  var directSpecular = sunIrradiance * BRDF_GGX_Multiscatter(sunDirection, viewDirection, normal, specularColor, roughness);
  let irradiance = nativeHemiIrradiance(normal);
  var spotDiffuse = vec3<f32>(0.0);
  var spotSpecular = vec3<f32>(0.0);
  for (var i = 0u; i < lights.spotCount; i++) {
    let spot = nativeSpot(i, in.positionView);
    let spotIrradiance = vec3<f32>(clamp(dot(normal, spot.direction), 0.0, 1.0)) * spot.color;
    spotDiffuse = spotDiffuse + (spotIrradiance * (diffuseContribution * vec3<f32>(RECIPROCAL_PI)));
    spotSpecular = spotSpecular + (spotIrradiance * BRDF_GGX_Multiscatter(spot.direction, viewDirection, normal, specularColor, roughness));
  }
  directDiffuse = directDiffuse + spotDiffuse;
  directSpecular = directSpecular + spotSpecular;
  let indirectDiffuse = irradiance * (diffuseContribution * vec3<f32>(RECIPROCAL_PI))${ao ? ' * vec3<f32>(ambientOcclusion)' : ''};
${envSpecular ? envSpecularWgsl(ao) : ''}  let outgoingLight = (directDiffuse + indirectDiffuse) + directSpecular${envSpecular ? ' + indirectSpecular' : ''};
${litOutputWgsl(variant)}
}
`;
}

/** The `aoMap` sample (MaterialNode: `(r - 1) · intensity + 1`); multiplies the indirect light. */
const AO_SAMPLE_WGSL = /* wgsl */ `
  let ambientOcclusion = ((textureSample(aoTexture, aoSampler, (params.aoMapTransform * vec3<f32>(in.uv, 1.0)).xy).x - 1.0) * params.aoMapIntensity) + 1.0;`;

/**
 * Environment specular approximated from the folded hemisphere (SPEC-0786): radiance in the
 * reflected direction ≈ `irradiance(R) / π` (roughness 1), times the three's `EnvironmentBRDF`;
 * with `aoMap`, the three's specular occlusion.
 */
function envSpecularWgsl(ao: boolean): string {
  const occlusion = ao
    ? `  let aoNV = clamp(dot(normal, viewDirection), 0.0, 1.0) + ambientOcclusion;
  indirectSpecular = indirectSpecular * vec3<f32>(clamp(ambientOcclusion - (1.0 - pow(aoNV, exp2((-${SPECULAR_OCCLUSION_ROUGHNESS}.0 * roughness) - ${SPECULAR_OCCLUSION_BIAS}.0))), 0.0, 1.0));
`
    : '';
  return /* wgsl */ `  let envDfg = nativeDfg(roughness, clamp(dot(normal, viewDirection), 0.0, 1.0));
  var indirectSpecular = (nativeHemiIrradiance(reflect(-viewDirection, normal)) * vec3<f32>(RECIPROCAL_PI)) * ((specularColor * vec3<f32>(envDfg.x)) + vec3<f32>(envDfg.y));
${occlusion}`;
}

/** Params of the `standard` model (the first STANDARD_PARAM_FLOATS floats of a model built on it). */
export function writeStandardParams(material: Material, out: Float32Array): void {
  writeLitParams(material, out);
  const m = material as StandardMaterial;
  out.fill(0, METALNESS_AT, PARAM_FLOATS);
  out[METALNESS_AT] = m.metalness;
  out[ROUGHNESS_AT] = m.roughness;
  writeSpecularF0(material, out, SPECULAR_F0_AT);
  out[NORMAL_SCALE_AT] = m.normalScale?.x ?? 1;
  out[NORMAL_SCALE_AT + 1] = m.normalScale?.y ?? 1;
  writeUvTransform(out, METAL_ROUGH_TRANSFORM_AT, m.metalnessMap ?? null);
  writeUvTransform(out, NORMAL_TRANSFORM_AT, m.normalMap ?? null);
}
