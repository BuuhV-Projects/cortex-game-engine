/**
 * Aplicador do sistema de horário (SPEC-0796): ciclo, hora travada, o que escreve e o que NUNCA troca
 * (tipo de `scene.fog`, `environment`). No host nativo falso: hemisfério com o preenchimento ambiente
 * reaplicado e exposição pelo composite do host; sem `TimeOfDay`, o `LightsBlock` é o de antes.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Color, DirectionalLight, Fog, FogExp2, PerspectiveCamera, SRGBColorSpace, Scene as ThreeScene, Texture } from 'three';
import { setupOutdoorLighting } from '../../src/scene/OutdoorLighting.js';
import { DEFAULT_TIME_OF_DAY_CYCLE_SECONDS, TimeOfDay } from '../../src/scene/TimeOfDay.js';
import { DEFAULT_TIME_OF_DAY_KEYFRAMES } from '../../src/scene/timeOfDayCurve.js';
import { resetNativePostFX } from '../../src/core/nativePostFX.js';
import { setNativeRendererDefault } from '../../src/render/native/NativeRenderer.js';
import { LIGHTS_LAYOUT as L, LightsBlock } from '../../src/render/native/frame/lights.js';
import type { Scene } from '../../src/core/Scene.js';
import type { Renderer } from '../../src/core/Renderer.js';

type HostGlobals = { __cortexBloom?: unknown; __cortexSceneHdr?: unknown };
const g = globalThis as HostGlobals;
const NOON = DEFAULT_TIME_OF_DAY_KEYFRAMES.find((k) => k.hour === 12)!;
const DAWN_NIGHT = DEFAULT_TIME_OF_DAY_KEYFRAMES.find((k) => k.hour === 3)!;
/** Ambiente do preset "verão" do `setupOutdoorLighting`. */
const PRESET_AMBIENT = 0.18;

function harness(): { three: ThreeScene; scene: Scene; renderer: Renderer } {
  const three = new ThreeScene();
  const scene = { add: (o: unknown) => three.add(o as never), getThreeScene: () => three } as unknown as Scene;
  const renderer = { threeRenderer: { toneMapping: 0, toneMappingExposure: 1, shadowMap: { enabled: false, type: 0 } } } as unknown as Renderer;
  return { three, scene, renderer };
}

function lit(): ReturnType<typeof harness> & { lighting: ReturnType<typeof setupOutdoorLighting> } {
  const h = harness();
  return { ...h, lighting: setupOutdoorLighting(h.renderer, h.scene, { shadows: false }) };
}

function fakeHost(): ReturnType<typeof vi.fn> {
  const bloom = vi.fn();
  g.__cortexBloom = bloom;
  g.__cortexSceneHdr = vi.fn();
  setNativeRendererDefault(true);
  return bloom;
}

afterEach(() => {
  resetNativePostFX();
  delete g.__cortexBloom;
  delete g.__cortexSceneHdr;
  setNativeRendererDefault(false);
});

describe('TimeOfDay — modo', () => {
  it('ciclo padrão de 180 s passa as 24 h', () => {
    const { scene, renderer, lighting } = lit();
    const time = new TimeOfDay({ lighting, scene, renderer });
    expect(time.hour).toBe(12);
    expect(time.locked).toBe(false);
    time.update(DEFAULT_TIME_OF_DAY_CYCLE_SECONDS / 4);
    expect(time.hour).toBeCloseTo(18);
    time.update(DEFAULT_TIME_OF_DAY_CYCLE_SECONDS / 4);
    expect(time.hour).toBeCloseTo(0);
    time.update(DEFAULT_TIME_OF_DAY_CYCLE_SECONDS / 2);
    expect(time.hour).toBeCloseTo(12);
  });

  it('hora travada não anda; setHour troca a trava', () => {
    const { scene, renderer, lighting } = lit();
    const time = new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 22 } });
    time.update(60);
    expect(time.hour).toBe(22);
    expect(time.sample.body).toBe('moon');
    time.setHour(12);
    time.update(60);
    expect(time.hour).toBe(12);
    expect(time.sample.body).toBe('sun');
  });

  it('cycleSeconds inválido falha cedo', () => {
    const { scene, renderer, lighting } = lit();
    expect(() => new TimeOfDay({ lighting, scene, renderer, mode: { cycleSeconds: 0 } })).toThrow(/cycleSeconds/);
  });
});

describe('TimeOfDay — o que escreve', () => {
  it('sol/lua na mesma DirectionalLight, mantendo a distância até o alvo', () => {
    const { scene, renderer, lighting } = lit();
    const { sun } = lighting;
    const distance = sun.position.distanceTo(sun.target.position);
    const time = new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 12 } });
    expect(sun.intensity).toBeCloseTo(NOON.lightIntensity);
    expect(sun.color.equals(new Color(NOON.lightColor))).toBe(true);
    expect(sun.position.distanceTo(sun.target.position)).toBeCloseTo(distance);
    expect(sun.position.y).toBeGreaterThan(0);
    time.setHour(0);
    expect(sun.position.y).toBeGreaterThan(0); // a lua também fica acima do horizonte
    expect(sun.position.distanceTo(sun.target.position)).toBeCloseTo(distance);
  });

  it('nunca troca o tipo de scene.fog nem o environment; a Fog linear recebe cor/near/far', () => {
    const { three, scene, renderer, lighting } = lit();
    const fog = new Fog(0x000000, 1, 2);
    const environment = new Texture();
    three.fog = fog;
    three.environment = environment;
    new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 12 } });
    expect(three.fog).toBe(fog);
    expect(three.environment).toBe(environment);
    expect(fog.color.equals(new Color(NOON.fogColor))).toBe(true);
    expect([fog.near, fog.far]).toEqual([NOON.fogNear, NOON.fogFar]);
    expect(three.environmentIntensity).toBe(NOON.environmentIntensity);
    expect(three.backgroundIntensity).toBe(NOON.backgroundIntensity);
  });

  it('FogExp2 ou sem neblina: fica como está', () => {
    const exp = lit();
    const fogExp = new FogExp2(0x123456, 0.01);
    exp.three.fog = fogExp;
    new TimeOfDay({ lighting: exp.lighting, scene: exp.scene, renderer: exp.renderer, mode: { lockedHour: 12 } });
    expect(exp.three.fog).toBe(fogExp);
    expect(fogExp.density).toBe(0.01);
    const none = lit();
    new TimeOfDay({ lighting: none.lighting, scene: none.scene, renderer: none.renderer, mode: { lockedHour: 12 } });
    expect(none.three.fog).toBeNull();
  });

  it('sem postfx: exposição no three; com postfx: exposição, neblina de altura e raios por ele', () => {
    const plain = lit();
    new TimeOfDay({ lighting: plain.lighting, scene: plain.scene, renderer: plain.renderer, mode: { lockedHour: 12 } });
    expect(plain.renderer.threeRenderer.toneMappingExposure).toBe(NOON.exposure);

    const withFx = lit();
    withFx.renderer.threeRenderer.toneMappingExposure = 7;
    const postfx = { setExposure: vi.fn(), setHeightFog: vi.fn(), setSunShafts: vi.fn() };
    new TimeOfDay({ ...withFx, postfx, mode: { lockedHour: 12 } });
    expect(postfx.setExposure).toHaveBeenCalledWith(NOON.exposure);
    expect(withFx.renderer.threeRenderer.toneMappingExposure).toBe(7);
    const fogArg = postfx.setHeightFog.mock.calls[0]![0] as { color: Color; density: number };
    expect(fogArg.density).toBe(NOON.heightFogDensity);
    expect(fogArg.color.equals(new Color().setHex(NOON.heightFogColor!, SRGBColorSpace))).toBe(true);
    expect(postfx.setSunShafts).toHaveBeenCalledWith({ intensity: expect.closeTo(NOON.shaftsIntensity!, 5) });
  });

  it('postfx sem os métodos novos: pula o que falta, exposição no three', () => {
    const { scene, renderer, lighting } = lit();
    expect(() => new TimeOfDay({ lighting, scene, renderer, postfx: {}, mode: { lockedHour: 12 } })).not.toThrow();
    expect(renderer.threeRenderer.toneMappingExposure).toBe(NOON.exposure);
  });

  it('ambient do jogo escalado pelo keyframe: cheio ao meio-dia, apagado de madrugada', () => {
    const { scene, renderer, lighting } = lit();
    const time = new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 3 } });
    expect(lighting.ambient.intensity).toBeCloseTo(PRESET_AMBIENT * DAWN_NIGHT.ambientScale!);
    time.setHour(12);
    expect(lighting.ambient.intensity).toBeCloseTo(PRESET_AMBIENT);
  });

  it('reusa os parciais de neblina de altura e raios (sem alocar por quadro)', () => {
    const { scene, renderer, lighting } = lit();
    const postfx = { setExposure: vi.fn(), setHeightFog: vi.fn(), setSunShafts: vi.fn() };
    const time = new TimeOfDay({ lighting, scene, renderer, postfx });
    time.update(1);
    expect(postfx.setHeightFog.mock.calls[1]![0]).toBe(postfx.setHeightFog.mock.calls[0]![0]);
    expect(postfx.setSunShafts.mock.calls[1]![0]).toBe(postfx.setSunShafts.mock.calls[0]![0]);
  });

  it('hemisfério sem preenchimento: cores e intensidade do keyframe', () => {
    const { scene, renderer, lighting } = lit();
    new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 12 } });
    expect(lighting.hemisphere.color.equals(new Color(NOON.skyColor))).toBe(true);
    expect(lighting.hemisphere.groundColor.equals(new Color(NOON.groundColor))).toBe(true);
    expect(lighting.hemisphere.intensity).toBe(NOON.hemisphereIntensity);
  });
});

describe('TimeOfDay no host nativo (renderer próprio)', () => {
  it('reaplica o preenchimento ambiente no hemisfério (cor·I + fill, intensidade 1)', () => {
    fakeHost();
    const { scene, renderer, lighting } = lit();
    const fill = lighting.hemisphere.userData['cortexAmbientFill'] as Color;
    new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 12 } });
    const sky = new Color(NOON.skyColor).multiplyScalar(NOON.hemisphereIntensity).add(fill);
    expect(lighting.hemisphere.intensity).toBe(1);
    expect(lighting.hemisphere.color.r).toBeCloseTo(sky.r);
    expect(lighting.hemisphere.color.b).toBeCloseTo(sky.b);
  });

  it('de madrugada o preenchimento ambiente também apaga (cor·I + fill·ambientScale)', () => {
    fakeHost();
    const { scene, renderer, lighting } = lit();
    const fill = (lighting.hemisphere.userData['cortexAmbientFill'] as Color).clone();
    new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 3 } });
    const k = DAWN_NIGHT.ambientScale!;
    const sky = new Color(DAWN_NIGHT.skyColor).multiplyScalar(DAWN_NIGHT.hemisphereIntensity).add(fill.clone().multiplyScalar(k));
    expect(lighting.hemisphere.color.g).toBeCloseTo(sky.g);
    // o fill guardado não é alterado: a próxima hora parte do ambiente original
    expect((lighting.hemisphere.userData['cortexAmbientFill'] as Color).equals(fill)).toBe(true);
  });

  it('sem o tone mapping do preset ligado, não liga ACES no host', () => {
    const bloom = fakeHost();
    const { scene, renderer } = harness();
    const sun = new DirectionalLight();
    new TimeOfDay({ lighting: { sun }, scene, renderer, mode: { lockedHour: 12 } });
    expect(bloom).not.toHaveBeenCalled();
    expect(renderer.threeRenderer.toneMappingExposure).toBe(NOON.exposure);
  });

  it('exposição pelo composite do host, só quando muda', () => {
    const bloom = fakeHost();
    const { scene, renderer, lighting } = lit();
    bloom.mockClear();
    const time = new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 12 } });
    expect(bloom).toHaveBeenCalledWith(expect.objectContaining({ exposure: NOON.exposure, strength: 0 }));
    bloom.mockClear();
    time.setHour(12);
    expect(bloom).not.toHaveBeenCalled();
    time.setHour(22);
    expect(bloom).toHaveBeenCalledTimes(1);
  });

  it('sem TimeOfDay o LightsBlock é o de antes; com ele, a lua ocupa o slot do sol', () => {
    fakeHost();
    const { three, scene, renderer, lighting } = lit();
    const device = { createBuffer: () => ({}), queue: { writeBuffer: () => undefined } };
    const camera = new PerspectiveCamera();
    const read = (): Float32Array => {
      three.updateMatrixWorld();
      const block = new LightsBlock(device);
      block.update(three, camera);
      return block.data.slice();
    };
    const before = read();
    // preset "verão" de sempre: sol 0xfff2cc · 3,2 em (35, 55, 25)
    const sunColor = new Color(0xfff2cc).multiplyScalar(3.2);
    expect(before[L.sunColor]).toBeCloseTo(sunColor.r);
    expect([...before.slice(L.sunPosition, L.sunPosition + 3)]).toEqual([35, 55, 25]);
    expect(renderer.threeRenderer.toneMappingExposure).toBe(0.95); // exposição do preset
    // a garantia de "sem TimeOfDay nada muda" vem de nenhum caminho existente ter sido alterado (só exports novos):
    // estes literais travam o preset para que uma mudança futura nele apareça aqui

    new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 0 } });
    const night = read();
    expect(night[L.sunColor]).toBeCloseTo(lighting.sun.color.r * lighting.sun.intensity);
    expect(night[L.sunColor]).toBeLessThan(before[L.sunColor]!);
    expect(night[L.sunPosition + 1]).toBeGreaterThan(0);
  });
});
