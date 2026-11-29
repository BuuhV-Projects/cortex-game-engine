/**
 * SPEC-0779 — analógico direito gira a câmera de 1ª pessoa (yaw/pitch ∝ dt,
 * pitch preso, pausado não gira) e `setLook` expõe o giro ao jogo.
 */

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Entity } from '../../src/ecs/Entity.js';
import { TransformComponent } from '../../src/components/TransformComponent.js';
import { CharacterBodyComponent } from '../../src/components/CharacterBodyComponent.js';
import { FirstPersonCameraSystem } from '../../src/systems/FirstPersonCameraSystem.js';

const LOOK_SPEED = 2;
const DT_MS = 500;
const DT_S = DT_MS / 1000;
const PITCH_LIMIT = Math.PI / 2 - 0.08;

const noKeys = { isKeyDown: () => false, getMouseDelta: () => ({ x: 0, y: 0 }) };
const canvas = { addEventListener() {}, removeEventListener() {} };

/** Ações falsas: `stick.x` = lookLeft/lookRight, `stick.y` = lookUp/lookDown. */
function fakeActions(stick: { x: number; y: number }) {
  return {
    axis: (neg: string) => (neg === 'lookLeft' ? stick.x : neg === 'lookUp' ? stick.y : 0),
    pressed: () => false,
    consume() {},
  };
}

function setup(stick: { x: number; y: number }, paused = false) {
  const sys = new FirstPersonCameraSystem(
    new THREE.PerspectiveCamera(),
    noKeys as never,
    canvas as unknown as HTMLElement,
    { lookSpeed: LOOK_SPEED, actions: fakeActions(stick) as never, pauseWhen: () => paused },
  );
  const player = new Entity();
  player.addComponent(new TransformComponent());
  player.addComponent(new CharacterBodyComponent());
  return { sys, player };
}

describe('FirstPersonCameraSystem — analógico direito (SPEC-0779)', () => {
  it('stick para a direita gira para a direita (yaw cai) proporcional a dt', () => {
    const { sys, player } = setup({ x: 1, y: 0 });
    sys.update([player], DT_MS);
    expect(sys.yaw).toBeCloseTo(-LOOK_SPEED * DT_S);
    sys.update([player], DT_MS / 2);
    expect(sys.yaw).toBeCloseTo(-LOOK_SPEED * DT_S * 1.5);
    expect(player.getComponent(TransformComponent)!.rotationY).toBeCloseTo(sys.yaw);
  });

  it('empurrar para cima olha para cima (pitch sobe)', () => {
    const { sys, player } = setup({ x: 0, y: -0.5 });
    sys.update([player], DT_MS);
    expect(sys.pitch).toBeCloseTo(0.5 * LOOK_SPEED * DT_S);
  });

  it('pitch fica preso ao limite', () => {
    const { sys, player } = setup({ x: 0, y: -1 });
    for (let i = 0; i < 10; i++) sys.update([player], DT_MS);
    expect(sys.pitch).toBeCloseTo(PITCH_LIMIT);
  });

  it('pausado não gira', () => {
    const { sys, player } = setup({ x: 1, y: 1 }, true);
    sys.update([player], DT_MS);
    expect(sys.yaw).toBe(0);
    expect(sys.pitch).toBe(0);
  });

  it('setLook atualiza o giro e prende o pitch', () => {
    const { sys } = setup({ x: 0, y: 0 });
    sys.setLook(1.2, 0.3);
    expect(sys.yaw).toBe(1.2);
    expect(sys.pitch).toBe(0.3);
    sys.setLook(-0.5, Math.PI);
    expect(sys.pitch).toBeCloseTo(PITCH_LIMIT);
    sys.setLook(0, -Math.PI);
    expect(sys.pitch).toBeCloseTo(-PITCH_LIMIT);
  });
});
