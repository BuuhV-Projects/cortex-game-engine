/**
 * GamepadManager — rastreia estado de até 4 gamepads via Gamepad API
 * do browser, emitindo eventos customizados via EventTarget.
 *
 * Diferente do `InputManager` (event-driven), gamepad é **polled**: o
 * chamador deve invocar `poll()` uma vez por frame (tipicamente do
 * `GameLoop.onUpdate`). O polling lê `navigator.getGamepads()`, atualiza
 * o estado interno e emite eventos de transição (`button:down`, `button:up`,
 * `gamepad:connect`, `gamepad:disconnect`).
 *
 * Sem dependências de Three.js ou ECS. Em ambientes sem `navigator`
 * (Node.js), `poll()` é no-op silencioso.
 *
 * Referência: ADR-0023 (Split-screen e gamepad no engine).
 */

// ─── Tipos públicos ────────────────────────────────────────────────────────────

/**
 * Snapshot do estado de um gamepad em um determinado momento.
 * Retornado por `getGamepad()`. Os arrays são cópias — mutar não afeta o
 * estado interno.
 */
export interface GamepadState {
  /** Índice do slot (0..3). */
  index: number;
  /** Identificador do dispositivo (vendor/product). */
  id: string;
  /** `true` enquanto o dispositivo estiver conectado. */
  connected: boolean;
  /** Estado de cada botão (`true` = pressionado). */
  buttons: boolean[];
  /** Valor analógico de cada botão (0..1) — útil pros gatilhos LT/RT. */
  values: number[];
  /** Valor de cada eixo já com deadzone aplicada (-1.0 .. 1.0). */
  axes: number[];
}

/** Detalhe transportado por `gamepad:connect` e `gamepad:disconnect`. */
export interface GamepadConnectionEventDetail {
  /** Índice do slot (0..3). */
  index: number;
  /** Identificador do dispositivo. */
  id: string;
}

/** Detalhe transportado por `button:down` e `button:up`. */
export interface GamepadButtonEventDetail {
  /** Índice do gamepad (0..3). */
  gamepadIndex: number;
  /** Índice do botão. Layout padrão: 0=A/X, 1=B/O, 2=X/□, 3=Y/△, etc. */
  button: number;
}

export interface GamepadManagerOptions {
  /**
   * Magnitude mínima do eixo para que o valor seja reportado por
   * `getAxis()`. Valores abaixo do limiar viram 0.
   * @default 0.15
   */
  deadzone?: number;
}

/** Vibração pedida em {@link GamepadManager.rumble}. */
export interface GamepadRumble {
  /** Motor grave (esquerdo), 0..1: impactos e peso. Default `0`. */
  strong?: number;
  /** Motor agudo (direito), 0..1: textura e detalhe. Default `0`. */
  weak?: number;
  /** Duração em ms, até 5000. */
  durationMs: number;
}

// ─── Implementação ────────────────────────────────────────────────────────────

/** Máximo de slots considerados pelo polling. */
const MAX_GAMEPADS = 4;

/** Teto de duração de um efeito na Gamepad API (ms). */
const MAX_RUMBLE_MS = 5000;

/** Prende em `[0, max]`; não finito vira 0. */
function clampTo(value: number, max: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), max) : 0;
}

/** O controle pode recusar o efeito (desligou, outro efeito entrou): vibração nunca derruba o jogo. */
function ignoreRejection(effect: Promise<unknown>): void {
  effect.catch(() => {});
}

export class GamepadManager extends EventTarget {
  private readonly _deadzone: number;
  private readonly _states: (GamepadState | null)[] = new Array(MAX_GAMEPADS).fill(null);
  /**
   * Re-sincroniza o estado na (re)conexão/desconexão do `window`. Ver o motivo no
   * construtor; a função é guardada pra poder ser removida em {@link dispose}.
   */
  private readonly _handleConnectionChange = (): void => {
    this.poll();
  };

  constructor(options: GamepadManagerOptions = {}) {
    super();
    this._deadzone = options.deadzone ?? 0.15;

    // Reconexão confiável (Chromium/Electron): depois de RELIGAR um gamepad, o
    // `navigator.getGamepads()` só volta a expor o dispositivo após o evento
    // `gamepadconnected` (disparado quando o usuário aperta um botão). Sem ouvir
    // esse evento, o polling sozinho pode nunca redetectar o pad reconectado — daí
    // a queixa de "liguei o controle de novo e não reconecta". Os listeners forçam
    // um `poll()` imediato na (re)conexão/desconexão; o poll por frame continua
    // sendo a fonte de verdade do estado. Ver SPEC-0067. No-op fora do browser.
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('gamepadconnected', this._handleConnectionChange);
      window.addEventListener('gamepaddisconnected', this._handleConnectionChange);
    }
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  /**
   * Remove os listeners de (re)conexão registrados no `window`. Chame ao descartar
   * o manager (hot-reload/teardown) pra não vazar listeners. No-op fora do browser.
   */
  dispose(): void {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('gamepadconnected', this._handleConnectionChange);
      window.removeEventListener('gamepaddisconnected', this._handleConnectionChange);
    }
  }

  /**
   * Lê o estado atual de todos os gamepads do `navigator`, atualiza o
   * estado interno e emite eventos de transição.
   *
   * Deve ser chamado uma vez por frame. No-op em ambientes sem
   * `navigator.getGamepads` (Node.js).
   */
  poll(): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return;
    }

    // Gate de FOCO: sem foco na janela/aba, congela o estado (não lê o
    // controle). Sem isso, o mesmo controle físico "ecoa" em toda instância
    // viva ao mesmo tempo — o Preview do Studio em segundo plano andava/pulava
    // sozinho enquanto o dev jogava o EXPORT (player "respawnava parado").
    // No host nativo `document.hasFocus` não existe → sempre focado (o shim
    // SDL faz o próprio gate por janela).
    if (typeof document !== 'undefined' && typeof document.hasFocus === 'function' && !document.hasFocus()) {
      return;
    }

    const browserGamepads = navigator.getGamepads();

    for (let i = 0; i < MAX_GAMEPADS; i++) {
      const browserPad = browserGamepads[i] ?? null;
      const previous = this._states[i];

      // ── Desconexão ────────────────────────────────────────────────────────
      if (browserPad === null || browserPad.connected === false) {
        if (previous !== null) {
          this._states[i] = null;
          this.dispatchEvent(
            new CustomEvent<GamepadConnectionEventDetail>('gamepad:disconnect', {
              detail: { index: i, id: previous.id },
            })
          );
        }
        continue;
      }

      // ── Conexão (primeira vez vendo este slot) ────────────────────────────
      if (previous === null) {
        const fresh: GamepadState = {
          index: i,
          id: browserPad.id,
          connected: true,
          buttons: browserPad.buttons.map((b) => b.pressed),
          values: browserPad.buttons.map((b) => b.value),
          axes: browserPad.axes.map((a) => this._applyDeadzone(a)),
        };
        this._states[i] = fresh;
        this.dispatchEvent(
          new CustomEvent<GamepadConnectionEventDetail>('gamepad:connect', {
            detail: { index: i, id: browserPad.id },
          })
        );
        // Emite button:down para qualquer botão já pressionado no momento da conexão.
        for (let b = 0; b < fresh.buttons.length; b++) {
          if (fresh.buttons[b] === true) {
            this.dispatchEvent(
              new CustomEvent<GamepadButtonEventDetail>('button:down', {
                detail: { gamepadIndex: i, button: b },
              })
            );
          }
        }
        continue;
      }

      // ── Atualização ──────────────────────────────────────────────────────
      // Detecta transições de botão e emite eventos antes de atualizar o estado.
      // O estado é reescrito no lugar (SPEC-0357): roda todo quadro com controle
      // conectado, e no Hermes cada array/closure novo aqui alimenta o coletor.
      const pads = browserPad.buttons;
      const length = Math.max(previous.buttons.length, pads.length);
      for (let b = 0; b < length; b++) {
        const was = previous.buttons[b] ?? false;
        const now = pads[b]?.pressed ?? false;
        if (was === false && now === true) {
          this.dispatchEvent(
            new CustomEvent<GamepadButtonEventDetail>('button:down', {
              detail: { gamepadIndex: i, button: b },
            })
          );
        } else if (was === true && now === false) {
          this.dispatchEvent(
            new CustomEvent<GamepadButtonEventDetail>('button:up', {
              detail: { gamepadIndex: i, button: b },
            })
          );
        }
      }

      previous.id = browserPad.id;
      previous.buttons.length = pads.length;
      previous.values.length = pads.length;
      for (let b = 0; b < pads.length; b++) {
        previous.buttons[b] = pads[b]!.pressed;
        previous.values[b] = pads[b]!.value;
      }
      const axes = browserPad.axes;
      previous.axes.length = axes.length;
      for (let a = 0; a < axes.length; a++) previous.axes[a] = this._applyDeadzone(axes[a]!);
    }
  }

  /**
   * Retorna uma cópia do estado do gamepad no slot `index`, ou `null` se
   * nenhum gamepad estiver conectado nesse slot.
   *
   * @param index Slot do gamepad (0..3).
   */
  getGamepad(index: number): GamepadState | null {
    const state = this._states[index];
    if (!state) return null;
    return {
      index: state.index,
      id: state.id,
      connected: state.connected,
      buttons: [...state.buttons],
      values: [...state.values],
      axes: [...state.axes],
    };
  }

  /**
   * Retorna `true` se o botão `button` do gamepad `gamepadIndex` estiver
   * pressionado. Retorna `false` se o gamepad não estiver conectado.
   */
  isButtonDown(gamepadIndex: number, button: number): boolean {
    const state = this._states[gamepadIndex];
    if (!state) return false;
    return state.buttons[button] === true;
  }

  /**
   * Retorna o valor **analógico** do botão `button` (0..1). Útil pros gatilhos
   * LT (6) / RT (7), que no Xbox são analógicos. Retorna 0 se desconectado ou
   * o botão não existir. (`isButtonDown` continua dando o booleano `pressed`.)
   */
  getButtonValue(gamepadIndex: number, button: number): number {
    const state = this._states[gamepadIndex];
    if (!state) return 0;
    return state.values[button] ?? 0;
  }

  /**
   * Retorna o valor do eixo `axis` do gamepad `gamepadIndex` com deadzone
   * aplicada (valores no intervalo (-deadzone, +deadzone) viram 0).
   * Retorna 0 se o gamepad não estiver conectado ou o eixo não existir.
   */
  getAxis(gamepadIndex: number, axis: number): number {
    const state = this._states[gamepadIndex];
    if (!state) return 0;
    return state.axes[axis] ?? 0;
  }

  /**
   * `true` se há um gamepad conectado no slot `index` (default 0), sem alocar.
   * Útil pra fazer **fallback teclado/mouse** quando não há controle: leia o gamepad
   * se `isConnected()`, senão leia o teclado.
   */
  isConnected(index = 0): boolean {
    return this._states[index]?.connected === true;
  }

  /**
   * Índice do **primeiro slot com gamepad conectado**, ou `-1` se nenhum. No
   * Windows é comum o controle real cair no slot 1+ (dispositivo fantasma ocupa
   * o 0) — sistemas single-player devem ler este slot em vez de fixar o 0.
   */
  firstConnectedIndex(): number {
    for (let i = 0; i < MAX_GAMEPADS; i++) {
      if (this._states[i]?.connected === true) return i;
    }
    return -1;
  }

  /**
   * Vibra o controle do slot `index` (SPEC-0824), igual no navegador e no export nativo. Um pedido novo substitui o
   * anterior. Sem controle, sem motor ou sem foco na janela, não faz nada.
   *
   * @returns `true` se o pedido foi entregue ao controle.
   * @example
   * game.gamepad.rumble(game.gamepad.firstConnectedIndex(), { strong: 0.8, weak: 0.3, durationMs: 200 });
   */
  rumble(index: number, effect: GamepadRumble): boolean {
    if (typeof document !== 'undefined' && typeof document.hasFocus === 'function' && !document.hasFocus()) return false;
    const actuator = this._actuatorOf(index);
    if (!actuator) return false;
    ignoreRejection(
      actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration: clampTo(effect.durationMs, MAX_RUMBLE_MS),
        strongMagnitude: clampTo(effect.strong ?? 0, 1),
        weakMagnitude: clampTo(effect.weak ?? 0, 1),
      }),
    );
    return true;
  }

  /** Para a vibração do slot `index` na hora. No-op se não há o que parar. */
  stopRumble(index: number): void {
    const actuator = this._actuatorOf(index);
    if (actuator) ignoreRejection(actuator.reset());
  }

  // ─── Getters ─────────────────────────────────────────────────────────────────

  /** Limiar de deadzone configurado no construtor. */
  get deadzone(): number {
    return this._deadzone;
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  /** Motor do controle no slot, ou `null` (sem controle, sem motor, sem suporte). */
  private _actuatorOf(index: number): GamepadHapticActuator | null {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
    const actuator = navigator.getGamepads()[index]?.vibrationActuator;
    return typeof actuator?.playEffect === 'function' ? actuator : null;
  }

  private _applyDeadzone(value: number): number {
    return Math.abs(value) < this._deadzone ? 0 : value;
  }
}
