/**
 * SPEC-0784 — `PointLight` nos slots de spot do bloco de luzes (cone aberto), luz apagada não
 * conta nem recusa, teto de 8 slots para spots + pontos. O WGSL do bloco não muda.
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { PerspectiveCamera, PointLight, Scene, SpotLight } from 'three';
import { LIGHTS_LAYOUT as L, LightsBlock, MAX_SPOT_LIGHTS, lightsRefusal } from '../../../src/render/native/frame/lights.js';

/** sha256 do WGSL do bloco antes da SPEC-0784. */
const LIGHTS_WGSL_BEFORE = 'afa6813b577af6a493437f4af7842b74cbd855ab265a506ef9d817f109153301';
const ROW = 4;

function fakeDevice() {
  return { createBuffer: (d: unknown) => d, queue: { writeBuffer: () => undefined } };
}

function run(scene: Scene): Float32Array {
  const cam = new PerspectiveCamera();
  cam.position.set(0, 2, 10);
  cam.updateMatrixWorld();
  scene.updateMatrixWorld();
  const block = new LightsBlock(fakeDevice());
  block.update(scene, cam);
  return block.data;
}

const count = (d: Float32Array): number => new Uint32Array(d.buffer)[L.spotCount]!;

describe('PointLight no bloco de luzes (SPEC-0784)', () => {
  it('vai para um slot de spot com posição em view space, corte, decaimento e cone aberto', () => {
    const point = new PointLight(0xff8000, 3, 9, 2);
    point.position.set(1, 4, 2);
    const d = run(new Scene().add(point) as Scene);
    expect(lightsRefusal()).toBeNull();
    expect(count(d)).toBe(1);
    expect([...d.slice(L.spotPositionCutoff, L.spotPositionCutoff + ROW)].map((v) => +v.toFixed(4))).toEqual([1, 2, -8, 9]);
    expect(d[L.spotColor]).toBe(3);
    expect(d[L.spotDirectionDecay + 3]).toBe(2);
    // smoothstep(-2, -1.5, dot) = 1 para todo dot em [-1, 1]
    expect([d[L.spotCone], d[L.spotCone + 1]]).toEqual([-2, -1.5]);
  });

  it('os spots vêm antes dos pontos; intensidade 0 não ocupa slot nem recusa', () => {
    const spot = new SpotLight(0xffffff, 5);
    const flash = new PointLight(0xffffff, 0);
    const ember = new PointLight(0xffffff, 7);
    const d = run(new Scene().add(flash, spot, ember) as Scene);
    expect(lightsRefusal()).toBeNull();
    expect(count(d)).toBe(2);
    expect(d[L.spotColor]).toBe(5);
    expect(d[L.spotColor + ROW]).toBe(7);
  });

  it('spots + pontos acima dos 8 slots recusa (o three desenharia todos)', () => {
    const scene = new Scene();
    for (let i = 0; i < MAX_SPOT_LIGHTS; i++) scene.add(new SpotLight());
    scene.add(new PointLight());
    run(scene);
    expect(lightsRefusal()).toBe('lights:punctualCount');
  });

  it('o WGSL do bloco é o de antes', () => {
    expect(createHash('sha256').update(new LightsBlock(fakeDevice()).wgsl).digest('hex')).toBe(LIGHTS_WGSL_BEFORE);
  });
});
