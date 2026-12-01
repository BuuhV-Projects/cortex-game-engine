/**
 * Modelo nativo `cortexWaterSurface` (ADR-0807, SPEC-0808): a água Gerstner no renderer próprio do export. O `vs` refaz
 * a soma Gerstner no mundo e o `fs` chama o mesmo `waterShade` que o navegador usa por `wgslFn` (fonte única em
 * `waterSurfaceWgsl.ts`). A transparência, a ordem de desenho e o estado do pipeline são do núcleo.
 *
 * Os parâmetros são lidos dos uniforms TSL do material (guardados num `WeakMap`, nunca no `userData`), então mudar a
 * água ao vivo chega aqui sem reconstruir nada.
 */
import type { Material, Mesh, Object3D, Texture } from 'three';
import type { NativeModelDef } from './NativeModel.js';
import { WATER_PARAM_FLOATS, WATER_ROWS, WATER_ROW_FLOATS, WATER_WGSL, type WaterRow } from './waterSurfaceWgsl.js';

/** `userData.nativeMaterial` da água. */
export const WATER_SURFACE_MATERIAL = 'cortexWaterSurface';
/** Atributo por vértice do rio: direção XZ do traçado e posição na seção (SPEC-0808 §Rio). */
export const WATER_FLOW_ATTRIBUTE = 'waterFlow';

/** Um uniform TSL de `vec4` (só o que o modelo lê). */
interface Vec4Value { value: { x: number; y: number; z: number; w: number } }

/** O que o modelo lê de um material da água. */
export interface WaterSurfaceSource {
  rows: Readonly<Record<WaterRow, Vec4Value>>;
  /** A máscara de margem (1×1 preta sem máscara). */
  shore: { value: Texture | null };
}

const sources = new WeakMap<Material, WaterSurfaceSource>();

/** As linhas de parâmetro de um material da água, ou `undefined` (não é água): o espelho e a sombra nativa leem daqui (SPEC-0810). */
export function waterSurfaceSource(material: Material): WaterSurfaceSource | undefined {
  return sources.get(material);
}

/** Liga um material da água às suas linhas de parâmetro (feito pelo `createWaterSurfaceMaterial`). */
export function setWaterSurfaceSource(material: Material, source: WaterSurfaceSource): void {
  sources.set(material, source);
}

/** Features do material que o modelo desenha; qualquer outra recusa (o three desenha). */
const ACCEPTED = new Set(['fog', 'alpha', 'receiveShadow']);

function hasFlow(object: Object3D): boolean {
  return (object as Mesh).geometry?.getAttribute?.(WATER_FLOW_ATTRIBUTE) !== undefined;
}

/** A direção do traçado é do espaço local da malha; o vértice a leva ao mundo (nó do rio com rotação). */
const FLOW_TO_WORLD_WGSL =
  'out.flow = vec3<f32>((nativeModel(vin) * vec4<f32>(vin.waterFlow.x, 0.0, vin.waterFlow.y, 0.0)).xz, vin.waterFlow.z);';

/** O módulo WGSL de uma variante (`fog`, `flow`). */
function waterModuleWgsl(variant: readonly string[]): string {
  const flow = variant.includes('flow');
  const fog = variant.includes('fog');
  const rows = WATER_ROWS.map((r) => `  ${r} : vec4<f32>,`).join('\n');
  return `
struct Params {
${rows}
};
@group(2) @binding(0) var<uniform> params : Params;
@group(2) @binding(1) var shoreSampler : sampler;
@group(2) @binding(2) var shoreTexture : texture_2d<f32>;

${WATER_WGSL}

struct VOut {
  @builtin(position) clip : vec4<f32>,
  @location(0) world : vec3<f32>,
  @location(1) normal : vec3<f32>,
  @location(2) wave : vec2<f32>,
  @location(3) positionViewZ : f32,
  ${flow ? '@location(4) flow : vec3<f32>,' : ''}
};

@vertex
fn vs(vin : VIn) -> VOut {
  var out : VOut;
  let rest = (nativeModel(vin) * nativeLocal(vin)).xyz;
  let disp = waterGerstner(rest.xz, view.time, params.wind, params.waves, params.shape);
  let nf = waterGerstnerNormal(rest.xz, view.time, params.wind, params.waves, params.shape);
  let world = rest + disp;
  let viewPos = view.view * vec4<f32>(world, 1.0);
  out.clip = view.projection * viewPos;
  out.world = world;
  out.normal = nf.xyz;
  out.wave = vec2<f32>(nf.w, disp.y);
  out.positionViewZ = viewPos.z;
  ${flow ? FLOW_TO_WORLD_WGSL : ''}
  return out;
}

@fragment
fn fs(in : VOut) -> @location(0) vec4<f32> {
  let b = params.shoreBounds;
  let shoreUv = (in.world.xz - b.xy) / b.zw;
  let mask = textureSample(shoreTexture, shoreSampler, shoreUv).x;
  ${flow ? 'let flow = in.flow;\n  let shore = max(mask, flow.z * flow.z);' : 'let flow = vec3<f32>(0.0, 0.0, 0.0);\n  let shore = mask;'}
  let invView = transpose(mat3x3<f32>(view.view[0].xyz, view.view[1].xyz, view.view[2].xyz));
  let cam = -(invView * view.view[3].xyz);
  var color = waterShade(in.world, cam, normalize(in.normal), in.wave, flow, shore, view.time,
    params.body, params.deep, params.foam, params.wind, params.look, params.sun, params.sunColor, params.sky, params.horizon);
  ${fog ? 'color = vec4<f32>(mix(color.xyz, view.fogColor, smoothstep(view.fogNear, view.fogFar, -in.positionViewZ)), color.w);' : ''}
  ${variant.includes('alpha') ? '' : 'color.w = 1.0;'}
  return color;
}
`;
}

export const waterSurfaceModel: NativeModelDef = {
  name: WATER_SURFACE_MATERIAL,
  paramFloats: WATER_PARAM_FLOATS,
  attributeTypes: { [WATER_FLOW_ATTRIBUTE]: 'vec3<f32>' },

  variant(c, object, material) {
    if (!sources.has(material)) return null;
    for (const f of c.features) if (!ACCEPTED.has(f)) return null;
    const out = ['fog', 'alpha'].filter((f) => c.features.includes(f));
    if (hasFlow(object)) out.push('flow');
    return out;
  },

  attributes(variant) {
    return variant.includes('flow') ? ['position', WATER_FLOW_ATTRIBUTE] : ['position'];
  },

  wgsl: waterModuleWgsl,

  writeParams(material, out) {
    const rows = sources.get(material)?.rows;
    if (!rows) return;
    WATER_ROWS.forEach((name, i) => {
      const v = rows[name].value;
      const at = i * WATER_ROW_FLOATS;
      out[at] = v.x;
      out[at + 1] = v.y;
      out[at + 2] = v.z;
      out[at + 3] = v.w;
    });
  },

  textures(material) {
    return [sources.get(material)?.shore.value ?? null];
  },
};
