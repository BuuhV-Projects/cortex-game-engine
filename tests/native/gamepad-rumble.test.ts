/** vibrationActuator no host nativo (SPEC-0824): a forma do browser sobre __cortexInput.rumble. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installInputBridge } from '../../native/js/src/shims/input-bridge.js';
import { GamepadManager } from '../../src/core/GamepadManager.js';

describe('vibração no host nativo', () => {
  const rumble = vi.fn(() => true);
  const pads = (): Gamepad[] => navigator.getGamepads() as Gamepad[];

  beforeEach(() => {
    rumble.mockReset().mockReturnValue(true);
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('__cortexDispatchInput', undefined);
    // O host monta snapshots novos a cada leitura.
    vi.stubGlobal('__cortexInput', { getGamepads: () => [{ index: 0 }, { index: 1 }], rumble });
    installInputBridge();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('o GamepadManager vibra o controle certo pelo caminho do browser', () => {
    const manager = new GamepadManager();
    expect(manager.rumble(1, { strong: 0.7, weak: 0.2, durationMs: 150 })).toBe(true);
    expect(rumble).toHaveBeenLastCalledWith(1, 0.7, 0.2, 150);
    manager.stopRumble(1);
    expect(rumble).toHaveBeenLastCalledWith(1, 0, 0, 0);
  });

  it('reaproveita o atuador entre quadros', () => {
    expect(pads()[0]!.vibrationActuator).toBe(pads()[0]!.vibrationActuator);
    expect(pads()[0]!.vibrationActuator).not.toBe(pads()[1]!.vibrationActuator);
  });

  it('recusa como o browser: controle sem motor e efeito desconhecido', async () => {
    rumble.mockReturnValue(false);
    const actuator = pads()[0]!.vibrationActuator!;
    await expect(actuator.playEffect('dual-rumble', { duration: 10 })).rejects.toThrow('não vibra');
    await expect(actuator.playEffect('trigger-rumble', { duration: 10 })).rejects.toThrow('não suportado');
  });
});
