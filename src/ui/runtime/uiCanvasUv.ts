/**
 * A UV do quad de um `UiCanvas` com `contentTransform` (SPEC-0820), pura: o backend renderer põe as duas linhas no
 * material e a UI nativa no registro do quad.
 */
import type { UiAffine } from './widgets.js';

/** Floats das duas linhas: `r0 = out[0..2]`, `r1 = out[3..5]`. */
export const UV_ROWS_FLOATS = 6;
/** Abaixo disto o determinante é zero: a afim não tem inversa e o bitmap não é desenhado. */
const SINGULAR_EPS = 1e-12;
/** Linhas que levam todo o quad para fora de `[0, 1]²` (afim sem inversa). */
const OUTSIDE = 2;

/**
 * Linhas `r0`, `r1` com `tu = r0 · (u, v, 1)` e `tv = r1 · (u, v, 1)`, onde `(u, v)` é a UV do quad (`v = 1` em cima)
 * e `(tu, tv)` a da textura (`flipY`). `W × H` é o conteúdo do widget e `bw × bh` o bitmap. Sem transform: identidade.
 * Devolve `false` se a afim não tem inversa (as linhas caem fora do bitmap).
 */
export function uiCanvasUvRows(
  transform: UiAffine | null,
  width: number,
  height: number,
  bitmapWidth: number,
  bitmapHeight: number,
  out: Float32Array | number[],
): boolean {
  if (transform === null) {
    out[0] = 1; out[1] = 0; out[2] = 0;
    out[3] = 0; out[4] = 1; out[5] = 0;
    return true;
  }
  const [a, b, c, d, e, f] = transform;
  const det = a * d - b * c;
  if (Math.abs(det) < SINGULAR_EPS || bitmapWidth <= 0 || bitmapHeight <= 0) {
    out[0] = 0; out[1] = 0; out[2] = OUTSIDE;
    out[3] = 0; out[4] = 0; out[5] = OUTSIDE;
    return false;
  }
  // inversa: px = ia·x + ic·y + ie, py = ib·x + id·y + if
  const ia = d / det;
  const ib = -b / det;
  const ic = -c / det;
  const id = a / det;
  const ie = (c * f - d * e) / det;
  const iff = (b * e - a * f) / det;
  // x = u·W, y = (1 − v)·H; tu = px / bw; tv = 1 − py / bh
  out[0] = (ia * width) / bitmapWidth;
  out[1] = (-ic * height) / bitmapWidth;
  out[2] = (ic * height + ie) / bitmapWidth;
  out[3] = (-ib * width) / bitmapHeight;
  out[4] = (id * height) / bitmapHeight;
  out[5] = 1 - (id * height + iff) / bitmapHeight;
  return true;
}
