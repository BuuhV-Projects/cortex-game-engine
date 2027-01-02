/** Chuva na cadeia de pós (SPEC-0844): padrões, limites, opt-in, params do host e a cópia do WGSL. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DepthEffects } from '../../../src/core/postfx/effects.js';
import { POST_PARAMS, createPostParams, packPostParams } from '../../../src/core/postfx/postParams.js';
import { MAX_RAIN_ZONES, RAIN_DATA, applyRain, createRain } from '../../../src/core/postfx/rain.js';
import { RAIN_AMOUNT_WGSL, RAIN_COVERAGE_WGSL, RAIN_HASH_WGSL } from '../../../src/core/postfx/rainWgsl.js';

describe('chuva', () => {
  it('opt-in: sem o campo não existe, e a opacidade vai 0 ao host', () => {
    const fx = new DepthEffects({ ao: {} });
    expect(fx.rain).toBeNull();
    const params = packPostParams(createPostParams(), new THREE.PerspectiveCamera(), fx);
    expect(params.subarray(POST_PARAMS.RAIN).every((v) => v === 0)).toBe(true);
    expect(new DepthEffects({ rain: {} }).any).toBe(true);
  });

  it('o bloco vai inteiro, no fim dos params', () => {
    const fx = new DepthEffects({ rain: { zones: [{ from: 7, to: 10, amount: 0.5 }] } });
    const params = packPostParams(createPostParams(), new THREE.PerspectiveCamera(), fx);
    expect(POST_PARAMS.COUNT).toBe(POST_PARAMS.RAIN + RAIN_DATA.COUNT);
    expect(params.subarray(POST_PARAMS.RAIN)).toEqual(fx.rain!.data);
    expect(Array.from(fx.rain!.data.subarray(RAIN_DATA.ZONES, RAIN_DATA.ZONES + 4))).toEqual([7, 10, 0.5, 0]);
  });

  it('ajuste parcial mantém o resto; `null` tira a cobertura; lista nova troca as zonas', () => {
    const rain = createRain({ amount: 0.25, zones: [{ from: 0, to: 1, amount: 1 }, { from: 2, to: 3, amount: 1 }] });
    applyRain(rain, { time: 4, cover: { x: 1, y: 2, z: 3, half: 0.5, depth: 0.25 } });
    expect(Array.from(rain.data.subarray(0, 3))).toEqual([0.25, Math.fround(0.6), 4]);
    expect(Array.from(rain.data.subarray(RAIN_DATA.C + 2, RAIN_DATA.D + 3))).toEqual([0.5, 0.25, 1, 2, 3]);
    applyRain(rain, { cover: null, zones: [{ from: 5, to: 6, amount: 1 }] });
    expect(rain.data[RAIN_DATA.C + 2]).toBe(0);
    expect(rain.data[RAIN_DATA.ZONES + 5]).toBe(0);
  });

  it('valor inválido não chega ao shader', () => {
    const many = Array.from({ length: 30 }, () => ({ from: NaN, to: Infinity, amount: 9 }));
    const rain = createRain({ amount: NaN, opacity: 7, length: 0, near: 0, far: -3, time: Infinity, zones: many });
    expect(rain.data.every((v) => Number.isFinite(v))).toBe(true);
    expect(rain.data).toHaveLength(RAIN_DATA.ZONES + MAX_RAIN_ZONES * 4);
    expect(rain.data[RAIN_DATA.A + 1]).toBe(1);
    expect(rain.data[RAIN_DATA.C + 1]!).toBeGreaterThan(rain.data[RAIN_DATA.C]!);
  });

  it('o host leva a mesma conta', () => {
    const host = readFileSync('native/src/webgpu/post_rain_shader.cpp', 'utf8').replace(/\r\n/g, '\n');
    for (const code of [RAIN_HASH_WGSL, RAIN_AMOUNT_WGSL, RAIN_COVERAGE_WGSL]) expect(host).toContain(code.replace(/\r\n/g, '\n'));
  });
});
