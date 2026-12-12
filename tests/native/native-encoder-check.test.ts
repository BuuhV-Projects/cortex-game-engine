/**
 * Checagem do basisu antes de empacotar o Studio (SPEC-0822): o build do
 * Windows falha sem o exe; o do macOS e do Linux segue com a pasta vazia.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  ensureNativeEncoder,
  NATIVE_ENCODER_DIR,
  NATIVE_ENCODER_EXE,
  // @ts-expect-error — módulo .mjs sem tipos (script de build nativo)
} from '../../native/scripts/native-encoder-check.mjs';

let root: string;
const silent = () => {};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'cortex-basisu-check-'));
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

function placeExe() {
  const dir = path.join(root, NATIVE_ENCODER_DIR);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, NATIVE_ENCODER_EXE), 'MZ');
}

describe('ensureNativeEncoder', () => {
  it('segue no Windows com o basisu.exe presente', () => {
    placeExe();
    expect(ensureNativeEncoder({ engineRoot: root, platform: 'win32', log: silent })).toBe('present');
  });

  it('falha no Windows sem o basisu.exe, com o comando que o compila', () => {
    expect(() => ensureNativeEncoder({ engineRoot: root, platform: 'win32', log: silent })).toThrow(
      /build-basisu\.ps1/,
    );
    expect(fs.existsSync(path.join(root, NATIVE_ENCODER_DIR))).toBe(false);
  });

  it.each(['linux', 'darwin'])('em %s, sem o exe, cria a pasta vazia e segue', (platform) => {
    expect(ensureNativeEncoder({ engineRoot: root, platform, log: silent })).toBe('skipped');
    const dir = path.join(root, NATIVE_ENCODER_DIR);
    expect(fs.readdirSync(dir)).toEqual([]);
  });
});
