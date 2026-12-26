/**
 * SPEC-0815 — névoa no pé do céu: a fórmula (mesmos casos do `post_fog_test.cpp` do host), o estado opt-in do
 * `DepthEffects` e o bloco novo dos params do host (sem a opção, os params são os de antes).
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DepthEffects, applyHorizonFog } from '../../../src/core/postfx/effects.js';
import { horizonFogAmount, horizonFogSinHeight } from '../../../src/core/postfx/horizonFogMath.js';
import { POST_PARAMS, createPostParams, packPostParams } from '../../../src/core/postfx/postParams.js';
import { writeHorizonFogUniforms, type HorizonFogUniforms } from '../../../src/core/postfx/horizonFogNode.js';

const SIN_8 = horizonFogSinHeight(8);
const LEGACY_FLOATS = 84;

function camera(): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
  cam.position.set(-105, 60, -126);
  cam.updateMatrixWorld();
  return cam;
}

describe('névoa do horizonte (SPEC-0815)', () => {
  it('fórmula: cheia no horizonte e abaixo dele, zero acima da faixa, meio no meio, desligada com altura 0', () => {
    expect(SIN_8).toBeCloseTo(0.139173, 6);
    expect(horizonFogAmount(0, SIN_8)).toBe(1);
    expect(horizonFogAmount(-0.3, SIN_8)).toBe(1);
    expect(horizonFogAmount(0.5, SIN_8)).toBe(0);
    expect(horizonFogAmount(SIN_8 / 2, SIN_8)).toBeCloseTo(0.5, 6);
    expect(horizonFogAmount(SIN_8 / 4, SIN_8)).toBeGreaterThan(horizonFogAmount(SIN_8 * 0.75, SIN_8));
    expect(horizonFogAmount(0, 0)).toBe(0);
  });

  it('opt-in: sem o campo o efeito não existe; com ele, padrão de 8° e altura limitada a 0..90', () => {
    expect(new DepthEffects({}).horizonFog).toBeNull();
    expect(new DepthEffects({}).any).toBe(false);
    const fx = new DepthEffects({ horizonFog: { color: 0x3e4b50 } });
    expect(fx.any).toBe(true);
    expect(fx.horizonFog!.height).toBe(8);
    expect(fx.horizonFog!.color.getHex()).toBe(new THREE.Color(0x3e4b50).getHex());
    applyHorizonFog(fx.horizonFog!, { height: 200 });
    expect(fx.horizonFog!.height).toBe(90);
    applyHorizonFog(fx.horizonFog!, { height: -5 });
    expect(fx.horizonFog!.height).toBe(0);
  });

  it('params: bloco cor + seno da altura no fim; sem a opção os 84 floats de antes e o bloco zerado', () => {
    expect(POST_PARAMS.HORIZON_FOG).toBe(LEGACY_FLOATS);
    expect(POST_PARAMS.DOF).toBe(LEGACY_FLOATS + 4);
    const cam = camera();
    const fog = { color: 0x8090a0, density: 0.016 };
    const before = packPostParams(createPostParams(), cam, new DepthEffects({ heightFog: fog }));
    const after = packPostParams(createPostParams(), cam, new DepthEffects({ heightFog: fog, horizonFog: { color: 0x3e4b50 } }));
    expect(Array.from(after.subarray(0, LEGACY_FLOATS))).toEqual(Array.from(before.subarray(0, LEGACY_FLOATS)));
    expect(Array.from(before.subarray(POST_PARAMS.HORIZON_FOG, POST_PARAMS.DOF))).toEqual([0, 0, 0, 0]);
    const c = new THREE.Color(0x3e4b50);
    expect(Array.from(after.subarray(POST_PARAMS.HORIZON_FOG, POST_PARAMS.DOF))).toEqual([c.r, c.g, c.b, SIN_8].map(Math.fround));
  });

  it('navegador: o far da câmera vai ao uniform a cada escrita, como o host lê dos params por quadro', () => {
    const cam = camera();
    const fx = new DepthEffects({ horizonFog: { color: 0x3e4b50 } });
    const u = { params: { value: new THREE.Vector4() }, far: { value: 0 } } as HorizonFogUniforms;
    writeHorizonFogUniforms(u, fx.horizonFog!, cam);
    expect(u.far.value).toBe(1000);
    cam.far = 2500;
    writeHorizonFogUniforms(u, fx.horizonFog!, cam);
    expect(u.far.value).toBe(2500);
    expect(u.params.value.w).toBeCloseTo(SIN_8, 6);
  });
});
