/**
 * Gotas na lente (SPEC-0842, ADR-0841): o estado que o navegador lê em uniforms e o host recebe nos `params` do pós.
 * O jogo diz onde estão; aqui só se guarda e se limpa o que veio.
 */

/** Uma gota na tela. */
export interface LensDrop {
  /** Centro na horizontal, 0 (esquerda) a 1 (direita). */
  x: number;
  /** Centro na vertical, 0 (topo) a 1 (base). */
  y: number;
  /** Raio, em fração da altura da tela. */
  radius: number;
  /** Torce o contorno: a mesma semente dá a mesma forma. @default 0 */
  seed?: number;
}

/** Teto de gotas por quadro (= kMaxLensDrops do host). */
export const MAX_LENS_DROPS = 16;
/** Teto do raio: a gota é detalhe de lente, não um filtro de tela. */
const MAX_RADIUS = 0.2;
export const LENS_DROP_FLOATS = 4;

export interface ResolvedLensDrops {
  count: number;
  /** x, y, raio, semente de cada gota. */
  data: Float32Array;
}

export function createLensDrops(): ResolvedLensDrops {
  return { count: 0, data: new Float32Array(MAX_LENS_DROPS * LENS_DROP_FLOATS) };
}

/** Copia as gotas válidas para `into`, sem alocar (roda todo quadro). */
export function applyLensDrops(into: ResolvedLensDrops, drops: readonly LensDrop[]): void {
  into.count = 0;
  for (const { x, y, radius, seed = 0 } of drops) {
    if (into.count === MAX_LENS_DROPS) return;
    if (!(radius > 0) || !Number.isFinite(x + y + radius + seed)) continue;
    const at = into.count++ * LENS_DROP_FLOATS;
    into.data[at] = x;
    into.data[at + 1] = y;
    into.data[at + 2] = Math.min(radius, MAX_RADIUS);
    into.data[at + 3] = seed;
  }
}
