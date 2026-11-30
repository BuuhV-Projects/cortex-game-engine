/**
 * Paridade da máscara dos raios (SPEC-0793/0801): as constantes do navegador (`sunShaftsNode.ts`) são as do host
 * (`native/src/webgpu/post_math.h`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SHAFT_EXPOSURE, SHAFT_HALO_INNER, SHAFT_HALO_OUTER, SHAFT_LUM_THRESHOLD, SUN_DISC_INNER, SUN_DISC_OUTER,
} from '../../../src/core/postfx/sunShaftsNode.js';

const header = readFileSync(join(__dirname, '../../../native/src/webgpu/post_math.h'), 'utf8');

/** Valor de `constexpr float <nome> = <valor>f;` no header do host. */
function hostConstant(name: string): number {
  const m = new RegExp(`constexpr float ${name} = ([0-9.]+)f;`).exec(header);
  if (!m) throw new Error(`post_math.h sem ${name}`);
  return Number(m[1]);
}

describe('raios: constantes do navegador = as do host', () => {
  it('disco, limiar, halo e exposição', () => {
    expect(SUN_DISC_INNER).toBe(hostConstant('kSunDiscInner'));
    expect(SUN_DISC_OUTER).toBe(hostConstant('kSunDiscOuter'));
    expect(SHAFT_LUM_THRESHOLD).toBe(hostConstant('kShaftLumThreshold'));
    expect(SHAFT_HALO_INNER).toBe(hostConstant('kShaftHaloInner'));
    expect(SHAFT_HALO_OUTER).toBe(hostConstant('kShaftHaloOuter'));
    expect(SHAFT_EXPOSURE).toBe(hostConstant('kShaftExposure'));
  });
});
