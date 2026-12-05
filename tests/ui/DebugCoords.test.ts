/**
 * Coordenadas no HUD de métricas (SPEC-0816): texto com posição e rumo, liga/desliga pelo F3 e pela visibilidade do
 * HUD, e a câmera do quadro registrada pelo trace.
 */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { COORDS_TOGGLE_KEY, DebugCoords, formatCoords } from '../../src/ui/DebugCoords.js';
import { lastFrameCamera, noteFrameCamera } from '../../src/core/debugCamera.js';
import type { UiLayer } from '../../src/ui/runtime/UiLayer.js';
import type { UiLabel, UiPanel } from '../../src/ui/runtime/widgets.js';

const UPDATE_MS = 250;

function fakeUi(): { ui: UiLayer; labels: UiLabel[]; panels: UiPanel[] } {
  const labels: UiLabel[] = [];
  const panels: UiPanel[] = [];
  const ui = {
    add<T>(w: T): T {
      if ((w as { text?: unknown }).text !== undefined) labels.push(w as unknown as UiLabel);
      else panels.push(w as unknown as UiPanel);
      return w;
    },
  } as unknown as UiLayer;
  return { ui, labels, panels };
}

describe('formatCoords', () => {
  it('posição com uma casa e rumo de 0° no norte (−Z)', () => {
    expect(formatCoords({ x: 65, y: 4.24, z: 150 }, { x: 0, z: -1 })).toBe('X 65.0  Y 4.2  Z 150.0  ·  0° N');
  });

  it('rumo no sentido horário visto de cima: leste +X, sul +Z, oeste −X', () => {
    expect(formatCoords({ x: 0, y: 0, z: 0 }, { x: 1, z: 0 })).toContain('90° L');
    expect(formatCoords({ x: 0, y: 0, z: 0 }, { x: 0, z: 1 })).toContain('180° S');
    expect(formatCoords({ x: 0, y: 0, z: 0 }, { x: -1, z: 0 })).toContain('270° O');
    expect(formatCoords({ x: 0, y: 0, z: 0 }, { x: 1, z: -1 })).toContain('45° NE');
  });
})

describe('DebugCoords', () => {
  it('mostra a posição e o rumo da câmera do quadro', () => {
    const { ui, labels } = fakeUi();
    const cam = new PerspectiveCamera();
    cam.position.set(-146, 8.5, 137);
    cam.lookAt(-146, 8.5, 100); // olhando para o norte
    cam.updateMatrixWorld();
    const coords = new DebugCoords(ui, () => cam);
    coords.frame(UPDATE_MS);
    expect(labels[0]!.text).toBe('X -146.0  Y 8.5  Z 137.0  ·  0° N');
  });

  it(`${COORDS_TOGGLE_KEY} esconde e mostra; o HUD escondido também esconde`, () => {
    const { ui, labels, panels } = fakeUi();
    const coords = new DebugCoords(ui, () => null);
    coords.setEnabled(false);
    expect(coords.isEnabled).toBe(false);
    expect(labels[0]!.visible).toBe(false);
    expect(panels[0]!.visible).toBe(false);
    coords.setEnabled(true);
    expect(labels[0]!.visible).toBe(true);
    coords.setHudVisible(false);
    expect(labels[0]!.visible).toBe(false);
  });

  it('o trace registra a câmera do quadro para o painel', () => {
    const cam = new PerspectiveCamera();
    noteFrameCamera(cam);
    expect(lastFrameCamera()).toBe(cam);
  });
});
