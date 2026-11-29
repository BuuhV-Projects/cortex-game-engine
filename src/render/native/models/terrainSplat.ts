/**
 * `terrainSplat` (SPEC-0662): the terrain paint material (`buildTerrainSplatMaterial`) in the native
 * renderer, so the terrain stops falling back to the three in JS. Its base color is the splat blend,
 * in the order of the WGSL the three 0.184 generates for it (DDD 00 dump): layers at `uv * repeat`,
 * splat at `uv`, `mix(color, Σ layer·w / max(Σw, 1e-4), clamp(Σw, 0, 1))`, alpha 1. Lighting, shadow
 * and fog are the `standard` model's.
 *
 * SPEC-0780 (opt-in): per-layer normal and ARM maps, per-layer roughness and anti-tiling, as variant features
 * (`splatNormal`, `splatArm`, `splatNormalRough`, `splatRough`, `splatAntiTile`). Without them, the WGSL is the one of before, byte for
 * byte. Normal and ARM together do not fit the group-2 texture budget: the model refuses (the three draws it);
 * `normalRough` (normal XY + roughness in one texture) gives normal and varying roughness within it (10 textures).
 */
import type { Material, Texture } from 'three';
import type { NativeModelDef } from './NativeModel.js';
import { litAttributes, litRefusalCounts, litVariant } from './lambert.js';
import { STANDARD_PARAM_FLOATS, dfgTexture, standardRefusal, standardWgsl, writeStandardParams, type StandardExtras } from './standard.js';
import { CSM_MAX_CASCADES } from '../frame/shadowCsm.js';

/** `userData.nativeMaterial` of the terrain paint material. */
export const TERRAIN_SPLAT_MATERIAL = 'cortexTerrainSplat';

/** Anti-tiling (SPEC-0780), shared by the TSL graph and the WGSL: second sample at `uv·repeat·scale + offset`. */
export const ANTI_TILE_SCALE = 0.23;
export const ANTI_TILE_OFFSET = [0.37, 0.61] as const;
/** Blend noise: `sin(p.x·X0 + sin(p.y·X1)) · sin(p.y·Y0 + sin(p.x·Y1))`, `p = uv · frequency` (mesh uv). */
export const ANTI_TILE_NOISE_FREQUENCY = 6;
export const ANTI_TILE_NOISE_X = [1.7, 2.3] as const;
export const ANTI_TILE_NOISE_Y = [1.3, 2.9] as const;
/** `smoothstep(low, high, noise)` = weight of the second sample. */
export const ANTI_TILE_BLEND_LOW = -0.35;
export const ANTI_TILE_BLEND_HIGH = 0.35;

/** What the terrain material turns on beyond the color (SPEC-0780). */
export interface TerrainSplatSourceOptions {
  normal?: boolean;
  arm?: boolean;
  roughness?: boolean;
  normalRough?: boolean;
  antiTile?: boolean;
}

/** The textures and tiling of one terrain material (nodes: their `.value` changes live). */
export interface TerrainSplatSource {
  splat: { value: Texture | null };
  layers: readonly { value: Texture | null }[];
  repeats: readonly { value: number }[];
  /** Per-layer normal maps (SPEC-0780), with `options.normal`. */
  normals?: readonly { value: Texture | null }[];
  /** Per-layer ARM maps (SPEC-0780), with `options.arm`. */
  arms?: readonly { value: Texture | null }[];
  /** Per-layer normalRough maps (SPEC-0780: RG = normal XY, B = roughness), with `options.normalRough`. */
  normalRoughs?: readonly { value: Texture | null }[];
  /** Per-layer roughness (SPEC-0780), with `options.roughness`, `options.arm` or `options.normalRough`. */
  roughness?: readonly { value: number }[];
  options?: TerrainSplatSourceOptions;
}

// A WeakMap and not `userData`: the nodes would go into the material's JSON.
const sources = new WeakMap<Material, TerrainSplatSource>();

/** Ties a terrain material to its splat and layers (done by `buildTerrainSplatMaterial`). */
export function setTerrainSplatSource(material: Material, source: TerrainSplatSource): void {
  sources.set(material, source);
}

const ROW_FLOATS = 4;
const REPEAT_AT = STANDARD_PARAM_FLOATS;
const ROUGHNESS_AT = REPEAT_AT + ROW_FLOATS;
const LAYER_COUNT = 4;
const LAYERS = ['layer0', 'layer1', 'layer2', 'layer3'] as const;
const NORMALS = ['splatNormal0', 'splatNormal1', 'splatNormal2', 'splatNormal3'] as const;
const ARMS = ['splatArm0', 'splatArm1', 'splatArm2', 'splatArm3'] as const;
const NORMAL_ROUGHS = ['splatNormalRough0', 'splatNormalRough1', 'splatNormalRough2', 'splatNormalRough3'] as const;
/** Splat channels in layer order (WGSL vector components). */
const COMPONENTS = ['x', 'y', 'z', 'w'] as const;
/** Features the terrain draws (the classification of its material). */
const ACCEPTED = ['fog', 'alpha', 'receiveShadow'];
/** WebGPU's default `maxSampledTexturesPerShaderStage`; group 1 takes one per shadow cascade. */
const MAX_SAMPLED_TEXTURES_PER_STAGE = 16;
const GROUP2_TEXTURE_BUDGET = MAX_SAMPLED_TEXTURES_PER_STAGE - CSM_MAX_CASCADES;
/** Splat + 4 layers + DFG LUT. */
const BASE_TEXTURES = 2 + LAYER_COUNT;

const DIFFUSE_WGSL = /* wgsl */ `
  let splat = textureSample(splatTexture, splatSampler, in.uv);
  let layer0 = textureSample(layer0Texture, layer0Sampler, in.uv * vec2<f32>(params.layerRepeat.x));
  let layer1 = textureSample(layer1Texture, layer1Sampler, in.uv * vec2<f32>(params.layerRepeat.y));
  let layer2 = textureSample(layer2Texture, layer2Sampler, in.uv * vec2<f32>(params.layerRepeat.z));
  let layer3 = textureSample(layer3Texture, layer3Sampler, in.uv * vec2<f32>(params.layerRepeat.w));
  let weight = ((splat.x + splat.y) + splat.z) + splat.w;
  let blended = ((((layer0.xyz * vec3<f32>(splat.x)) + (layer1.xyz * vec3<f32>(splat.y))) + (layer2.xyz * vec3<f32>(splat.z))) + (layer3.xyz * vec3<f32>(splat.w))) / vec3<f32>(max(weight, 0.0001));
  var diffuse = vec4<f32>(mix(params.color, blended, clamp(weight, 0.0, 1.0)), 1.0);`;

/** The SPEC-0780 features of a source, in variant order. */
function optionFeatures(o: TerrainSplatSourceOptions = {}): string[] {
  const out: string[] = [];
  if (o.normal) out.push('splatNormal');
  if (o.arm) out.push('splatArm');
  if (o.normalRough) out.push('splatNormalRough');
  if (o.roughness || o.arm || o.normalRough) out.push('splatRough');
  if (o.antiTile) out.push('splatAntiTile');
  return out;
}

const textureCount = (variant: readonly string[]): number =>
  BASE_TEXTURES + [variant.includes('splatNormal'), variant.includes('splatArm'), variant.includes('splatNormalRough')].filter(Boolean).length * LAYER_COUNT;

/** WGSL float literal (always with a decimal point). */
const f = (x: number): string => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** `Σ term(i)·splat.c / max(weight, 1e-4)` mixed into `base` by the painted amount. */
function weightedWgsl(base: string, term: (i: number) => string, vec3: boolean): string {
  const cast = (c: string): string => (vec3 ? `vec3<f32>(${c})` : c);
  let sum = `(${term(0)} * ${cast(`splat.${COMPONENTS[0]}`)})`;
  for (let i = 1; i < LAYER_COUNT; i++) sum = `(${sum} + (${term(i)} * ${cast(`splat.${COMPONENTS[i]}`)}))`;
  return `mix(${base}, ${sum} / ${cast('max(weight, 0.0001)')}, ${cast('clamp(weight, 0.0, 1.0)')})`;
}

/** Base color (and the normal/ARM samples) of a variant with SPEC-0780 features. */
function optionDiffuseWgsl(variant: readonly string[]): string {
  const antiTile = variant.includes('splatAntiTile');
  const sample = (name: string, i: number): string => {
    const one = (uv: string): string => `textureSample(${name}Texture, ${name}Sampler, ${uv})`;
    const uv = `layerUv${i}`;
    if (!antiTile) return one(uv);
    const far = `(${uv} * ${f(ANTI_TILE_SCALE)}) + vec2<f32>(${f(ANTI_TILE_OFFSET[0])}, ${f(ANTI_TILE_OFFSET[1])})`;
    return `mix(${one(uv)}, ${one(far)}, vec4<f32>(antiTileMix))`;
  };
  const lines = ['', '  let splat = textureSample(splatTexture, splatSampler, in.uv);'];
  if (antiTile) {
    lines.push(
      `  let antiTileP = in.uv * ${f(ANTI_TILE_NOISE_FREQUENCY)};`,
      `  let antiTileNoise = sin((antiTileP.x * ${f(ANTI_TILE_NOISE_X[0])}) + sin(antiTileP.y * ${f(ANTI_TILE_NOISE_X[1])})) * sin((antiTileP.y * ${f(ANTI_TILE_NOISE_Y[0])}) + sin(antiTileP.x * ${f(ANTI_TILE_NOISE_Y[1])}));`,
      `  let antiTileMix = smoothstep(${f(ANTI_TILE_BLEND_LOW)}, ${f(ANTI_TILE_BLEND_HIGH)}, antiTileNoise);`,
    );
  }
  for (let i = 0; i < LAYER_COUNT; i++) {
    lines.push(`  let layerUv${i} = in.uv * vec2<f32>(params.layerRepeat.${COMPONENTS[i]});`, `  let layer${i} = ${sample(LAYERS[i]!, i)};`);
  }
  if (variant.includes('splatNormal')) for (let i = 0; i < LAYER_COUNT; i++) lines.push(`  let normal${i} = ${sample(NORMALS[i]!, i)};`);
  if (variant.includes('splatArm')) for (let i = 0; i < LAYER_COUNT; i++) lines.push(`  let arm${i} = ${sample(ARMS[i]!, i)};`);
  const normalRough = variant.includes('splatNormalRough');
  if (normalRough) {
    for (let i = 0; i < LAYER_COUNT; i++) {
      // RG = normal XY em [0, 1]; Z reconstruído e devolvido a [0, 1], como a amostra de um normal map
      lines.push(
        `  let normalRough${i} = ${sample(NORMAL_ROUGHS[i]!, i)};`,
        `  let normalRoughXy${i} = (normalRough${i}.xy * 2.0) - vec2<f32>(1.0);`,
        `  let normalRoughRaw${i} = vec3<f32>(normalRough${i}.xy, (sqrt(max(1.0 - dot(normalRoughXy${i}, normalRoughXy${i}), 0.0)) * 0.5) + 0.5);`,
      );
    }
  }
  lines.push(
    '  let weight = ((splat.x + splat.y) + splat.z) + splat.w;',
    `  let blended = ${weightedWgsl('params.color', (i) => `layer${i}.xyz`, true)};`,
    '  var diffuse = vec4<f32>(blended, 1.0);',
  );
  const normal = variant.includes('splatNormal');
  // a camada usa normal OU normalRough: o slot que ela não usa é neutro, então a soma menos um neutro é o dela
  const layerNormal = (i: number): string =>
    normal && normalRough ? `((normal${i}.xyz + normalRoughRaw${i}) - vec3<f32>(0.5, 0.5, 1.0))` : normal ? `normal${i}.xyz` : `normalRoughRaw${i}`;
  if (normal || normalRough) lines.push(`  let splatNormal = ${weightedWgsl('vec3<f32>(0.5, 0.5, 1.0)', layerNormal, true)};`);
  return lines.join('\n');
}

/** Roughness and metalness of a variant with `splatRough` (after the standard's, before the lighting). */
function optionSurfaceWgsl(variant: readonly string[]): string {
  const arm = variant.includes('splatArm');
  const normalRough = variant.includes('splatNormalRough');
  const rough = (i: number): string => {
    let r = `params.layerRoughness.${COMPONENTS[i]}`;
    if (arm) r = `(arm${i}.y * ${r})`;
    if (normalRough) r = `(normalRough${i}.z * ${r})`;
    return r;
  };
  const out = [`\n  roughnessFactor = ${weightedWgsl('roughnessFactor', rough, false)};`];
  if (arm) out.push(`  metalness = ${weightedWgsl('metalness', (i) => `arm${i}.z`, false)};`);
  return out.join('\n');
}

/** What `terrainSplat` adds to `standard` for a variant (no SPEC-0780 feature = the extras of before). */
function terrainExtras(variant: readonly string[]): StandardExtras {
  const features = optionFeatures({
    normal: variant.includes('splatNormal'), arm: variant.includes('splatArm'),
    roughness: variant.includes('splatRough'), normalRough: variant.includes('splatNormalRough'), antiTile: variant.includes('splatAntiTile'),
  });
  if (features.length === 0) return { params: 'layerRepeat : vec4<f32>,', textures: ['splat', ...LAYERS], diffuse: DIFFUSE_WGSL };
  return {
    params: `layerRepeat : vec4<f32>,${variant.includes('splatRough') ? '\n  layerRoughness : vec4<f32>,' : ''}`,
    textures: ['splat', ...LAYERS, ...(variant.includes('splatNormal') ? NORMALS : []), ...(variant.includes('splatArm') ? ARMS : []), ...(variant.includes('splatNormalRough') ? NORMAL_ROUGHS : [])],
    diffuse: optionDiffuseWgsl(variant),
    ...(variant.includes('splatRough') ? { surface: optionSurfaceWgsl(variant) } : {}),
    ...(variant.includes('splatNormal') || variant.includes('splatNormalRough') ? { normalSample: 'vec4<f32>(splatNormal, 1.0)' } : {}),
  };
}

export const terrainSplatModel: NativeModelDef = {
  name: 'terrainSplat',
  paramFloats: STANDARD_PARAM_FLOATS + 2 * ROW_FLOATS,

  variant(c, object, material) {
    const source = sources.get(material);
    if (source === undefined || standardRefusal(object, material) !== null) return null;
    const v = litVariant(c, material, ACCEPTED);
    if (v === null) return null;
    const variant = [...v, 'splat', ...optionFeatures(source.options)];
    if (textureCount(variant) > GROUP2_TEXTURE_BUDGET) {
      // normal + ARM (or with normalRough): 14+ textures do not fit beside the shadow cascades; the three draws it
      const key = `terrainSplat:textureBudget|${material.name || material.type}`;
      litRefusalCounts.set(key, (litRefusalCounts.get(key) ?? 0) + 1);
      return null;
    }
    return variant;
  },

  attributes: litAttributes,

  wgsl: (variant) => standardWgsl(variant, terrainExtras(variant)),

  writeParams(material, out) {
    writeStandardParams(material, out);
    const s = sources.get(material);
    const repeats = s?.repeats ?? [];
    const roughness = s?.roughness ?? [];
    for (let i = 0; i < ROW_FLOATS; i++) {
      out[REPEAT_AT + i] = repeats[i]?.value ?? 1;
      out[ROUGHNESS_AT + i] = roughness[i]?.value ?? 1;
    }
  },

  textures(material, variant) {
    const s = sources.get(material)!;
    const values = (nodes: readonly { value: Texture | null }[] | undefined): (Texture | null)[] => (nodes ?? []).map((n) => n.value);
    return [
      s.splat.value,
      ...values(s.layers),
      ...(variant.includes('splatNormal') ? values(s.normals) : []),
      ...(variant.includes('splatArm') ? values(s.arms) : []),
      ...(variant.includes('splatNormalRough') ? values(s.normalRoughs) : []),
      dfgTexture(),
    ];
  },
};
