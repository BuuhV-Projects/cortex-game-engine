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
import { waterScreenWgsl } from './waterScreenWgsl.js';
import { WATER_TOUCH_ROWS_A, WATER_TOUCH_ROWS_B } from './waterTouchWgsl.js';
import { sceneCopy } from '../../SceneCopy.js';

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
  /** Variante de tela (reflexo/refração, SPEC-0812): lê a cópia da cena. */
  screen?: boolean;
  /** Toques na superfície (SPEC-0838). */
  touches?: boolean;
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

/** Espuma pela inclinação (SPEC-0818): só com a opção ligada e a malha com normal. */
function hasSlope(object: Object3D, material: Material): boolean {
  return (sources.get(material)?.rows.slope.value.x ?? 0) > 0 && (object as Mesh).geometry?.getAttribute?.('normal') !== undefined;
}

/** A normal da malha no mundo, para a espuma pela inclinação (quanto inclina e para onde a face desce). */
const GEO_NORMAL_WGSL = 'out.geoN = normalize(nativeNormalMatrix(vin) * nativeLocalNormal(vin));';

/** A direção do traçado é do espaço local da malha; o vértice a leva ao mundo (nó do rio com rotação). */
const FLOW_TO_WORLD_WGSL =
  'out.flow = vec3<f32>((nativeModel(vin) * vec4<f32>(vin.waterFlow.x, 0.0, vin.waterFlow.y, 0.0)).xz, vin.waterFlow.z);';

/** Onde o `z` da linha `screen` (profundidade válida, SPEC-0812) cai no bloco. */
const SCREEN_VALID_AT = WATER_ROWS.indexOf('screen') * WATER_ROW_FLOATS + 2;

/** Bindings da cópia da cena (variante `screen`, SPEC-0812): depois do par da margem; os samplers ficam sem uso. */
const SCREEN_BINDINGS_WGSL = `
@group(2) @binding(4) var sceneColorTexture : texture_2d<f32>;
@group(2) @binding(6) var sceneDepthTexture : texture_depth_2d;
${waterScreenWgsl('texture_depth_2d')}
`;

/** A chamada do sombreamento: o `waterShade` de sempre ou, com `screen`, o que lê a cópia da cena. */
const SHADE_ARGS =
  'params.body, params.deep, params.foam, params.wind, params.look, params.sun, params.sunColor, params.sky, params.horizon, params.slope, geoN, touch, params.screen.w';
const SHADE_CALL = `waterShade(in.world, cam, normalize(in.normal), in.wave, flow, shore, view.time,
    ${SHADE_ARGS})`;
const SHADE_SCREEN_CALL = `waterShadeScreen(in.world, cam, normalize(in.normal), in.wave, flow, shore, view.time,
    ${SHADE_ARGS}, in.clip.xy, view.view, view.projection, sceneColorTexture, sceneDepthTexture, params.screen)`;

const mat = (rows: readonly string[]): string => `mat4x4<f32>(${rows.map((r) => `params.${r}`).join(', ')})`;
/** Os toques no ponto da tela (SPEC-0838); a correnteza leva o centro deles. */
const TOUCH_WGSL = `let touchFlow = length(flow.xy);
  let touchDrift = select(vec2<f32>(0.0, 0.0), flow.xy / max(touchFlow, 0.0001) * params.wind.z, touchFlow > 0.001);
  let touch = waterTouch(in.world.xz, view.time, touchDrift, ${mat(WATER_TOUCH_ROWS_A.slice(0, 4))}, ${mat(WATER_TOUCH_ROWS_A.slice(4))},
    ${mat(WATER_TOUCH_ROWS_B.slice(0, 4))}, ${mat(WATER_TOUCH_ROWS_B.slice(4))});`;

/** O módulo WGSL de uma variante (`fog`, `flow`, `screen`). */
function waterModuleWgsl(variant: readonly string[]): string {
  const flow = variant.includes('flow');
  const fog = variant.includes('fog');
  const screen = variant.includes('screen');
  const slope = variant.includes('slope');
  const touch = variant.includes('touch');
  const rows = WATER_ROWS.map((r) => `  ${r} : vec4<f32>,`).join('\n');
  return `
struct Params {
${rows}
};
@group(2) @binding(0) var<uniform> params : Params;
@group(2) @binding(1) var shoreSampler : sampler;
@group(2) @binding(2) var shoreTexture : texture_2d<f32>;

${WATER_WGSL}
${screen ? SCREEN_BINDINGS_WGSL : ''}
struct VOut {
  @builtin(position) clip : vec4<f32>,
  @location(0) world : vec3<f32>,
  @location(1) normal : vec3<f32>,
  @location(2) wave : vec2<f32>,
  @location(3) positionViewZ : f32,
  ${flow ? '@location(4) flow : vec3<f32>,' : ''}
  ${slope ? '@location(5) geoN : vec3<f32>,' : ''}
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
  ${slope ? GEO_NORMAL_WGSL : ''}
  return out;
}

@fragment
fn fs(in : VOut) -> @location(0) vec4<f32> {
  let b = params.shoreBounds;
  let shoreUv = (in.world.xz - b.xy) / b.zw;
  let mask = textureSample(shoreTexture, shoreSampler, shoreUv).x;
  ${flow ? 'let flow = in.flow;\n  let shore = max(mask, flow.z * flow.z);' : 'let flow = vec3<f32>(0.0, 0.0, 0.0);\n  let shore = mask;'}
  let geoN = ${slope ? 'normalize(in.geoN)' : 'vec3<f32>(0.0, 1.0, 0.0)'};
  ${touch ? TOUCH_WGSL : 'let touch = vec3<f32>(0.0, 0.0, 0.0);'}
  let invView = transpose(mat3x3<f32>(view.view[0].xyz, view.view[1].xyz, view.view[2].xyz));
  let cam = -(invView * view.view[3].xyz);
  var color = ${screen ? SHADE_SCREEN_CALL : SHADE_CALL};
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
    if (hasSlope(object, material)) out.push('slope');
    if (sources.get(material)?.screen) out.push('screen');
    if (sources.get(material)?.touches) out.push('touch');
    return out;
  },

  sceneCopy: (variant) => variant.includes('screen'),

  attributes(variant) {
    return [
      'position',
      ...(variant.includes('slope') ? ['normal'] : []),
      ...(variant.includes('flow') ? [WATER_FLOW_ATTRIBUTE] : []),
    ];
  },

  wgsl: waterModuleWgsl,

  writeParams(material, out) {
    const source = sources.get(material);
    const rows = source?.rows;
    if (!rows) return;
    WATER_ROWS.forEach((name, i) => {
      const v = rows[name].value;
      const at = i * WATER_ROW_FLOATS;
      out[at] = v.x;
      out[at + 1] = v.y;
      out[at + 2] = v.z;
      out[at + 3] = v.w;
    });
    // a validade da cópia é da captura do quadro anterior (a captura vem depois desta escrita)
    if (source.screen) out[SCREEN_VALID_AT] = sceneCopy.depthValid.value;
  },

  textures(material, variant) {
    const shore = sources.get(material)?.shore.value ?? null;
    return variant.includes('screen') ? [shore, sceneCopy.color, sceneCopy.depth] : [shore];
  },
};
