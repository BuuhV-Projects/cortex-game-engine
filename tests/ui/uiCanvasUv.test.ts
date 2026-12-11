/**
 * A UV do `contentTransform` do `UiCanvas` (SPEC-0820): o ponto `(px, py)` do bitmap levado ao widget pela afim tem
 * que ser amostrado exatamente na UV dele (`tu = px / bw`, `tv = 1 − py / bh`, `flipY`).
 */
import { describe, expect, it } from 'vitest';
import { uiCanvasUvRows, UV_ROWS_FLOATS } from '../../src/ui/runtime/uiCanvasUv.js';
import type { UiAffine } from '../../src/ui/runtime/widgets.js';

const W = 200;
const H = 100;
const BW = 400;
const BH = 300;
const DIGITS = 9;

/** A UV de textura que as linhas dão no pixel `(x, y)` do conteúdo. */
function sampleAt(rows: Float32Array | number[], x: number, y: number): [number, number] {
  const u = x / W;
  const v = 1 - y / H;
  return [rows[0]! * u + rows[1]! * v + rows[2]!, rows[3]! * u + rows[4]! * v + rows[5]!];
}

/** Confere 3 pontos do bitmap: levados ao widget pela afim, voltam à UV deles. */
function expectRoundTrip(t: UiAffine): void {
  const rows = new Array<number>(UV_ROWS_FLOATS);
  expect(uiCanvasUvRows(t, W, H, BW, BH, rows)).toBe(true);
  for (const [px, py] of [[0, 0], [123, 45], [BW, BH]] as const) {
    const x = t[0] * px + t[2] * py + t[4];
    const y = t[1] * px + t[3] * py + t[5];
    const [tu, tv] = sampleAt(rows, x, y);
    expect(tu).toBeCloseTo(px / BW, DIGITS);
    expect(tv).toBeCloseTo(1 - py / BH, DIGITS);
  }
}

describe('uiCanvasUvRows (SPEC-0820)', () => {
  it('sem transform: identidade (o bitmap esticado, como sempre)', () => {
    const rows = new Array<number>(UV_ROWS_FLOATS);
    expect(uiCanvasUvRows(null, W, H, BW, BH, rows)).toBe(true);
    expect(rows).toEqual([1, 0, 0, 0, 1, 0]);
  });

  it('escala que estica o bitmap no widget dá a identidade', () => {
    const rows = new Array<number>(UV_ROWS_FLOATS);
    uiCanvasUvRows([W / BW, 0, 0, H / BH, 0, 0], W, H, BW, BH, rows);
    const expected = [1, 0, 0, 0, 1, 0];
    rows.forEach((r, i) => expect(r).toBeCloseTo(expected[i]!, DIGITS));
  });

  it('escala e translação', () => {
    expectRoundTrip([0.5, 0, 0, 0.5, -30, 12]);
  });

  it('giro de 90° em volta do centro do widget', () => {
    const k = 0.25;
    const [mx, my] = [200, 150];
    // (x, y) = R(90°)·k·(p − m) + (W/2, H/2); CSS: x = a·px + c·py + e
    expectRoundTrip([0, k, -k, 0, W / 2 + k * my, H / 2 - k * mx]);
  });

  it('giro qualquer com escala anisotrópica', () => {
    const a = 0.7;
    const c = Math.cos(a);
    const s = Math.sin(a);
    expectRoundTrip([1.3 * c, 1.3 * s, -0.4 * s, 0.4 * c, 17, -8]);
  });

  it('afim sem inversa: as linhas caem fora do bitmap e devolve false', () => {
    const rows = new Array<number>(UV_ROWS_FLOATS);
    expect(uiCanvasUvRows([1, 2, 2, 4, 0, 0], W, H, BW, BH, rows)).toBe(false);
    const [tu, tv] = sampleAt(rows, W / 2, H / 2);
    expect(tu > 1 || tu < 0).toBe(true);
    expect(tv > 1 || tv < 0).toBe(true);
  });
});
