/**
 * Material da água realista (`RealisticWater`, ADR-0807, SPEC-0808): oceano e rio, iguais no Studio e no export. O TSL só liga as
 * entradas (posição, câmera, relógio do jogo, atributo do traçado, máscara de margem); a matemática toda é o WGSL de
 * `waterSurfaceWgsl.ts`, chamado por `wgslFn`, o mesmo que o modelo nativo `cortexWaterSurface` usa.
 */
import { Color, DataTexture, FrontSide, Vector3, Vector4, type ColorRepresentation, type Texture } from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import {
  attribute, cameraPosition, max, modelWorldMatrix, modelWorldMatrixInverse, positionGeometry, texture, uniform, vec2, vec3,
  vec4, vertexStage, wgslFn,
} from 'three/tsl';
import { registerNativeMaterial } from '../render/native/GameMaterials.js';
import { NATIVE_MATERIAL_KEY } from '../render/native/RendererClassifier.js';
import { shaderTime } from '../render/native/ShaderClock.js';
import {
  WATER_FLOW_ATTRIBUTE, WATER_SURFACE_MATERIAL, setWaterSurfaceSource, waterSurfaceModel,
} from '../render/native/models/waterSurface.js';
import {
  WATER_DETAIL_PAIR_WGSL, WATER_DETAIL_WGSL, WATER_GERSTNER_NORMAL_WGSL, WATER_GERSTNER_WGSL, WATER_HASH_WGSL,
  WATER_NOISED_WGSL, WATER_SHADE_WGSL, type WaterRow,
} from '../render/native/models/waterSurfaceWgsl.js';

// Registro na primeira água, não na carga do módulo: o `Materials` importa este arquivo e o `RendererClassifier`
// importa o `Materials`, então registrar aqui na carga acessaria o `GameMaterials` antes de ele inicializar.
let registered = false;
function registerWaterModel(): void {
  if (registered) return;
  registerNativeMaterial(WATER_SURFACE_MATERIAL, waterSurfaceModel);
  registered = true;
}

/** Nó TSL de tipo variado (as chamadas `wgslFn` não carregam o tipo de retorno; os tipos do three não fecham). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Opções da superfície (todas opcionais; SPEC-0808). */
export interface WaterSurfaceOptions {
  /** Cor da água rasa (vista sobre o fundo claro). */
  color?: ColorRepresentation;
  /** Cor da água funda. */
  deepColor?: ColorRepresentation;
  /** Profundidade da coluna d'água no meio do rio ou no mar aberto (m). */
  depth?: number;
  /** Transparência: maior = enxerga mais fundo (divide a absorção). */
  clarity?: number;
  /** Cor da espuma. */
  foamColor?: ColorRepresentation;
  /** Quantidade de espuma, de 0 a 1. */
  foam?: number;
  /** Amplitude da maior onda (m). 0 = sem ondas (o padrão, bom para rio). */
  waveHeight?: number;
  /** Comprimento da maior onda (m). */
  waveLength?: number;
  /** Ondas somadas, de 0 a {@link WATER_MAX_WAVES}. */
  waveCount?: number;
  /** Agudez das cristas, de 0 a 1. */
  choppy?: number;
  /** Multiplicador da velocidade das ondas. */
  waveSpeed?: number;
  /** Direção do vento no plano XZ (as ondas e o detalhe do mar andam por ela). */
  windDirection?: [number, number];
  /** Velocidade da correnteza (m/s): o detalhe anda no sentido do traçado (rio) ou do vento (mar). */
  flowSpeed?: number;
  /** Escala do detalhe (ondulação fina): maior = ondulação menor. */
  detailScale?: number;
  /** Força do detalhe na normal. */
  detailStrength?: number;
  /** Rugosidade do brilho do sol (tamanho do reflexo). */
  roughness?: number;
  /** Flocos de espuma levados pela correnteza (só com `flow`), de 0 a 1. */
  flowFoam?: number;
  /** `true` = lê o atributo `waterFlow` da geometria (rio com traçado, ver `applyWaterFlow`). */
  flow?: boolean;
}

/** Máximo de ondas da soma Gerstner. */
export const WATER_MAX_WAVES = 32;

/** Padrões (SPEC-0808). As cores estão em sRGB, como o resto da cena. */
export const WATER_SURFACE_DEFAULTS = {
  color: 0x66c6c4,
  deepColor: 0x053248,
  depth: 6,
  clarity: 1,
  foamColor: 0xf4f8fa,
  foam: 1,
  waveHeight: 0,
  waveLength: 60,
  waveCount: 16,
  choppy: 0.5,
  waveSpeed: 1,
  windDirection: [1, 0.55] as [number, number],
  flowSpeed: 0.6,
  detailScale: 0.3,
  detailStrength: 0.14,
  roughness: 0.08,
} as const;

/** Com `flow` (rio), o que muda no padrão: ondulação mais forte e flocos na correnteza mostram o sentido da água. */
export const WATER_FLOW_DEFAULTS = { detailStrength: 0.32, flowFoam: 0.3 } as const;

/** Forma do espectro (referência): abertura angular (rad) e progressões por onda. */
const DIRECTION_SPREAD = 0.95;
const FREQUENCY_MULTIPLIER = 1.19;
const AMPLITUDE_MULTIPLIER = 0.82;
/** Translucidez das cristas iluminadas por trás. */
const SSS_STRENGTH = 0.35;
const FULL_TURN = Math.PI * 2;

/** Sol e céu padrão (fim de manhã). */
const DEFAULT_SUN_DIRECTION = new Vector3(0.4, 0.6, 0.3).normalize();
const DEFAULT_SUN_COLOR = 0xfff4e0;
const DEFAULT_SKY_COLOR = 0x5590d4;
const DEFAULT_HORIZON_COLOR = 0xccdff3;

const colorRow = (c: ColorRepresentation, w = 0): Vector4 => {
  const color = new Color(c);
  return new Vector4(color.r, color.g, color.b, w);
};

/** Sol e céu de todas as águas (uniforms globais; {@link setWaterLighting}). */
const lighting = {
  sun: uniform(new Vector4(DEFAULT_SUN_DIRECTION.x, DEFAULT_SUN_DIRECTION.y, DEFAULT_SUN_DIRECTION.z, 0)),
  sunColor: uniform(colorRow(DEFAULT_SUN_COLOR)),
  sky: uniform(colorRow(DEFAULT_SKY_COLOR)),
  horizon: uniform(colorRow(DEFAULT_HORIZON_COLOR)),
};

/** Luz que a água reflete (vale para todas as águas da cena). */
export interface WaterLighting {
  /** Direção PARA o sol (não precisa estar normalizada). */
  sunDirection?: [number, number, number];
  /** Cor do sol. */
  sunColor?: ColorRepresentation;
  /** Multiplica a cor do sol (brilho). */
  sunIntensity?: number;
  /** Cor do céu no zênite. */
  skyColor?: ColorRepresentation;
  /** Cor do céu no horizonte. */
  horizonColor?: ColorRepresentation;
}

/**
 * Muda o sol e o céu que toda água reflete. Chame ao mudar a hora do dia; os campos ausentes ficam como estão.
 *
 * @example
 * setWaterLighting({ sunDirection: [sun.position.x, sun.position.y, sun.position.z], sunColor: 0xffc890 });
 */
export function setWaterLighting(options: WaterLighting): void {
  if (options.sunDirection) {
    const d = new Vector3(...options.sunDirection).normalize();
    lighting.sun.value.set(d.x, d.y, d.z, 0);
  }
  if (options.sunColor !== undefined || options.sunIntensity !== undefined) {
    const color = new Color(options.sunColor ?? DEFAULT_SUN_COLOR).multiplyScalar(options.sunIntensity ?? 1);
    lighting.sunColor.value.set(color.r, color.g, color.b, 0);
  }
  if (options.skyColor !== undefined) lighting.sky.value.copy(colorRow(options.skyColor));
  if (options.horizonColor !== undefined) lighting.horizon.value.copy(colorRow(options.horizonColor));
}

const fn = (code: string, includes: Node[] = []): ((args: Record<string, Node>) => Node) => wgslFn(code, includes) as Node;
const hashFn = fn(WATER_HASH_WGSL);
const noisedFn = fn(WATER_NOISED_WGSL, [hashFn]);
const gerstnerFn = fn(WATER_GERSTNER_WGSL, [hashFn]);
const gerstnerNormalFn = fn(WATER_GERSTNER_NORMAL_WGSL, [hashFn]);
const detailFn = fn(WATER_DETAIL_WGSL, [noisedFn]);
const detailPairFn = fn(WATER_DETAIL_PAIR_WGSL, [detailFn]);
const shadeFn = fn(WATER_SHADE_WGSL, [detailPairFn]);

/** Máscara vazia: sem margem. */
let emptyShore: DataTexture | null = null;
function emptyShoreTexture(): DataTexture {
  if (!emptyShore) {
    emptyShore = new DataTexture(new Uint8Array(4), 1, 1);
    emptyShore.needsUpdate = true;
  }
  return emptyShore;
}

/** Uniform de uma linha (`.value` é o `Vector4`). */
type RowUniform = Node & { value: Vector4 };

/** Um material da água montado. */
export interface WaterSurface {
  material: MeshBasicNodeMaterial;
  /** As linhas de parâmetro (SPEC-0808, tabela): mudar `.value` muda a água ao vivo, no navegador e no export. */
  rows: Record<WaterRow, RowUniform>;
  /** Liga a máscara de margem (`createShorelineMask`): espuma e água rasa no contorno. */
  setShoreline(mask: { texture: Texture; bounds: Vector4 }): void;
}

/** Linhas do material a partir das opções. */
function materialRows(o: WaterSurfaceOptions): Record<Exclude<WaterRow, 'sun' | 'sunColor' | 'sky' | 'horizon'>, Vector4> {
  const d = WATER_SURFACE_DEFAULTS;
  const [wx, wz] = o.windDirection ?? d.windDirection;
  const windLength = Math.hypot(wx, wz) || 1;
  const height = o.waveHeight ?? d.waveHeight;
  const count = height > 0 ? Math.max(0, Math.min(WATER_MAX_WAVES, Math.round(o.waveCount ?? d.waveCount))) : 0;
  return {
    body: colorRow(o.color ?? d.color, o.depth ?? d.depth),
    deep: colorRow(o.deepColor ?? d.deepColor, o.clarity ?? d.clarity),
    foam: colorRow(o.foamColor ?? d.foamColor, o.foam ?? d.foam),
    wind: new Vector4(wx / windLength, wz / windLength, o.flowSpeed ?? d.flowSpeed, o.detailScale ?? d.detailScale),
    look: new Vector4(
      o.detailStrength ?? (o.flow ? WATER_FLOW_DEFAULTS.detailStrength : d.detailStrength), o.roughness ?? d.roughness, SSS_STRENGTH,
      o.flow ? o.flowFoam ?? WATER_FLOW_DEFAULTS.flowFoam : 0,
    ),
    waves: new Vector4(count, FULL_TURN / (o.waveLength ?? d.waveLength), height, o.choppy ?? d.choppy),
    shape: new Vector4(DIRECTION_SPREAD, FREQUENCY_MULTIPLIER, AMPLITUDE_MULTIPLIER, o.waveSpeed ?? d.waveSpeed),
    shoreBounds: new Vector4(0, 0, 1, 1),
  };
}

/**
 * Monta a água: `MeshBasicNodeMaterial` transparente com as ondas no vértice e o sombreamento no fragmento.
 *
 * @example
 * const { material } = createWaterSurfaceMaterial({ depth: 1.2, flow: true, flowSpeed: 0.8 });
 */
export function createWaterSurfaceMaterial(options: WaterSurfaceOptions = {}): WaterSurface {
  registerWaterModel();
  const own = materialRows(options);
  const rows = {
    ...Object.fromEntries(Object.entries(own).map(([k, v]) => [k, uniform(v)])),
    ...lighting,
  } as Record<WaterRow, RowUniform>;
  const shore = texture(emptyShoreTexture());

  const material = new MeshBasicNodeMaterial({ transparent: true, side: FrontSide });
  material.name = 'WaterSurface';
  const wavesIn = { t: shaderTime, wind: rows.wind, waves: rows.waves, shape: rows.shape };
  const rest: Node = modelWorldMatrix.mul(vec4(positionGeometry, 1)).xyz;
  const disp = gerstnerFn({ p: rest.xz, ...wavesIn });
  const world: Node = rest.add(disp);
  material.positionNode = modelWorldMatrixInverse.mul(vec4(world, 1)).xyz;
  const normalFold: Node = vertexStage(gerstnerNormalFn({ p: rest.xz, ...wavesIn }));
  const worldPos: Node = vertexStage(world);
  const height: Node = vertexStage(disp.y);

  const mask: Node = shore.sample(worldPos.xz.sub(rows.shoreBounds.xy).div(rows.shoreBounds.zw)).x;
  // a direção do traçado é do espaço local da malha; o sombreamento é no mundo (nó do rio com rotação)
  const localFlow: Node = attribute(WATER_FLOW_ATTRIBUTE, 'vec3');
  const flow: Node = options.flow
    ? vertexStage(vec3(modelWorldMatrix.mul(vec4(localFlow.x, 0, localFlow.y, 0)).xz, localFlow.z))
    : vec3(0, 0, 0);
  const shoreAmount = options.flow ? max(mask, flow.z.mul(flow.z)) : mask;
  const shaded = shadeFn({
    pos: worldPos, cam: cameraPosition, baseNormal: normalFold.xyz.normalize(), wave: vec2(normalFold.w, height), flow,
    shore: shoreAmount, t: shaderTime, body: rows.body, deep: rows.deep, foamRow: rows.foam, wind: rows.wind,
    look: rows.look, sun: rows.sun, sunColor: rows.sunColor, sky: rows.sky, horizon: rows.horizon,
  });
  material.colorNode = vec4(shaded.xyz, 1);
  material.opacityNode = shaded.w;
  material.userData[NATIVE_MATERIAL_KEY] = WATER_SURFACE_MATERIAL;
  setWaterSurfaceSource(material, { rows, shore });

  return {
    material,
    rows,
    setShoreline(next) {
      shore.value = next.texture;
      rows.shoreBounds.value.copy(next.bounds);
    },
  };
}
