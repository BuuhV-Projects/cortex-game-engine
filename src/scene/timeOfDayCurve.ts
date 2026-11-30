/**
 * Curva do sistema de horário (SPEC-0796): hora (0–24) + keyframes → valores de luz, hemisfério, neblina,
 * exposição e pós. Puro, sem `three`: o aplicador ({@link TimeOfDay}) só copia o resultado para os objetos.
 *
 * Uma luz direcional só (o host nativo desenha uma): sol de dia, lua de noite, em lados opostos do mesmo
 * círculo. A troca acontece no horizonte, onde a intensidade é apagada por {@link HORIZON_FADE_ELEVATION} —
 * a direção pula 180°, mas com a luz em ~0 o salto não aparece.
 */

/** Cor RGB em sRGB 0–1 (a mesma convenção de `0xRRGGBB` no three). */
export type TimeOfDayRgb = [number, number, number];
/** Vetor 3D unitário. */
export type TimeOfDayVec3 = [number, number, number];

/**
 * Um ponto da tabela do dia. Cores em `0xRRGGBB` (sRGB, como no resto da engine); a hora em [0, 24).
 * Os campos de pós são opcionais: sem eles valem densidade 0, cor da neblina linear e raios 0.
 */
export interface TimeOfDayKeyframe {
  /** Hora do keyframe, em [0, 24). */
  hour: number;
  /** Cor da luz direcional (sol ou lua, conforme a hora). */
  lightColor: number;
  /** Intensidade da luz antes do apagamento no horizonte. */
  lightIntensity: number;
  /** Cor do céu (topo do hemisfério). */
  skyColor: number;
  /** Cor do chão (base do hemisfério). */
  groundColor: number;
  /** Intensidade do hemisfério. */
  hemisphereIntensity: number;
  /**
   * Fator sobre o ambiente que o jogo criou (o `ambient` do `setupOutdoorLighting`; no host nativo, o
   * preenchimento somado ao hemisfério): 1 = como o jogo criou, 0 = apagado. Padrão: 1.
   */
  ambientScale?: number;
  /** Cor da neblina linear (`scene.fog`). */
  fogColor: number;
  /** Início da neblina linear (m). */
  fogNear: number;
  /** Fim da neblina linear (m). */
  fogFar: number;
  /** Exposição do tone mapping. */
  exposure: number;
  /** `scene.environmentIntensity`. */
  environmentIntensity: number;
  /** `scene.backgroundIntensity`. */
  backgroundIntensity: number;
  /** Cor da neblina de altura do `PostFX` (SPEC-0792). Padrão: `fogColor`. */
  heightFogColor?: number;
  /** Densidade da neblina de altura do `PostFX`. Padrão: 0. */
  heightFogDensity?: number;
  /** Intensidade dos raios de sol/lua do `PostFX` (SPEC-0793). Padrão: 0. */
  shaftsIntensity?: number;
}

/** Trajetória do sol e da lua no céu. */
export interface CelestialPath {
  /**
   * Inclinação do plano da trajetória (rad): com 0 o sol passa a pino ao meio-dia; com `tilt` ele culmina
   * a `90° − tilt` de elevação, puxado para +Z. Padrão {@link DEFAULT_CELESTIAL_PATH}.
   */
  tilt: number;
  /** Giro da trajetória em torno de +Y (rad). Com 0 o sol nasce em +X e se põe em −X. */
  azimuth: number;
}

/** Valores do horário num instante — o que o aplicador escreve na cena. Cores em sRGB 0–1. */
export interface TimeOfDaySample {
  /** Hora normalizada em [0, 24). */
  hour: number;
  /** Astro que a luz direcional representa agora. */
  body: 'sun' | 'moon';
  /** Direção unitária do alvo para o astro (a luz fica em `alvo + direção · distância`). */
  lightDirection: TimeOfDayVec3;
  lightColor: TimeOfDayRgb;
  /** Intensidade já com o apagamento no horizonte. */
  lightIntensity: number;
  skyColor: TimeOfDayRgb;
  groundColor: TimeOfDayRgb;
  hemisphereIntensity: number;
  /** Fator sobre o ambiente do jogo (1 = como o jogo criou). */
  ambientScale: number;
  fogColor: TimeOfDayRgb;
  fogNear: number;
  fogFar: number;
  exposure: number;
  environmentIntensity: number;
  backgroundIntensity: number;
  heightFogColor: TimeOfDayRgb;
  heightFogDensity: number;
  /** Intensidade dos raios, também apagada no horizonte (a origem pula junto com a luz). */
  shaftsIntensity: number;
}

/** Curva compilada: keyframes ordenados e cores já em sRGB 0–1. */
export interface TimeOfDayCurve {
  /** Amostra a hora (qualquer número: volta pela meia-noite). Escreve em `out` se dado. */
  sample(hour: number, out?: TimeOfDaySample): TimeOfDaySample;
}

/** Horas num dia. */
export const HOURS_PER_DAY = 24;
/** Hora em que o sol cruza o horizonte nascendo (e a lua se pondo). */
export const SUNRISE_HOUR = 6;
/**
 * Elevação (seno, componente Y da direção) abaixo da qual a luz apaga: 0 no horizonte, plena a partir daqui.
 * 0,12 ≈ 7° — a luz some no último quarto de hora antes de o astro cruzar.
 */
export const HORIZON_FADE_ELEVATION = 0.12;
/** Inclinação padrão da trajetória: ~29°, para o meio-dia ainda ter sombra. */
const DEFAULT_PATH_TILT = 0.5;
/** Trajetória padrão. */
export const DEFAULT_CELESTIAL_PATH: Readonly<CelestialPath> = { tilt: DEFAULT_PATH_TILT, azimuth: 0 };

const BYTE_MAX = 255;
const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const SMOOTH_A = 3;
const SMOOTH_B = 2;

/** Campos escalares interpolados (os opcionais com o padrão resolvido na compilação). */
const SCALARS = [
  'lightIntensity',
  'hemisphereIntensity',
  'ambientScale',
  'fogNear',
  'fogFar',
  'exposure',
  'environmentIntensity',
  'backgroundIntensity',
  'heightFogDensity',
  'shaftsIntensity',
] as const;
/** Campos de cor interpolados. */
const COLORS = ['lightColor', 'skyColor', 'groundColor', 'fogColor', 'heightFogColor'] as const;

type Scalar = (typeof SCALARS)[number];
type ColorField = (typeof COLORS)[number];
type Compiled = { hour: number } & Record<Scalar, number> & Record<ColorField, TimeOfDayRgb>;

/**
 * Keyframes padrão — madrugada, nascer, dia, pôr e noite. O dia reproduz o preset "verão" do
 * `setupOutdoorLighting` (sol `0xfff2cc` 3,2, céu `0x9fd6ee`, chão `0xb6e2a8`, exposição 0,95).
 * O jogo parte deles (`[...DEFAULT_TIME_OF_DAY_KEYFRAMES]`) e ajusta o que quiser.
 */
export const DEFAULT_TIME_OF_DAY_KEYFRAMES: readonly TimeOfDayKeyframe[] = [
  {
    hour: 3, // madrugada: lua alta, fria
    lightColor: 0x8fa8d8, lightIntensity: 0.35,
    skyColor: 0x1a2238, groundColor: 0x0d0f16, hemisphereIntensity: 0.35, ambientScale: 0.15,
    fogColor: 0x141a2a, fogNear: 30, fogFar: 260,
    exposure: 1.1, environmentIntensity: 0.15, backgroundIntensity: 0.25,
    heightFogColor: 0x1c2436, heightFogDensity: 0.02, shaftsIntensity: 0.15,
  },
  {
    hour: 6.5, // nascer: sol baixo e alaranjado
    lightColor: 0xffb27a, lightIntensity: 1.6,
    skyColor: 0x8fa6c8, groundColor: 0x6b5a4a, hemisphereIntensity: 0.45, ambientScale: 0.6,
    fogColor: 0xe0a888, fogNear: 40, fogFar: 320,
    exposure: 1, environmentIntensity: 0.6, backgroundIntensity: 0.8,
    heightFogColor: 0xf0b890, heightFogDensity: 0.03, shaftsIntensity: 0.8,
  },
  {
    hour: 12, // dia: o preset "verão"
    lightColor: 0xfff2cc, lightIntensity: 3.2,
    skyColor: 0x9fd6ee, groundColor: 0xb6e2a8, hemisphereIntensity: 0.55, ambientScale: 1,
    fogColor: 0xbfd8ea, fogNear: 60, fogFar: 500,
    exposure: 0.95, environmentIntensity: 1, backgroundIntensity: 1,
    heightFogColor: 0xc8dcec, heightFogDensity: 0.008, shaftsIntensity: 0.35,
  },
  {
    hour: 18.5, // pôr: sol rasante, avermelhado
    lightColor: 0xff9a5c, lightIntensity: 1.8,
    skyColor: 0x9a7fa8, groundColor: 0x5a4038, hemisphereIntensity: 0.45, ambientScale: 0.55,
    fogColor: 0xd08868, fogNear: 40, fogFar: 300,
    exposure: 1, environmentIntensity: 0.5, backgroundIntensity: 0.7,
    heightFogColor: 0xe09070, heightFogDensity: 0.035, shaftsIntensity: 1,
  },
  {
    hour: 22, // noite: lua subindo
    lightColor: 0xa8bce8, lightIntensity: 0.45,
    skyColor: 0x1c2640, groundColor: 0x0f1118, hemisphereIntensity: 0.4, ambientScale: 0.2,
    fogColor: 0x182034, fogNear: 30, fogFar: 240,
    exposure: 1.15, environmentIntensity: 0.2, backgroundIntensity: 0.3,
    heightFogColor: 0x1e2840, heightFogDensity: 0.025, shaftsIntensity: 0.2,
  },
];

/** Hora qualquer → [0, 24). */
export function wrapHour(hour: number): number {
  return ((hour % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY;
}

/** `0xRRGGBB` → sRGB 0–1. */
function hexToRgb(hex: number): TimeOfDayRgb {
  return [((hex >> RED_SHIFT) & BYTE_MAX) / BYTE_MAX, ((hex >> GREEN_SHIFT) & BYTE_MAX) / BYTE_MAX, (hex & BYTE_MAX) / BYTE_MAX];
}

function compile(k: TimeOfDayKeyframe): Compiled {
  return {
    hour: wrapHour(k.hour),
    lightIntensity: k.lightIntensity,
    hemisphereIntensity: k.hemisphereIntensity,
    ambientScale: k.ambientScale ?? 1,
    fogNear: k.fogNear,
    fogFar: k.fogFar,
    exposure: k.exposure,
    environmentIntensity: k.environmentIntensity,
    backgroundIntensity: k.backgroundIntensity,
    heightFogDensity: k.heightFogDensity ?? 0,
    shaftsIntensity: k.shaftsIntensity ?? 0,
    lightColor: hexToRgb(k.lightColor),
    skyColor: hexToRgb(k.skyColor),
    groundColor: hexToRgb(k.groundColor),
    fogColor: hexToRgb(k.fogColor),
    heightFogColor: hexToRgb(k.heightFogColor ?? k.fogColor),
  };
}

/** Hermite 0→1 com derivada zero nas pontas (sem quina ao passar por um keyframe). */
function smoothstep(t: number): number {
  return t * t * (SMOOTH_A - SMOOTH_B * t);
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** Amostra vazia, para reusar como `out` (sem alocar por quadro). */
export function createTimeOfDaySample(): TimeOfDaySample {
  return {
    hour: 0, body: 'sun', lightDirection: [0, 1, 0], lightColor: [0, 0, 0], lightIntensity: 0,
    skyColor: [0, 0, 0], groundColor: [0, 0, 0], hemisphereIntensity: 0, ambientScale: 1,
    fogColor: [0, 0, 0], fogNear: 0, fogFar: 0,
    exposure: 1, environmentIntensity: 1, backgroundIntensity: 1,
    heightFogColor: [0, 0, 0], heightFogDensity: 0, shaftsIntensity: 0,
  };
}

/**
 * Direção do astro aceso na hora `hour` (já normalizada). O sol percorre um círculo com fase 0 às
 * {@link SUNRISE_HOUR}; a lua é o ponto oposto. Escreve a direção em `out` (a elevação é `out[1]`) e devolve o astro.
 */
export function celestialDirection(hour: number, path: CelestialPath, out: TimeOfDayVec3): 'sun' | 'moon' {
  const phase = ((hour - SUNRISE_HOUR) / HOURS_PER_DAY) * 2 * Math.PI;
  const up = Math.sin(phase);
  const body = up >= 0 ? 'sun' : 'moon';
  const sign = body === 'sun' ? 1 : -1;
  const x = sign * Math.cos(phase);
  const y = sign * up * Math.cos(path.tilt);
  const z = sign * up * Math.sin(path.tilt);
  const ca = Math.cos(path.azimuth);
  const sa = Math.sin(path.azimuth);
  out[0] = x * ca + z * sa;
  out[1] = y;
  out[2] = -x * sa + z * ca;
  return body;
}

/** Fator de apagamento no horizonte pela elevação (0 no horizonte, 1 acima de {@link HORIZON_FADE_ELEVATION}). */
export function horizonFade(elevation: number): number {
  return smoothstep(clamp01(elevation / HORIZON_FADE_ELEVATION));
}

/**
 * Compila os keyframes numa curva. Interpola suavemente entre o keyframe anterior e o seguinte, dando a volta
 * da meia-noite (o último keyframe do dia liga no primeiro).
 *
 * @param keyframes - Ao menos um; a ordem não importa. Padrão {@link DEFAULT_TIME_OF_DAY_KEYFRAMES}.
 * @param path - Trajetória do sol/lua. Padrão {@link DEFAULT_CELESTIAL_PATH}.
 *
 * @example
 * const curve = createTimeOfDayCurve()
 * const noon = curve.sample(12) // noon.body === 'sun', noon.exposure === 0.95
 */
export function createTimeOfDayCurve(
  keyframes: readonly TimeOfDayKeyframe[] = DEFAULT_TIME_OF_DAY_KEYFRAMES,
  path: Readonly<CelestialPath> = DEFAULT_CELESTIAL_PATH,
): TimeOfDayCurve {
  if (keyframes.length === 0) throw new Error('timeOfDay: a curva precisa de ao menos um keyframe');
  const table = keyframes.map(compile).sort((a, b) => a.hour - b.hour);
  const last = table.length - 1;

  return {
    sample(hourArg: number, out: TimeOfDaySample = createTimeOfDaySample()): TimeOfDaySample {
      const hour = wrapHour(hourArg);
      // anterior = último keyframe com hora ≤ `hour`; antes do primeiro do dia, o último da véspera
      let i = last;
      for (let k = 0; k <= last; k++) if (table[k]!.hour <= hour) i = k;
      const a = table[i]!;
      const b = table[(i + 1) % table.length]!;
      const span = wrapHour(b.hour - a.hour) || HOURS_PER_DAY;
      const t = smoothstep(clamp01(wrapHour(hour - a.hour) / span));

      for (const key of SCALARS) out[key] = a[key] + (b[key] - a[key]) * t;
      for (const key of COLORS) {
        const from = a[key];
        const to = b[key];
        const dst = out[key];
        for (let c = 0; c < dst.length; c++) dst[c] = from[c]! + (to[c]! - from[c]!) * t;
      }

      out.hour = hour;
      out.body = celestialDirection(hour, path, out.lightDirection);
      const fade = horizonFade(out.lightDirection[1]);
      out.lightIntensity *= fade;
      out.shaftsIntensity *= fade;
      return out;
    },
  };
}
