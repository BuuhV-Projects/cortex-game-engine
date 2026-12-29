/**
 * Toques na água (ADR-0837, SPEC-0838): anéis de onda e espuma onde algo bate na superfície. Fonte única, como o resto
 * da água: o navegador chama por `wgslFn` e o modelo nativo concatena.
 */
import { SHADER_TIME_ROLLOVER_S } from '../ShaderClock.js';

/** Toques vivos por material. */
export const WATER_TOUCH_CAPACITY = 8;

const slots = (prefix: string): string[] => Array.from({ length: WATER_TOUCH_CAPACITY }, (_, i) => `${prefix}${i}`);
/** Linhas `vec4` dos toques: `A` = (x, z, instante, size); `B` = (ripple, foam, seconds, 0). */
export const WATER_TOUCH_ROWS_A = slots('touchA') as `touchA${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`[];
export const WATER_TOUCH_ROWS_B = slots('touchB') as `touchB${0 | 1 | 2 | 3 | 4 | 5 | 6 | 7}`[];

/**
 * Soma dos toques no ponto `p` (XZ do mundo): inclinação (`xy`) e espuma (`z`). `drift` = correnteza (m/s), que leva o
 * centro. As linhas chegam em quatro matrizes: `a0`/`a1` e `b0`/`b1`, quatro toques em cada.
 */
export const WATER_TOUCH_WGSL = /* wgsl */ `fn waterTouch(p: vec2<f32>, t: f32, drift: vec2<f32>, a0: mat4x4<f32>, a1: mat4x4<f32>, b0: mat4x4<f32>, b1: mat4x4<f32>) -> vec3<f32> {
  var a = array<vec4<f32>, ${WATER_TOUCH_CAPACITY}>(a0[0], a0[1], a0[2], a0[3], a1[0], a1[1], a1[2], a1[3]);
  var b = array<vec4<f32>, ${WATER_TOUCH_CAPACITY}>(b0[0], b0[1], b0[2], b0[3], b1[0], b1[1], b1[2], b1[3]);
  var slope = vec2<f32>(0.0, 0.0);
  var foam = 0.0;
  for (var i = 0; i < ${WATER_TOUCH_CAPACITY}; i = i + 1) {
    let life = b[i].z;
    var age = t - a[i].z;
    if (age < 0.0) { age = age + ${SHADER_TIME_ROLLOVER_S.toFixed(1)}; }
    if (life <= 0.0 || age >= life) { continue; }
    let u = age / life;
    let left = 1.0 - u;
    let size = max(a[i].w, 0.01);
    let q = p - a[i].xy - drift * age;
    let r = length(q);
    // os aneis passam da mancha, mas pouco: longe, nada a somar
    let front = size * 0.35 + age * 0.55;
    if (r > front + size * 1.5) { continue; }
    let len = size * 0.45;
    let x = (r - front) / len;
    let packet = exp(-x * x * 0.55) * cos(x * 6.2831853) * size / (size + r) * left * left;
    slope = slope + q / max(r, 0.001) * packet * b[i].x;
    // mancha de beira irregular, que se abre depressa e se rasga ate sumir
    let wide = size * (0.35 + 0.65 * sqrt(u));
    let ragged = (waterNoised(q * 5.0 / size + vec2<f32>(f32(i) * 7.3, a[i].z)).x - 0.5) * 0.7;
    let spot = 1.0 - smoothstep(0.45, 1.05, r / wide + ragged);
    let lace = waterNoised(q * 34.0 + a[i].zz * 3.1).x * 0.6 + waterNoised(q * 71.0 + a[i].zz * 5.7).x * 0.4;
    let much = b[i].y * spot * min(1.0, age * 14.0) * left;
    foam = max(foam, smoothstep(0.80 - much * 0.36, 1.02 - much * 0.30, lace) * smoothstep(0.0, 0.12, much));
  }
  return vec3<f32>(slope, foam);
}`;
