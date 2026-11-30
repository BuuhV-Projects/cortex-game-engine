/**
 * SPEC-0788 — corrida na câmera de 1ª pessoa: opt-in por `sprintSpeed`; toque liga até parar de andar, segurar
 * também corre; sem a opção, nada muda.
 */

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Entity } from '../../src/ecs/Entity.js';
import { TransformComponent } from '../../src/components/TransformComponent.js';
import { CharacterBodyComponent } from '../../src/components/CharacterBodyComponent.js';
import { FirstPersonCameraSystem } from '../../src/systems/FirstPersonCameraSystem.js';

const WALK = 5;
const SPRINT = 8;
const DT_MS = 100;
const DT_S = DT_MS / 1000;

const noKeys = { isKeyDown: () => false, getMouseDelta: () => ({ x: 0, y: 0 }) };
const canvas = { addEventListener() {}, removeEventListener() {} };

/** Ações falsas: `state.forward` empurra para a frente; `sprintPressed`/`sprintDown` controlam a ação `sprint`. */
function fakeActions(state: { forward: number; sprintPressed: boolean; sprintDown: boolean }) {
  return {
    axis: (neg: string) => (neg === 'moveBack' ? state.forward : 0),
    pressed: (id: string) => id === 'sprint' && state.sprintPressed,
    isDown: (id: string) => id === 'sprint' && state.sprintDown,
    consume() {},
  };
}

function setup(sprintSpeed?: number) {
  const state = { forward: 1, sprintPressed: false, sprintDown: false, paused: false };
  const sys = new FirstPersonCameraSystem(new THREE.PerspectiveCamera(), noKeys as never, canvas as unknown as HTMLElement,
    { moveSpeed: WALK, sprintSpeed, actions: fakeActions(state) as never, pauseWhen: () => state.paused });
  const player = new Entity();
  const t = new TransformComponent();
  player.addComponent(t);
  player.addComponent(new CharacterBodyComponent());
  /** Distância andada num quadro. */
  const step = (): number => {
    const z0 = t.z;
    sys.update([player], DT_MS);
    return Math.abs(t.z - z0);
  };
  return { sys, state, step };
}

describe('FirstPersonCameraSystem — corrida (SPEC-0788)', () => {
  it('sem sprintSpeed, apertar sprint não muda a velocidade', () => {
    const { sys, state, step } = setup();
    state.sprintPressed = true;
    state.sprintDown = true;
    expect(step()).toBeCloseTo(WALK * DT_S);
    expect(sys.sprinting).toBe(false);
  });

  it('um toque liga a corrida, que continua sem segurar enquanto anda', () => {
    const { sys, state, step } = setup(SPRINT);
    state.sprintPressed = true;
    expect(step()).toBeCloseTo(SPRINT * DT_S);
    state.sprintPressed = false;
    expect(step()).toBeCloseTo(SPRINT * DT_S);
    expect(sys.sprinting).toBe(true);
  });

  it('parar de andar desliga; voltar a andar sem novo toque é caminhada', () => {
    const { sys, state, step } = setup(SPRINT);
    state.sprintPressed = true;
    step();
    state.sprintPressed = false;
    state.forward = 0;
    step();
    expect(sys.sprinting).toBe(false);
    state.forward = 1;
    expect(step()).toBeCloseTo(WALK * DT_S);
  });

  it('segurar a ação corre mesmo sem o toque', () => {
    const { state, step } = setup(SPRINT);
    state.sprintDown = true;
    expect(step()).toBeCloseTo(SPRINT * DT_S);
  });

  it('toque no mesmo quadro sem movimento não arma a corrida', () => {
    const { sys, state, step } = setup(SPRINT);
    state.forward = 0;
    state.sprintPressed = true;
    step();
    expect(sys.sprinting).toBe(false);
    state.forward = 1;
    state.sprintPressed = false;
    expect(step()).toBeCloseTo(WALK * DT_S);
  });

  it('pausado não corre e a corrida não volta sozinha ao despausar', () => {
    const { sys, state, step } = setup(SPRINT);
    state.sprintPressed = true;
    step();
    state.sprintPressed = false;
    state.paused = true;
    step();
    expect(sys.sprinting).toBe(false);
    state.paused = false;
    expect(step()).toBeCloseTo(WALK * DT_S);
  });
});
