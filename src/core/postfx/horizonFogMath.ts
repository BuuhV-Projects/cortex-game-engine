/**
 * Fórmula da névoa no pé do céu (SPEC-0815), em JS puro. É a referência dos dois alvos: o nó TSL do navegador
 * (`horizonFogNode.ts`) e o WGSL do composite do host (`post_shaders.cpp`, espelhado em `post_math.cpp`).
 *
 * Só para pixels de céu: `amount = 1 − smoothstep(0, sinHeight, s)`, com `s` o seno da elevação do raio. Vale 1 no
 * horizonte e abaixo dele, e 0 a partir da altura da faixa.
 */

/** `smoothstep` do GLSL/WGSL. */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Seno da altura da faixa (o que vai nos params) a partir do ângulo em graus. */
export function horizonFogSinHeight(heightDegrees: number): number {
  return Math.sin((heightDegrees * Math.PI) / 180);
}

/**
 * Quanto da cor da névoa entra no céu na elevação de seno `s`. `sinHeight` ≤ 0 = desligado (0).
 */
export function horizonFogAmount(s: number, sinHeight: number): number {
  if (sinHeight <= 0) return 0;
  return 1 - smoothstep(0, sinHeight, s);
}
