/** Gotas na lente (SPEC-0842): o que é aceito, opt-in e bloco dos params do host. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DepthEffects } from '../../../src/core/postfx/effects.js';
import { MAX_LENS_DROPS, applyLensDrops, createLensDrops } from '../../../src/core/postfx/lensDrops.js';
import { POST_PARAMS, createPostParams, packPostParams } from '../../../src/core/postfx/postParams.js';

const camera = new THREE.PerspectiveCamera();

describe('gotas na lente', () => {
  it('opt-in: sem o campo não existe, e os params vão zerados', () => {
    const fx = new DepthEffects({ ao: {} });
    expect(new DepthEffects({}).any).toBe(false);
    expect(fx.lensDrops).toBeNull();
    const params = packPostParams(createPostParams(), camera, fx);
    expect(params.subarray(POST_PARAMS.LENS_COUNT).every((v) => v === 0)).toBe(true);
  });

  it('bloco próprio: quantas e as gotas; o resto não muda', () => {
    const fx = new DepthEffects({ lensDrops: true });
    expect(fx.any).toBe(true);
    applyLensDrops(fx.lensDrops!, [{ x: 0.5, y: 0.25, radius: 0.125, seed: 2 }, { x: 1, y: 0, radius: 0.0625, tail: 6 }]);
    const params = packPostParams(createPostParams(), camera, fx);
    expect(POST_PARAMS.LENS_TAIL).toBe(POST_PARAMS.LENS + MAX_LENS_DROPS * 4);
    expect(POST_PARAMS.RAIN).toBe(POST_PARAMS.LENS_TAIL + MAX_LENS_DROPS);
    expect(Array.from(params.subarray(POST_PARAMS.LENS_TAIL, POST_PARAMS.LENS_TAIL + 2))).toEqual([1, 6]);
    expect(params[POST_PARAMS.LENS_COUNT]).toBe(2);
    expect(Array.from(params.subarray(POST_PARAMS.LENS, POST_PARAMS.LENS + 8))).toEqual([0.5, 0.25, 0.125, 2, 1, 0, 0.0625, 0]);
    const plain = packPostParams(createPostParams(), camera, new DepthEffects({ ao: {} }));
    plain.fill(0, POST_PARAMS.AO, POST_PARAMS.AO + 4);
    expect(params.subarray(0, POST_PARAMS.LENS_COUNT)).toEqual(plain.subarray(0, POST_PARAMS.LENS_COUNT));
  });

  it('pula gota inválida, limita raio e quantidade, e a lista vazia limpa', () => {
    const state = createLensDrops();
    applyLensDrops(state, [{ x: NaN, y: 0, radius: 1 }, { x: 0, y: 0, radius: 0 }, { x: 0, y: 0, radius: 9 }]);
    expect(state.count).toBe(1);
    expect(state.data[2]).toBeCloseTo(0.2);
    applyLensDrops(state, Array.from({ length: 40 }, () => ({ x: 0, y: 0, radius: 0.01 })));
    expect(state.count).toBe(MAX_LENS_DROPS);
    applyLensDrops(state, []);
    expect(state.count).toBe(0);
  });
});
