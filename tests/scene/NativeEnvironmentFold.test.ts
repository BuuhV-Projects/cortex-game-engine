/**
 * SPEC-0786 — dobra SH L1 (eixo Y) do equiretangular para o hemisfério do renderer próprio.
 */
import { describe, it, expect } from 'vitest';
import { DataTexture, DataUtils, FloatType, HalfFloatType, RGBAFormat, SRGBColorSpace, Texture, UnsignedByteType } from 'three';
import { NATIVE_ENVIRONMENT_KEY, attachEnvironmentFold, environmentHemisphereFold } from '../../src/scene/NativeEnvironmentFold.js';

const W = 64;
const H = 32;
const RGBA = 4;
/** Tolerância da integração numérica (grade de 64×32). */
const DIGITS = 2;

/** Equiretangular float RGBA; `rowValue(r)` = radiância da linha `r` (linha 0 = primeira do buffer). */
function equirect(rowValue: (r: number) => number, flipY: boolean): DataTexture {
  const data = new Float32Array(W * H * RGBA);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) data.fill(rowValue(r), (r * W + c) * RGBA, (r * W + c) * RGBA + 3);
  const t = new DataTexture(data, W, H, RGBAFormat, FloatType);
  t.flipY = flipY;
  return t;
}

describe('environmentHemisphereFold (SPEC-0786)', () => {
  it('céu uniforme dá π·L nas duas pontas (o mesmo da SPEC-0645)', () => {
    const fold = environmentHemisphereFold(equirect(() => 2, true))!;
    for (const v of [...fold.sky, ...fold.ground]) expect(v).toBeCloseTo(2 * Math.PI, DIGITS);
  });

  it('céu claro em cima e chão escuro: sky = A + B, ground = A − B', () => {
    // flipY: a 1ª metade do buffer é o hemisfério de cima. L = 1 em cima, 0 embaixo:
    // A = ¼·2π = π/2, B = ½·π (∫ cos sobre o hemisfério) = π/2 → sky = π, ground = 0
    const fold = environmentHemisphereFold(equirect((r) => (r < H / 2 ? 1 : 0), true))!;
    expect(fold.sky[0]).toBeCloseTo(Math.PI, DIGITS);
    expect(fold.ground[0]).toBeCloseTo(0, DIGITS);
    // sem flipY a 1ª linha é o nadir: inverte
    const flipped = environmentHemisphereFold(equirect((r) => (r < H / 2 ? 1 : 0), false))!;
    expect(flipped.ground[0]).toBeCloseTo(Math.PI, DIGITS);
  });

  it('lê half float (HDRI) e Uint8 sRGB (degradê); sem pixels em CPU devolve null', () => {
    const half = new Uint16Array(W * H * RGBA).fill(DataUtils.toHalfFloat(1));
    const hdr = new DataTexture(half, W, H, RGBAFormat, HalfFloatType);
    expect(environmentHemisphereFold(hdr)!.sky[1]).toBeCloseTo(Math.PI, DIGITS);
    const bytes = new Uint8Array(W * H * RGBA).fill(255);
    const ldr = new DataTexture(bytes, W, H, RGBAFormat, UnsignedByteType);
    ldr.colorSpace = SRGBColorSpace;
    expect(environmentHemisphereFold(ldr)!.ground[2]).toBeCloseTo(Math.PI, DIGITS);
    expect(environmentHemisphereFold(new Texture())).toBeNull();
  });

  it('attachEnvironmentFold grava no userData do environment', () => {
    const env = new Texture();
    attachEnvironmentFold(env, equirect(() => 1, true));
    expect(env.userData[NATIVE_ENVIRONMENT_KEY].sky[0]).toBeCloseTo(Math.PI, DIGITS);
  });
});
