/**
 * Horário travado e neblina tardia (SPEC-0804): o editor tira a `Fog` da cena enquanto está ativo; a hora travada
 * aplica a neblina quando ela aparece.
 */
import { describe, expect, it } from 'vitest';
import { Color, Fog, FogExp2, Scene as ThreeScene } from 'three';
import { setupOutdoorLighting } from '../../src/scene/OutdoorLighting.js';
import { TimeOfDay } from '../../src/scene/TimeOfDay.js';
import { DEFAULT_TIME_OF_DAY_KEYFRAMES } from '../../src/scene/timeOfDayCurve.js';
import type { Scene } from '../../src/core/Scene.js';
import type { Renderer } from '../../src/core/Renderer.js';

const NOON = DEFAULT_TIME_OF_DAY_KEYFRAMES.find((k) => k.hour === 12)!;
const FRAME = 1 / 60;

function lockedAtNoon(fog: ThreeScene['fog']): { three: ThreeScene; time: TimeOfDay } {
  const three = new ThreeScene();
  three.fog = fog;
  const scene = { add: (o: unknown) => three.add(o as never), getThreeScene: () => three } as unknown as Scene;
  const renderer = { threeRenderer: { toneMapping: 0, toneMappingExposure: 1, shadowMap: { enabled: false, type: 0 } } } as unknown as Renderer;
  const lighting = setupOutdoorLighting(renderer, scene, { shadows: false });
  return { three, time: new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 12 } }) };
}

describe('TimeOfDay travado: neblina que aparece depois', () => {
  it('a Fog criada depois do construtor recebe cor/near/far no update seguinte', () => {
    const { three, time } = lockedAtNoon(null);
    time.update(FRAME);
    expect(three.fog).toBeNull();
    const fog = new Fog(0x000000, 1, 2);
    three.fog = fog;
    time.update(FRAME);
    expect(three.fog).toBe(fog);
    expect(fog.color.equals(new Color(NOON.fogColor))).toBe(true);
    expect([fog.near, fog.far]).toEqual([NOON.fogNear, NOON.fogFar]);
  });

  it('com a Fog desde o início, o update travado não reescreve nada', () => {
    const fog = new Fog(0x000000, 1, 2);
    const { time } = lockedAtNoon(fog);
    expect([fog.near, fog.far]).toEqual([NOON.fogNear, NOON.fogFar]);
    fog.near = 7;
    time.update(FRAME);
    expect(fog.near).toBe(7);
  });

  it('FogExp2 segue intocada', () => {
    const fogExp = new FogExp2(0x123456, 0.01);
    const { three, time } = lockedAtNoon(fogExp);
    time.update(FRAME);
    expect(three.fog).toBe(fogExp);
    expect(fogExp.density).toBe(0.01);
    expect(fogExp.color.getHex()).toBe(0x123456);
  });
});
