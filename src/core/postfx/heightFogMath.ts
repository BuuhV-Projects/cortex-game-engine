/**
 * Fórmula da neblina de altura com dispersão (SPEC-0792), em JS puro. É a
 * referência dos dois alvos: o nó TSL do navegador (`heightFogNode.ts`) e o WGSL
 * do composite do host (`post_shaders.cpp`, espelhado em `post_math.cpp` e
 * testado com os mesmos casos no cortex_host_tests).
 *
 * Densidade na altura `y`: `density · e^{−falloff·(y − baseHeight)}`. Integrada
 * no raio câmera → ponto (comprimento `d`, variação de altura `Δy`):
 *
 *   ∫ = density · e^{−falloff·(camY − base)} · d · (1 − e^{−k}) / k,  k = falloff·Δy
 *
 * (com `k → 0` o último fator vale 1: raio horizontal = exponencial simples).
 * Opacidade `min(1 − e^{−∫}, maxOpacity)`.
 */

/** Teto do expoente: acima disso o `exp` do f32 do WGSL estoura. */
export const FOG_MAX_EXPONENT = 80;
/** Abaixo disso o fator `(1 − e^{−k})/k` é tratado como o limite (1). */
export const FOG_EPSILON = 1e-4;
/** Expoente do lóbulo Henyey-Greenstein: `(1 + g² − 2g·cos)^{3/2}`. */
const HG_EXPONENT = 1.5;

const clampExp = (v: number) => Math.min(FOG_MAX_EXPONENT, Math.max(-FOG_MAX_EXPONENT, v));

/** Parâmetros da neblina de altura (os do `HeightFogConfig` resolvido). */
export interface HeightFogParams {
  density: number;
  baseHeight: number;
  falloff: number;
  maxOpacity: number;
}

/** Integral da densidade no raio de `camY` até `pointY`, de comprimento `distance`. */
export function heightFogIntegral(camY: number, pointY: number, distance: number, p: HeightFogParams): number {
  const k = clampExp(p.falloff * (pointY - camY));
  const start = p.density * Math.exp(clampExp(-p.falloff * (camY - p.baseHeight)));
  const shape = Math.abs(k) > FOG_EPSILON ? (1 - Math.exp(-k)) / k : 1;
  return start * distance * shape;
}

/** Opacidade da neblina no ponto: `min(1 − e^{−∫}, maxOpacity)`. */
export function heightFogOpacity(camY: number, pointY: number, distance: number, p: HeightFogParams): number {
  return Math.min(1 - Math.exp(-heightFogIntegral(camY, pointY, distance, p)), p.maxOpacity);
}

/**
 * Lóbulo de dispersão Henyey-Greenstein normalizado pelo pico (1 olhando para o
 * astro): `((1 − g)² / (1 + g² − 2g·cosθ))^{3/2}`, limitado a [0, 1]. `g` 0 = 1
 * em toda direção (isotrópico).
 */
export function scatterLobe(cosTheta: number, g: number): number {
  const num = (1 - g) * (1 - g);
  const den = Math.max(1 + g * g - 2 * g * cosTheta, FOG_EPSILON);
  return Math.min(1, Math.max(0, Math.pow(num / den, HG_EXPONENT)));
}
