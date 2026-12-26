/** Desfoque de profundidade (SPEC-0826): fórmula do raio, opt-in e bloco dos params do host. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DOF_MAX_BLUR, DepthEffects, applyDepthOfField } from '../../../src/core/postfx/effects.js';
import { dofRadius } from '../../../src/core/postfx/dofMath.js';
import { POST_PARAMS, createPostParams, packPostParams } from '../../../src/core/postfx/postParams.js';

describe('desfoque de profundidade', () => {
  // Os MESMOS casos do native/tests/post_dof_test.cpp: [distância, foco, faixa, raio, teto, esperado]
  it.each([
    [2.6, 2.6, 0, 0.012, 0.02, 0],
    [5.2, 2.6, 0, 0.012, 0.02, 0.006],
    [1.3, 2.6, 0, 0.012, 0.02, -0.012],
    [0.1, 2.6, 0, 0.012, 0.02, -0.02],
    [3, 2.6, 1, 0.012, 0.02, 0],
    [2.2, 2.6, 1, 0.012, 0.02, 0],
    [5.2, 2.6, 1, 0.012, 0.02, 0.004846154],
    [0, 2.6, 0, 0.012, 0.02, -0.02],
  ])('d=%d foco=%d faixa=%d → raio', (d, focus, range, blur, max, expected) => {
    expect(dofRadius(d, focus, range, blur, max)).toBeCloseTo(expected, 6);
  });

  it('no infinito tende a `blur`', () => {
    expect(dofRadius(1e6, 2.6, 0, 0.012, 0.02)).toBeCloseTo(0.012, 6);
  });

  it('opt-in: sem o campo não existe; valores inválidos são presos', () => {
    expect(new DepthEffects({}).depthOfField).toBeNull();
    const fx = new DepthEffects({ depthOfField: { focusDistance: 2.6 } });
    expect(fx.any).toBe(true);
    expect(fx.depthOfField).toEqual({ focusDistance: 2.6, focusRange: 0, blur: 0.01, maxBlur: 0.02 });
    applyDepthOfField(fx.depthOfField!, { blur: -1, maxBlur: 9, focusDistance: NaN });
    expect(fx.depthOfField).toEqual({ focusDistance: 0, focusRange: 0, blur: 0, maxBlur: DOF_MAX_BLUR });
  });

  it('params: bloco no fim; sem a opção ele vai zerado e o resto não muda', () => {
    const camera = new THREE.PerspectiveCamera();
    const fog = { density: 0.02 };
    const before = packPostParams(createPostParams(), camera, new DepthEffects({ heightFog: fog }));
    const after = packPostParams(createPostParams(), camera, new DepthEffects({
      heightFog: fog, depthOfField: { focusDistance: 2.5, focusRange: 0.5, blur: 0.0125, maxBlur: 0.025 },
    }));
    expect(POST_PARAMS.COUNT).toBe(POST_PARAMS.DOF + 4);
    expect(after.subarray(0, POST_PARAMS.DOF)).toEqual(before.subarray(0, POST_PARAMS.DOF));
    expect(Array.from(before.subarray(POST_PARAMS.DOF))).toEqual([0, 0, 0, 0]);
    expect(Array.from(after.subarray(POST_PARAMS.DOF))).toEqual([2.5, 0.5, 0.0125, 0.025].map(Math.fround));
  });
});
