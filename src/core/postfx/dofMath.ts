/**
 * Fórmula do desfoque de profundidade (SPEC-0826), sem dependências. É a mesma do
 * `post_math.cpp` e do WGSL do host: os dois lados têm os mesmos casos de teste.
 */

/** Distância mínima à câmera (m): evita a divisão por zero colado nela. */
export const DOF_MIN_DISTANCE = 1e-3;

/**
 * Raio do círculo de confusão, em fração da altura da tela (lente fina). Negativo = na frente do foco.
 *
 * @param distance Distância do ponto no eixo da câmera (m).
 * @param focus Distância do plano nítido (m).
 * @param range Espessura da faixa toda nítida em volta do foco (m).
 * @param blur Raio no infinito.
 * @param maxBlur Teto do raio.
 */
export function dofRadius(distance: number, focus: number, range: number, blur: number, maxBlur: number): number {
  const d = Math.max(distance, DOF_MIN_DISTANCE);
  const off = d - focus;
  const radius = Math.min((blur * Math.max(Math.abs(off) - range / 2, 0)) / d, maxBlur);
  return off < 0 ? -radius : radius;
}
