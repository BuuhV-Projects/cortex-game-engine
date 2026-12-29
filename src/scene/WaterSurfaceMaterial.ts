/**
 * Material da água realista (`RealisticWater`, ADR-0807, SPEC-0808): oceano e rio, iguais no Studio e no export. O TSL só liga as
 * entradas (posição, câmera, relógio do jogo, atributo do traçado, máscara de margem); a matemática toda é o WGSL de
 * `waterSurfaceWgsl.ts`, chamado por `wgslFn`, o mesmo que o modelo nativo `cortexWaterSurface` usa.
 */
import { Color, DataTexture, FrontSide, Object3D, Vector3, Vector4, type ColorRepresentation, type Material, type Mesh, type Texture } from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import {
  attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, max, modelWorldMatrix, modelWorldMatrixInverse,
  mat4, modelNormalMatrix, normalGeometry, select,
  positionGeometry, screenCoordinate, texture, uniform, vec2, vec3, vec4, vertexStage, wgslFn, Fn,
} from 'three/tsl';
import { sceneCopy, sceneCopyTexture } from '../render/SceneCopy.js';
import { registerNativeMaterial } from '../render/native/GameMaterials.js';
import { NATIVE_MATERIAL_KEY } from '../render/native/RendererClassifier.js';
import { shaderTime } from '../render/native/ShaderClock.js';
import {
  WATER_FLOW_ATTRIBUTE, WATER_SURFACE_MATERIAL, setWaterSurfaceSource, waterSurfaceModel,
} from '../render/native/models/waterSurface.js';
import {
  WATER_DETAIL_PAIR_WGSL, WATER_DETAIL_WGSL, WATER_GERSTNER_NORMAL_WGSL, WATER_GERSTNER_WGSL, WATER_HASH_WGSL,
  WATER_FALL_FOAM_WGSL, WATER_NOISED_WGSL, WATER_SHADE_WGSL, type WaterRow,
} from '../render/native/models/waterSurfaceWgsl.js';
import {
  WATER_VIEW_Z_WGSL, waterSceneBehindWgsl, waterSceneReflectWgsl, waterSceneRefractWgsl, waterShadeScreenWgsl,
  type WaterDepthType,
} from '../render/native/models/waterScreenWgsl.js';
import { WATER_TOUCH_ROWS_A, WATER_TOUCH_ROWS_B, WATER_TOUCH_WGSL } from '../render/native/models/waterTouchWgsl.js';
import { WaterTouches, type WaterTouch } from './waterTouches.js';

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
  /**
   * Reflexo da cena sobre o gradiente do céu, de 0 a 1 (SPEC-0812). 0 = desligado (o padrão). Exige PostFX: sem o alvo
   * da cena, a água desenha como sem a opção. Com `reflection` ou `refraction` > 0 ao criar, o material nasce com a
   * variante de tela; mudar `rows.screen.value` depois ajusta a força, mas não liga a variante num material criado sem
   * ela.
   */
  reflection?: number;
  /**
   * Refração do fundo (distorção pela normal; a espessura passa a ser a real). 0 = desligado (o padrão). Exige PostFX.
   */
  refraction?: number;
  /**
   * Transição da margem (SPEC-0812 §Margem): espessura (m) em que reflexo, brilho e opacidade nascem aos poucos, e a
   * borda vira chão molhado em vez de uma linha. 0 = desligado (o padrão). Não precisa de PostFX.
   */
  shoreFade?: number;
  /**
   * Espuma pela inclinação da malha (SPEC-0818), de 0 a 1. 0 = desligado (o padrão). A água que cai (cachoeira,
   * corredeira) espuma sozinha, crescendo de ~20° a ~50° de inclinação, sem cortar a lâmina em outro nó. Não depende de
   * `foam`. Lê a normal da geometria.
   */
  slopeFoam?: number;
  /**
   * A superfície reage a toques (SPEC-0838): anéis de onda e espuma onde o jogo chamar {@link touchWater}. `false` =
   * desligado (o padrão), e nada entra no shader.
   */
  touches?: boolean;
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
/** Espuma pela inclinação (SPEC-0818): começa a ~20° e fica inteira a ~50°, em `1 − cos` do ângulo com o eixo Y. */
const DEG = Math.PI / 180;
export const SLOPE_FOAM_FROM = 1 - Math.cos(20 * DEG);
export const SLOPE_FOAM_TO = 1 - Math.cos(50 * DEG);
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
const fallFoamFn = fn(WATER_FALL_FOAM_WGSL, [noisedFn]);
const touchFn = fn(WATER_TOUCH_WGSL, [noisedFn]);
const shadeFn = fn(WATER_SHADE_WGSL, [detailPairFn, fallFoamFn]);

/** `waterShadeScreen` por tipo de profundidade (SPEC-0812), montado na primeira água de tela. */
const screenShadeFns = new Map<WaterDepthType, (args: Record<string, Node>) => Node>();
function screenShadeFn(depth: WaterDepthType): (args: Record<string, Node>) => Node {
  let shade = screenShadeFns.get(depth);
  if (!shade) {
    const viewZ = fn(WATER_VIEW_Z_WGSL);
    const reflect = fn(waterSceneReflectWgsl(depth), [viewZ]);
    const behind = fn(waterSceneBehindWgsl(depth), [viewZ]);
    const refract = fn(waterSceneRefractWgsl(depth), [viewZ]);
    shade = fn(waterShadeScreenWgsl(depth), [detailPairFn, fallFoamFn, reflect, behind, refract]);
    screenShadeFns.set(depth, shade);
  }
  return shade;
}

/**
 * Tipo da profundidade copiada para ESTE build, pela regra que o three usa ao declará-la: a `DepthTexture` solta herda
 * as amostras do alvo corrente (MSAA do `pass()` no navegador; 1 na RT HDR do host), e em modo de compatibilidade (o
 * host nativo) vira textura `f32` comum.
 */
function depthTypeFor(builder: Node): WaterDepthType {
  const backend = builder.renderer?.backend;
  const multi = (backend?.utils?.getTextureSampleData?.(sceneCopy.depth)?.primarySamples ?? 1) > 1;
  if (backend?.compatibilityMode) return multi ? 'texture_multisampled_2d<f32>' : 'texture_2d<f32>';
  return multi ? 'texture_depth_multisampled_2d' : 'texture_depth_2d';
}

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
  /** Algo bateu na superfície (só com a opção `touches`, SPEC-0838). */
  touch(touch: WaterTouch): void;
}

const touchable = new WeakMap<Material, WaterTouches>();

/**
 * Algo bateu na água: anéis de onda e espuma no ponto (SPEC-0838). `target` é a malha da água, um pai dela ou o material.
 * Devolve `false` se ali não há água com a opção `touches`.
 *
 * @example
 * touchWater(river, { x: rabbit.x, z: 0, size: 0.35, ripple: 0.6, foam: 1 });
 */
export function touchWater(target: Object3D | Material, touch: WaterTouch): boolean {
  let touches: WaterTouches | undefined;
  if (target instanceof Object3D) {
    target.traverse((o) => {
      const { material } = o as Mesh;
      if (material && !Array.isArray(material)) touches ??= touchable.get(material);
    });
  } else touches = touchable.get(target);
  touches?.add(touch);
  return touches !== undefined;
}

/** Linhas do material a partir das opções. */
function materialRows(o: WaterSurfaceOptions): Record<Exclude<WaterRow, 'sun' | 'sunColor' | 'sky' | 'horizon' | `touch${string}`>, Vector4> {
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
    screen: new Vector4(o.reflection ?? 0, o.refraction ?? 0, 0, o.shoreFade ?? 0),
    // as bordas ficam sempre: smoothstep com bordas iguais é indefinido no WGSL (NaN × 0 ainda é NaN)
    slope: new Vector4(o.slopeFoam ?? 0, SLOPE_FOAM_FROM, SLOPE_FOAM_TO, 0),
  };
}

/** Os toques no ponto da tela; a correnteza leva o centro deles. */
function touchNode(rows: Record<WaterRow, RowUniform>, pos: Node, flow: Node): Node {
  const m = (names: readonly WaterRow[]): Node => (mat4 as Node)(...names.map((n) => rows[n]));
  const long: Node = flow.xy.length();
  const drift = (select as Node)(long.greaterThan(0.001), flow.xy.div((max as Node)(long, 0.0001)).mul(rows.wind.z), vec2(0, 0));
  return touchFn({
    p: pos.xz, t: shaderTime, drift, a0: m(WATER_TOUCH_ROWS_A.slice(0, 4)), a1: m(WATER_TOUCH_ROWS_A.slice(4)),
    b0: m(WATER_TOUCH_ROWS_B.slice(0, 4)), b1: m(WATER_TOUCH_ROWS_B.slice(4)),
  });
}

/**
 * Monta a água: `MeshBasicNodeMaterial` transparente com as ondas no vértice e o sombreamento no fragmento.
 *
 * @example
 * const { material } = createWaterSurfaceMaterial({ depth: 1.2, flow: true, flowSpeed: 0.8 });
 */
export function createWaterSurfaceMaterial(options: WaterSurfaceOptions = {}): WaterSurface {
  registerWaterModel();
  const touches = new WaterTouches();
  const own = {
    ...materialRows(options),
    ...Object.fromEntries<Vector4>([
      ...WATER_TOUCH_ROWS_A.map((k, i): [string, Vector4] => [k, touches.a[i]]),
      ...WATER_TOUCH_ROWS_B.map((k, i): [string, Vector4] => [k, touches.b[i]]),
    ]),
  };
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
  // normal da malha no mundo (espuma pela inclinação, SPEC-0818); sem a opção, deitada
  const geoN: Node = (options.slopeFoam ?? 0) > 0
    ? vertexStage(modelNormalMatrix.mul(normalGeometry)).normalize()
    : vec3(0, 1, 0);
  const shadeIn = {
    pos: worldPos, cam: cameraPosition, baseNormal: normalFold.xyz.normalize(), wave: vec2(normalFold.w, height), flow,
    shore: shoreAmount, t: shaderTime, body: rows.body, deep: rows.deep, foamRow: rows.foam, wind: rows.wind,
    look: rows.look, sun: rows.sun, sunColor: rows.sunColor, sky: rows.sky, horizon: rows.horizon, slope: rows.slope, geoN,
    shoreFade: rows.screen.w, touch: options.touches ? touchNode(rows, worldPos, flow) : vec3(0, 0, 0),
  };
  // variante de tela só com a opção (SPEC-0812): sem ela, o `waterShade` de sempre, sem cópia da cena
  const screen = (options.reflection ?? 0) > 0 || (options.refraction ?? 0) > 0;
  if (screen) sceneCopy.request();
  const screenIn = screen ? {
    ...shadeIn, frag: screenCoordinate, viewM: cameraViewMatrix, proj: cameraProjectionMatrix,
    sceneColor: sceneCopyTexture(sceneCopy.color), sceneDepth: sceneCopyTexture(sceneCopy.depth),
    screen: vec4(rows.screen.x, rows.screen.y, sceneCopy.depthValid as Node, 0),
  } : null;
  const shaded: Node = screenIn ? (Fn as Node)((builder: Node) => screenShadeFn(depthTypeFor(builder))(screenIn))() : shadeFn(shadeIn);
  material.colorNode = vec4(shaded.xyz, 1);
  material.opacityNode = shaded.w;
  material.userData[NATIVE_MATERIAL_KEY] = WATER_SURFACE_MATERIAL;
  setWaterSurfaceSource(material, { rows, shore, screen, touches: options.touches === true });
  if (options.touches) touchable.set(material, touches);

  return {
    material,
    rows,
    touch: (touch) => touches.add(touch),
    setShoreline(next) {
      shore.value = next.texture;
      rows.shoreBounds.value.copy(next.bounds);
    },
  };
}
