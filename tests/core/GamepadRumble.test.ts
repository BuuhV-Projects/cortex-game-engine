/** Vibração do controle no GamepadManager (SPEC-0824), com controle simulado. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GamepadManager } from '../../src/core/GamepadManager.js';

describe('GamepadManager.rumble', () => {
  const playEffect = vi.fn(async () => 'complete');
  const reset = vi.fn(async () => 'complete');
  let pads: unknown[];
  let manager: GamepadManager;

  beforeEach(() => {
    playEffect.mockClear();
    reset.mockClear();
    pads = [null, { index: 1, vibrationActuator: { playEffect, reset } }];
    vi.stubGlobal('navigator', { getGamepads: () => pads });
    manager = new GamepadManager();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('entrega motores e duração ao controle do slot pedido', () => {
    expect(manager.rumble(1, { strong: 0.8, weak: 0.25, durationMs: 200 })).toBe(true);
    expect(playEffect).toHaveBeenCalledExactlyOnceWith('dual-rumble', {
      startDelay: 0, duration: 200, strongMagnitude: 0.8, weakMagnitude: 0.25,
    });
  });

  it('motor omitido fica parado', () => {
    manager.rumble(1, { weak: 0.5, durationMs: 50 });
    expect(playEffect).toHaveBeenCalledWith('dual-rumble', expect.objectContaining({ strongMagnitude: 0, weakMagnitude: 0.5 }));
  });

  it.each([
    [{ strong: 3, weak: -1, durationMs: 60_000 }, { strongMagnitude: 1, weakMagnitude: 0, duration: 5000 }],
    [{ strong: NaN, weak: Infinity, durationMs: -5 }, { strongMagnitude: 0, weakMagnitude: 0, duration: 0 }],
  ])('prende valores fora da faixa: %o', (request, sent) => {
    manager.rumble(1, request);
    expect(playEffect).toHaveBeenCalledWith('dual-rumble', expect.objectContaining(sent));
  });

  it('para na hora', () => {
    manager.stopRumble(1);
    expect(reset).toHaveBeenCalledOnce();
  });

  it('sem controle, sem motor ou sem Gamepad API, não faz nada', () => {
    const request = { strong: 1, durationMs: 100 };
    expect(manager.rumble(0, request)).toBe(false);
    expect(manager.rumble(-1, request)).toBe(false);
    pads = [{ index: 0, vibrationActuator: null }, { index: 1 }];
    expect(manager.rumble(0, request)).toBe(false);
    expect(manager.rumble(1, request)).toBe(false);
    expect(() => manager.stopRumble(1)).not.toThrow();
    vi.stubGlobal('navigator', {});
    expect(manager.rumble(1, request)).toBe(false);
  });

  it('janela sem foco não vibra', () => {
    vi.stubGlobal('document', { hasFocus: () => false });
    expect(manager.rumble(1, { strong: 1, durationMs: 100 })).toBe(false);
    expect(playEffect).not.toHaveBeenCalled();
  });

  it('recusa do navegador não vira erro solto', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    playEffect.mockRejectedValueOnce(new Error('preempted'));
    manager.rumble(1, { strong: 1, durationMs: 100 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });
});
