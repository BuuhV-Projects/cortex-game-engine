/**
 * SPEC-0780 (estrada): U em metros e perfil de acostamento/valeta, opt-in. Sem as opções, fita e moldagem saem
 * idênticas às de antes (somas de referência capturadas do código anterior à SPEC).
 */
import { describe, it, expect } from 'vitest';
import { sampleSpline } from '../../src/road/RoadSpline.js';
import { roadRibbon, roadColumns } from '../../src/road/RoadMesh.js';
import { moldHeightfield, profileOffset, type GradePoint } from '../../src/road/RoadGrade.js';

const DIGITS = 9;
/** Soma, soma ponderada pelo índice e tamanho: pega qualquer valor ou ordem mudada. */
function fingerprint(a: ArrayLike<number>): [number, number, number] {
  let s = 0;
  let w = 0;
  for (let i = 0; i < a.length; i++) {
    s += a[i]!;
    w += a[i]! * ((i % 97) + 1);
  }
  return [s, w, a.length];
}
function expectFingerprint(a: ArrayLike<number>, ref: [number, number, number]): void {
  const [s, w, n] = fingerprint(a);
  expect(n).toBe(ref[2]);
  expect(s).toBeCloseTo(ref[0], DIGITS);
  expect(w).toBeCloseTo(ref[1], DIGITS);
}

const samples = sampleSpline([[-20, 0, -5], [0, 2, 8], [25, 1, 0]], 16);
const RES = 40;
const SIZE = 80;
const base = Array.from({ length: (RES + 1) ** 2 }, (_, k) => Math.sin(k * 0.37) * 3 + 2);
const curved = samples.map((s, i): GradePoint => ({ x: s.pos[0], z: s.pos[2], y: s.pos[1], bridge: i > 10 && i < 14 }));
const grid = { width: SIZE, depth: SIZE, resolution: RES, base };

describe('estrada sem as opções da SPEC-0780 (igual a antes)', () => {
  it('fita: UV e posições idênticos', () => {
    const r = roadRibbon(samples, 7, 6, undefined, 0.05);
    expectFingerprint(r.uvs, [512.2542144541059, 24864.518163395038, 216]);
    expectFingerprint(r.positions, [666.6777777777767, 36373.74415475059, 324]);
    expect(roadRibbon(samples, 7, 6, undefined, 0.05, 'width').uvs).toEqual(r.uvs);
  });

  it('moldagem: delta idêntico sem perfil, com perfil vazio ou com partes zeradas', () => {
    const ref: [number, number, number] = [-260.5176481279841, -16178.044882545102, 1681];
    expectFingerprint(moldHeightfield(grid, curved, 3.5, 5), ref);
    expectFingerprint(moldHeightfield(grid, curved, 3.5, 5, {}), ref);
    const zeroed = { shoulder: { width: 0, slope: 0.1 }, ditch: { offset: 2, width: 0, depth: 1 } };
    expectFingerprint(moldHeightfield(grid, curved, 3.5, 5, zeroed), ref);
  });
});

describe('estrada com as opções da SPEC-0780', () => {
  it('uvAcross meters: U = deslocamento lateral / tile', () => {
    const width = 8;
    const tile = 4;
    const straight = sampleSpline([[0, 0, 0], [0, 0, 20]], 16);
    const r = roadRibbon(straight, width, tile, undefined, 0, 'meters');
    const perRow = roadColumns(width) + 1;
    expect(Math.abs(r.uvs[0]!)).toBeCloseTo(width / 2 / tile, DIGITS);
    expect(r.uvs[(perRow - 1) * 2]).toBeCloseTo(-r.uvs[0]!, DIGITS);
    // U do vértice j = ±(f − 0,5) · width / tile (o sinal segue a lateral da tangente)
    const sign = Math.sign(r.uvs[(perRow - 1) * 2]!);
    for (let j = 0; j < perRow; j++) expect(r.uvs[j * 2]).toBeCloseTo(sign * (j / (perRow - 1) - 0.5) * width / tile, DIGITS);
  });

  // Terreno plano no greide (0): o delta é o próprio perfil.
  const FLAT_RES = 100;
  const FLAT_SIZE = 100; // 1 m por célula
  const flat = { width: FLAT_SIZE, depth: FLAT_SIZE, resolution: FLAT_RES, base: new Array<number>((FLAT_RES + 1) ** 2).fill(0) };
  const axis: GradePoint[] = [{ x: 0, z: -40, y: 0 }, { x: 0, z: 40, y: 0 }];
  /** Delta no vértice a `x` m do eixo (z = 0). */
  const at = (d: Float32Array, x: number): number => d[(FLAT_RES / 2) * (FLAT_RES + 1) + FLAT_RES / 2 + x]!;
  const HALF_WIDTH = 4;

  it('acostamento: pista no greide, cai slope por metro até width', () => {
    const profile = { shoulder: { width: 3, slope: 0.1 } };
    const d = moldHeightfield(flat, axis, HALF_WIDTH, 6, profile);
    expect(at(d, 0)).toBeCloseTo(0, 6);
    expect(at(d, HALF_WIDTH)).toBeCloseTo(0, 6);
    expect(at(d, HALF_WIDTH + 1)).toBeCloseTo(-0.1, 6);
    expect(at(d, HALF_WIDTH + 3)).toBeCloseTo(-0.3, 6);
    expect(at(d, -(HALF_WIDTH + 2))).toBeCloseTo(-0.2, 6); // os dois lados
    expect(at(d, HALF_WIDTH + 3 + 6 + 1)).toBe(0); // fora do talude
  });

  it('valeta: fundo na profundidade pedida, boca em 0, talude volta ao terreno', () => {
    const profile = { shoulder: { width: 2, slope: 0.05 }, ditch: { offset: 4, width: 2, depth: 0.8 } };
    const d = moldHeightfield(flat, axis, HALF_WIDTH, 4, profile);
    const shoulderDrop = -0.05 * 2;
    expect(at(d, HALF_WIDTH + 4)).toBeCloseTo(shoulderDrop - 0.8, 6); // centro da valeta
    expect(at(d, HALF_WIDTH + 3)).toBeCloseTo(shoulderDrop, 6); // boca
    expect(at(d, HALF_WIDTH + 5)).toBeCloseTo(shoulderDrop, 6); // boca do outro lado
    expect(profileOffset(4, profile)).toBeCloseTo(shoulderDrop - 0.8, DIGITS);
    // depois do perfil (borda + 5 m), o talude de 4 m leva o desnível de volta a 0
    expect(Math.abs(at(d, HALF_WIDTH + 7))).toBeLessThan(Math.abs(shoulderDrop));
    expect(at(d, HALF_WIDTH + 5 + 4)).toBeCloseTo(0, 6);
  });
});
