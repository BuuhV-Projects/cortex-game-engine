/**
 * Curva do sistema de horário (SPEC-0796), pura: keyframes, volta da meia-noite e troca sol/lua no horizonte.
 */
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIME_OF_DAY_KEYFRAMES,
  HORIZON_FADE_ELEVATION,
  SUNRISE_HOUR,
  createTimeOfDayCurve,
  horizonFade,
  type TimeOfDayKeyframe,
  type TimeOfDaySample,
} from '../../src/scene/timeOfDayCurve.js';

const rgb = (hex: number): number[] => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((c) => c / 255);
const NOON = DEFAULT_TIME_OF_DAY_KEYFRAMES.find((k) => k.hour === 12)!;

/** Keyframe mínimo com todos os valores derivados de `v`. */
function key(hour: number, v: number, extra: Partial<TimeOfDayKeyframe> = {}): TimeOfDayKeyframe {
  return {
    hour, lightColor: 0xffffff, lightIntensity: v, skyColor: 0x000000, groundColor: 0x000000, hemisphereIntensity: v,
    fogColor: 0x808080, fogNear: v, fogFar: v, exposure: v, environmentIntensity: v, backgroundIntensity: v, ...extra,
  };
}

function flat(s: TimeOfDaySample): number[] {
  return [
    s.hemisphereIntensity, s.ambientScale, s.fogNear, s.fogFar, s.exposure, s.environmentIntensity, s.backgroundIntensity, s.heightFogDensity,
    ...s.lightColor, ...s.skyColor, ...s.groundColor, ...s.fogColor, ...s.heightFogColor,
  ];
}

describe('createTimeOfDayCurve — keyframes', () => {
  it('na hora exata de um keyframe devolve os valores dele', () => {
    const s = createTimeOfDayCurve().sample(12);
    expect(s.body).toBe('sun');
    expect(s.exposure).toBe(NOON.exposure);
    expect(s.fogNear).toBe(NOON.fogNear);
    expect(s.fogFar).toBe(NOON.fogFar);
    expect(s.environmentIntensity).toBe(NOON.environmentIntensity);
    expect(s.lightIntensity).toBeCloseTo(NOON.lightIntensity); // ao meio-dia o sol está alto: sem apagamento
    expect(s.lightColor).toEqual(rgb(NOON.lightColor));
    expect(s.skyColor).toEqual(rgb(NOON.skyColor));
    expect(s.heightFogDensity).toBe(NOON.heightFogDensity);
    expect(s.ambientScale).toBe(NOON.ambientScale);
    expect(createTimeOfDayCurve([key(12, 1)]).sample(12).ambientScale).toBe(1); // sem o campo: ambiente do jogo
  });

  it('a ordem dos keyframes não importa e a hora dá a volta (36h = 12h, −12h = 12h)', () => {
    const shuffled = createTimeOfDayCurve([...DEFAULT_TIME_OF_DAY_KEYFRAMES].reverse());
    const ordered = createTimeOfDayCurve();
    expect(flat(shuffled.sample(15.3))).toEqual(flat(ordered.sample(15.3)));
    expect(flat(ordered.sample(36))).toEqual(flat(ordered.sample(12)));
    expect(flat(ordered.sample(-12))).toEqual(flat(ordered.sample(12)));
  });

  it('interpola suave: no meio do caminho fica no meio, perto da ponta fica perto da ponta', () => {
    const curve = createTimeOfDayCurve([key(10, 0), key(14, 1)]);
    expect(curve.sample(12).exposure).toBeCloseTo(0.5);
    expect(curve.sample(10.04).exposure).toBeLessThan(0.01); // derivada zero no keyframe
  });

  it('a volta da meia-noite é contínua (último keyframe do dia liga no primeiro)', () => {
    const curve = createTimeOfDayCurve();
    const before = flat(curve.sample(23.9999));
    const after = flat(curve.sample(0.0001));
    before.forEach((v, i) => expect(v).toBeCloseTo(after[i]!, 2));
    // 0h fica entre a noite (22h) e a madrugada (3h)
    const night = DEFAULT_TIME_OF_DAY_KEYFRAMES.find((k) => k.hour === 22)!;
    const dawn = DEFAULT_TIME_OF_DAY_KEYFRAMES.find((k) => k.hour === 3)!;
    const midnight = curve.sample(0).exposure;
    expect(midnight).toBeLessThan(Math.max(night.exposure, dawn.exposure));
    expect(midnight).toBeGreaterThan(Math.min(night.exposure, dawn.exposure));
  });

  it('um keyframe só = valores constantes o dia todo', () => {
    const curve = createTimeOfDayCurve([key(5, 0.7)]);
    expect(curve.sample(1).exposure).toBe(0.7);
    expect(curve.sample(17).fogFar).toBe(0.7);
  });

  it('opcionais ausentes: neblina de altura 0 com a cor da neblina linear, raios 0', () => {
    const s = createTimeOfDayCurve([key(0, 1)]).sample(12);
    expect(s.heightFogDensity).toBe(0);
    expect(s.heightFogColor).toEqual(rgb(0x808080));
    expect(s.shaftsIntensity).toBe(0);
  });

  it('sem keyframes, falha cedo', () => {
    expect(() => createTimeOfDayCurve([])).toThrow(/keyframe/);
  });

  it('reusa o `out` dado (sem alocar por quadro)', () => {
    const curve = createTimeOfDayCurve();
    const out = curve.sample(1);
    expect(curve.sample(13, out)).toBe(out);
    expect(out.hour).toBe(13);
  });
});

describe('createTimeOfDayCurve — sol e lua na mesma luz', () => {
  it('sol alto ao meio-dia, lua alta à meia-noite', () => {
    const curve = createTimeOfDayCurve();
    const noon = curve.sample(12);
    expect(noon.body).toBe('sun');
    expect(noon.lightDirection[1]).toBeGreaterThan(0.8);
    const midnight = curve.sample(0);
    expect(midnight.body).toBe('moon');
    expect(midnight.lightDirection[1]).toBeGreaterThan(0.8);
    expect(Math.hypot(...midnight.lightDirection)).toBeCloseTo(1);
  });

  it('no horizonte a luz e os raios apagam', () => {
    const s = createTimeOfDayCurve().sample(SUNRISE_HOUR);
    expect(s.lightDirection[1]).toBeCloseTo(0);
    expect(s.lightIntensity).toBeCloseTo(0);
    expect(s.shaftsIntensity).toBeCloseTo(0);
    expect(horizonFade(0)).toBe(0);
    expect(horizonFade(HORIZON_FADE_ELEVATION)).toBe(1);
  });

  it('a troca sol/lua não salta de direção com intensidade alta', () => {
    const curve = createTimeOfDayCurve();
    const step = 0.01;
    const maxStepAngle = 0.05; // um passo de 0,01 h anda ~0,003 rad; mais que isso é a troca de astro
    const dark = 0.01; // < 1% do sol do meio-dia (3,2)
    let prev = curve.sample(0);
    let swaps = 0;
    for (let h = step; h <= 24; h += step) {
      const cur = curve.sample(h);
      const dot = prev.lightDirection.reduce((acc, v, i) => acc + v * cur.lightDirection[i]!, 0);
      if (Math.acos(Math.min(1, dot)) > maxStepAngle) {
        swaps++;
        expect(prev.lightIntensity).toBeLessThan(dark);
        expect(cur.lightIntensity).toBeLessThan(dark);
      }
      prev = { ...cur, lightDirection: [...cur.lightDirection] };
    }
    expect(swaps).toBe(2); // nascer e pôr
  });

  it('azimute gira a trajetória em torno de Y', () => {
    const quarterTurn = Math.PI / 2;
    const east = createTimeOfDayCurve(undefined, { tilt: 0, azimuth: 0 }).sample(SUNRISE_HOUR + 0.5).lightDirection;
    const turned = createTimeOfDayCurve(undefined, { tilt: 0, azimuth: quarterTurn }).sample(SUNRISE_HOUR + 0.5).lightDirection;
    expect(east[0]).toBeGreaterThan(0.9);
    expect(turned[2]).toBeLessThan(-0.9);
    expect(turned[1]).toBeCloseTo(east[1]);
  });
});
