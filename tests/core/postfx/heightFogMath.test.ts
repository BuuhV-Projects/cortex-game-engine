/**
 * Fórmula da neblina de altura (SPEC-0792). Os mesmos casos e valores estão no
 * `native/tests/post_fog_test.cpp`: é a paridade entre o JS (navegador) e o host.
 */
import { describe, it, expect } from 'vitest';
import { heightFogOpacity, scatterLobe, type HeightFogParams } from '../../../src/core/postfx/heightFogMath.js';

const fog = (density: number, maxOpacity = 1): HeightFogParams => ({ density, baseHeight: 0, falloff: 0.1, maxOpacity });
const DIGITS = 5;

describe('neblina de altura', () => {
  it('densidade 0: opacidade 0', () => {
    expect(heightFogOpacity(0, -10, 100, fog(0))).toBe(0);
  });

  it('raio horizontal na base: a exponencial simples 1 − e^{−density·d}', () => {
    expect(heightFogOpacity(0, 0, 30, fog(0.02))).toBeCloseTo(1 - Math.exp(-0.6), DIGITS);
    expect(heightFogOpacity(0, 0, 30, fog(0.02))).toBeCloseTo(0.45119, DIGITS);
  });

  it('abaixo da base é mais denso; acima, mais ralo (casos do host)', () => {
    const below = heightFogOpacity(0, -10, 20, fog(0.05));
    const above = heightFogOpacity(0, 10, 20, fog(0.05));
    expect(below).toBeCloseTo(0.82063, DIGITS);
    expect(above).toBeCloseTo(0.46854, DIGITS);
    expect(below).toBeGreaterThan(above);
    // câmera acima da base: o mesmo raio horizontal fica mais ralo
    expect(heightFogOpacity(5, 5, 30, fog(0.02))).toBeCloseTo(0.30505, DIGITS);
  });

  it('maxOpacity limita (o céu continua visível)', () => {
    expect(heightFogOpacity(0, 0, 1000, fog(0.05, 0.8))).toBe(0.8);
  });

  it('lóbulo: 1 olhando para o astro, cai de costas; g 0 é isotrópico', () => {
    expect(scatterLobe(1, 0.6)).toBeCloseTo(1, DIGITS);
    expect(scatterLobe(-1, 0.6)).toBeCloseTo(0.015625, DIGITS);
    expect(scatterLobe(0.5, 0.6)).toBeGreaterThan(scatterLobe(0, 0.6));
    expect(scatterLobe(-1, 0)).toBe(1);
  });
});
