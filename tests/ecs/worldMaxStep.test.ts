/**
 * Passo máximo do `World` (ADR-0832, SPEC-0833): um quadro longo vira vários passos curtos, e a simulação deixa de
 * depender do fps. Desligado por padrão: sem a opção, o `tick` é o de antes.
 */
import { describe, it, expect } from 'vitest';
import { World } from '../../src/ecs/World.js';
import { System } from '../../src/ecs/System.js';
import type { Entity } from '../../src/ecs/Entity.js';
import { TransformComponent } from '../../src/components/TransformComponent.js';
import { Collider2DComponent } from '../../src/components/Collider2DComponent.js';
import { PlatformerBodyComponent } from '../../src/components/PlatformerBodyComponent.js';
import { PlatformerPhysicsSystem } from '../../src/systems/PlatformerPhysicsSystem.js';

const SIXTY_HZ_MS = 1000 / 60;
/** O coelho do Backstitch: 20 cm, pulo de 2,42 m/s, gravidade 9,8, queda até 4 m/s. */
const RABBIT = { halfWidth: 0.06, halfHeight: 0.1, moveSpeed: 0.7, jumpSpeed: 2.42, gravity: 9.8, maxFall: 4 };
const FLOOR_TOP = 0;
/** Altura dos pés (m) de onde a queda, em quadros de 100 ms, salta por cima de uma tábua em 1 m. */
const LEDGE_DROP_FROM = 2.43;

class Recorder extends System {
  static override requiredComponents = [];
  readonly steps: number[] = [];
  override update(_entities: unknown[], deltaTime: number): void {
    this.steps.push(deltaTime);
  }
}

function recorded(maxStepMs: number | undefined, frames: number[]): number[] {
  const world = new World();
  if (maxStepMs !== undefined) world.maxStepMs = maxStepMs;
  const recorder = new Recorder();
  world.addSystem(recorder);
  for (const dt of frames) world.tick(dt);
  return recorder.steps;
}

function stage(maxStepMs: number) {
  const world = new World();
  world.maxStepMs = maxStepMs;
  world.addSystem(new PlatformerPhysicsSystem());
  const floor = world.createEntity();
  floor.addComponent(new TransformComponent(0, FLOOR_TOP - 0.5, 0));
  floor.addComponent(new Collider2DComponent(50, 0.5, true));
  const rabbit = world.createEntity();
  const t = new TransformComponent(0, FLOOR_TOP + RABBIT.halfHeight, 0);
  const body = new PlatformerBodyComponent(RABBIT.moveSpeed, RABBIT.jumpSpeed, RABBIT.gravity, RABBIT.maxFall);
  rabbit.addComponent(t);
  rabbit.addComponent(new Collider2DComponent(RABBIT.halfWidth, RABBIT.halfHeight));
  rabbit.addComponent(body);
  return { world, t, body };
}

/** Guarda a maior altura do corpo, passo a passo (depois da física, que tem prioridade 5). */
class Peak extends System {
  static override requiredComponents = [PlatformerBodyComponent];
  override priority = 6;
  top = -Infinity;
  override update(entities: Entity[]): void {
    for (const e of entities) this.top = Math.max(this.top, e.getComponent(TransformComponent)!.y);
  }
}

/** Altura (m) do pulo parado, com o jogo a `fps` quadros por segundo. */
function jumpHeight(fps: number, maxStepMs: number): number {
  const { world, body } = stage(maxStepMs);
  const peak = new Peak();
  world.addSystem(peak);
  world.tick(1000 / fps); // assenta no chão
  body.jumpQueued = true;
  for (let i = 0; i < fps; i++) world.tick(1000 / fps);
  return peak.top - (FLOOR_TOP + RABBIT.halfHeight);
}

describe('World.maxStepMs', () => {
  it('desligado por padrão: cada tick entrega o quadro inteiro, como antes', () => {
    const frames = [16, 100, 0, 33.4, -5, 250];
    expect(new World().maxStepMs).toBe(Infinity);
    expect(recorded(undefined, frames)).toEqual(frames);
    for (const off of [Infinity, 0, -1, NaN]) expect(recorded(off, frames)).toEqual(frames);
  });

  it('quadro até o passo máximo roda um passo só, com o dt recebido', () => {
    expect(recorded(SIXTY_HZ_MS, [5, SIXTY_HZ_MS, 0, -3])).toEqual([5, SIXTY_HZ_MS, 0, -3]);
  });

  it('quadro longo vira passos iguais que somam o quadro', () => {
    const steps = recorded(SIXTY_HZ_MS, [100]);
    expect(steps).toHaveLength(6);
    expect(new Set(steps).size).toBe(1);
    expect(steps.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 9);
    expect(recorded(SIXTY_HZ_MS, [40])).toEqual([40 / 3, 40 / 3, 40 / 3]);
  });

  it('acima de 8 passos o resto do quadro é descartado', () => {
    const steps = recorded(10, [500]);
    expect(steps).toHaveLength(8);
    expect(steps.every((s) => s === 10)).toBe(true);
  });

  it('sistema pausado no meio do quadro para nos passos seguintes', () => {
    const world = new World();
    world.maxStepMs = 10;
    const recorder = new Recorder();
    recorder.pauseWhen = () => recorder.steps.length >= 2;
    world.addSystem(recorder);
    world.tick(50);
    expect(recorder.steps).toEqual([10, 10]);
  });

  it('sem a opção, o pulo do platformer encolhe com o fps (o defeito)', () => {
    expect(jumpHeight(60, Infinity)).toBeGreaterThan(0.27);
    expect(jumpHeight(15, Infinity)).toBeLessThan(0.23);
    expect(jumpHeight(10, Infinity)).toBeLessThan(0.2);
  });

  it.each([10, 15, 20, 30])('com o passo máximo em 1/60 s, o pulo a %i fps sobe o mesmo que a 60', (fps) => {
    expect(jumpHeight(fps, SIXTY_HZ_MS)).toBeCloseTo(jumpHeight(60, SIXTY_HZ_MS), 2);
  });

  it('queda a 10 fps atravessa plataforma de mão única sem a opção e pousa nela com a opção', () => {
    const land = (maxStepMs: number): number => {
      const { world, t } = stage(maxStepMs);
      const ledge = world.createEntity();
      // tábua fina de mão única, 1 m acima do chão. Dessa altura, a 10 fps, os pés passam de 1,05 m para 0,65 m
      // num quadro só: nunca ficam dentro da tábua
      ledge.addComponent(new TransformComponent(0, 1 - 0.01, 0));
      ledge.addComponent(new Collider2DComponent(1, 0.01, true, true));
      t.y = LEDGE_DROP_FROM + RABBIT.halfHeight;
      for (let i = 0; i < 30; i++) world.tick(100);
      return t.y - RABBIT.halfHeight;
    };
    expect(land(Infinity)).toBeCloseTo(FLOOR_TOP, 3);
    expect(land(SIXTY_HZ_MS)).toBeCloseTo(1, 3);
  });
});
