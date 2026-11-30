/**
 * Astro na tela (SPEC-0793) e o bloco dele nos params do host (SPEC-0790):
 * projeção em UV, apagamento fora da tela e atrás da câmera.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { projectSun, sunDirection, type SunScreen } from '../../../src/core/postfx/sunProjection.js';
import { DepthEffects } from '../../../src/core/postfx/effects.js';
import { POST_PARAMS, createPostParams, packPostParams } from '../../../src/core/postfx/postParams.js';

/** Câmera na origem olhando para -Z. */
function camera(): THREE.PerspectiveCamera {
  const c = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
}

const out = (): SunScreen => ({ u: 0, v: 0, fade: 0 });

describe('projeção do astro', () => {
  it('à frente: centro da tela e fator 1', () => {
    const s = projectSun(new THREE.Vector3(0, 0, -1), camera(), out());
    expect(s.u).toBeCloseTo(0.5);
    expect(s.v).toBeCloseTo(0.5);
    expect(s.fade).toBeCloseTo(1);
  });

  it('acima do centro: v menor (UV com y para baixo, como as texturas)', () => {
    const s = projectSun(new THREE.Vector3(0, 0.5, -1).normalize(), camera(), out());
    expect(s.v).toBeLessThan(0.5);
    expect(s.u).toBeCloseTo(0.5);
  });

  it('atrás da câmera: fator 0', () => {
    expect(projectSun(new THREE.Vector3(0, 0, 1), camera(), out()).fade).toBe(0);
  });

  it('fora da tela: apaga linearmente até zero meia tela além da borda', () => {
    const c = camera(); // fov 90 e aspecto 1: x/(-z) = NDC
    expect(projectSun(new THREE.Vector3(1.25, 0, -1).normalize(), c, out()).fade).toBeCloseTo(0.5);
    expect(projectSun(new THREE.Vector3(2, 0, -1).normalize(), c, out()).fade).toBe(0);
  });

  it('direção do astro: posição da luz menos a do alvo', () => {
    const light = new THREE.DirectionalLight();
    light.position.set(0, 10, 0);
    light.target.position.set(0, 0, 0);
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
    const d = sunDirection(light, new THREE.Vector3());
    expect(d.toArray()).toEqual([0, 1, 0]);
  });
});

describe('params do quadro', () => {
  it('raios e neblina: astro, blocos e a fonte compartilhada', () => {
    const light = new THREE.DirectionalLight();
    light.position.set(0, 0, -10); // à frente da câmera
    light.updateMatrixWorld();
    const fx = new DepthEffects({
      heightFog: { density: 0.05, baseHeight: 2, falloff: 0.3, scatter: 0.7, maxOpacity: 0.8, color: 0xff0000 },
      sunShafts: { source: light, intensity: 2, decay: 0.9, weight: 0.5, samples: 40 },
    });
    const p = packPostParams(createPostParams(), camera(), fx);
    expect(p[POST_PARAMS.CAMERA + 2]).toBeCloseTo(1);
    expect(Array.from(p.subarray(POST_PARAMS.SUN_DIR, POST_PARAMS.SUN_DIR + 3))).toEqual([0, 0, -1]);
    expect(p[POST_PARAMS.SUN_UV]).toBeCloseTo(0.5);
    expect(Array.from(p.subarray(POST_PARAMS.FOG_COLOR, POST_PARAMS.FOG_COLOR + 4)).map((v) => +v.toFixed(3))).toEqual([
      1, 0, 0, 0.05,
    ]);
    expect(Array.from(p.subarray(POST_PARAMS.FOG, POST_PARAMS.FOG + 4)).map((v) => +v.toFixed(3))).toEqual([
      2, 0.3, 0.7, 0.8,
    ]);
    // sem scatterColor explícita, a dispersão é a própria cor
    expect(p[POST_PARAMS.FOG_SCATTER]).toBeCloseTo(1);
    expect(Array.from(p.subarray(POST_PARAMS.SHAFTS, POST_PARAMS.SHAFTS + 4)).map((v) => +v.toFixed(3))).toEqual([
      2, 0.9, 0.5, 40,
    ]);
    expect(p[POST_PARAMS.AO]).toBe(0);
  });
});
