import { Vector4 } from 'three';
import { shaderTime } from '../render/native/ShaderClock.js';
import { WATER_TOUCH_CAPACITY } from '../render/native/models/waterTouchWgsl.js';

/** Um toque na superfície da água (SPEC-0838). */
export interface WaterTouch {
  /** Onde, no mundo (m). */
  x: number;
  z: number;
  /** Raio da mancha de espuma no auge (m). Padrão 0,3. */
  size?: number;
  /** Inclinação dos anéis de onda no começo, de 0 a 1. Padrão 0,5. */
  ripple?: number;
  /** Quantidade de espuma, de 0 a 1. Padrão 0,5. */
  foam?: number;
  /** Quanto dura (s). Padrão 1,8. */
  seconds?: number;
}

export const WATER_TOUCH_DEFAULTS = { size: 0.3, ripple: 0.5, foam: 0.5, seconds: 1.8 } as const;

/** Pool fixo dos toques de um material: só escreve nas linhas do shader, nada roda por quadro. */
export class WaterTouches {
  /** (x, z, instante, size) de cada toque. */
  readonly a: Vector4[] = Array.from({ length: WATER_TOUCH_CAPACITY }, () => new Vector4(0, 0, 0, 0));
  /** (ripple, foam, seconds, 0) de cada toque; `seconds` 0 = vaga livre. */
  readonly b: Vector4[] = Array.from({ length: WATER_TOUCH_CAPACITY }, () => new Vector4(0, 0, 0, 0));
  private next = 0;

  add(touch: WaterTouch): void {
    const { size, ripple, foam, seconds } = { ...WATER_TOUCH_DEFAULTS, ...touch };
    if (![touch.x, touch.z, size, ripple, foam, seconds].every(Number.isFinite) || size <= 0 || seconds <= 0) {
      throw new RangeError('touchWater: x, z, size, ripple, foam e seconds precisam ser finitos, com size e seconds maiores que zero.');
    }
    this.a[this.next].set(touch.x, touch.z, shaderTime.value, size);
    this.b[this.next].set(Math.min(1, Math.max(0, ripple)), Math.min(1, Math.max(0, foam)), seconds, 0);
    this.next = (this.next + 1) % WATER_TOUCH_CAPACITY;
  }
}
