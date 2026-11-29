/**
 * O basisu nativo e o basis WASM dão o mesmo KTX2, byte a byte, com e sem RDO (SPEC-0763, ADR-0764): o RDO do nativo
 * roda numa thread (`-uastc_rdo_m`), como o do WASM, e o WASM marca a transfer function do DFD pelo `srgb` (antes
 * marcava sRGB também no dado linear). É o que deixa o cook trocar de encoder sem refazer o cache.
 * Pula sem os dois encoders (ficam fora do git: fetch-deps.ps1 e build-basisu.ps1).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { encodeKtx2 } from '../../native/scripts/encode-ktx2.mjs';
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { DEFAULT_BASISU_PATH, encodeKtx2Native } from '../../native/scripts/encode-ktx2-native.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const hasWasm = fs.existsSync(path.join(repoRoot, 'native', 'tools', 'basis-encoder', 'basis_encoder.js'));
const hasNative = fs.existsSync(DEFAULT_BASISU_PATH);

const SIDE = 256;
const RGB = 3;
const JPEG_QUALITY = 85;
const NOISE_MOD = 37;
const ENCODE_TIMEOUT_MS = 120_000;
/** Caminho do exe que não existe: força o `encodeKtx2` a usar o WASM. */
const NO_NATIVE = path.join(repoRoot, 'native', 'tools', 'basisu', 'nao-existe.exe');

/** RGB com degradê e ruído determinístico: dá trabalho ao RDO (imagem lisa sai igual por acaso). */
function texture(): Buffer {
  const data = Buffer.alloc(SIDE * SIDE * RGB);
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const i = (y * SIDE + x) * RGB;
      const noise = (x * 7 + y * 13) % NOISE_MOD;
      data[i] = (x + noise) & 0xff;
      data[i + 1] = (y * 2 + noise) & 0xff;
      data[i + 2] = ((x ^ y) + noise) & 0xff;
    }
  }
  return data;
}

describe.skipIf(!hasWasm || !hasNative)('encode-ktx2 — o nativo e o WASM dão o mesmo KTX2', () => {
  const cases = [
    { name: 'cor com RDO (JPG)', format: 'jpeg', opts: { uastc: true, srgb: true, rdoScalar: 1.0 } },
    { name: 'dado linear sem RDO (PNG)', format: 'png', opts: { uastc: true, srgb: false, rdoScalar: 0 } },
  ] as const;
  for (const c of cases) {
    it(
      c.name,
      async () => {
        const raw = sharp(texture(), { raw: { width: SIDE, height: SIDE, channels: RGB } });
        const bytes = new Uint8Array(await (c.format === 'jpeg' ? raw.jpeg({ quality: JPEG_QUALITY }) : raw.png()).toBuffer());

        const wasm = await encodeKtx2(bytes, { ...c.opts, basisuPath: NO_NATIVE });
        const nat = await encodeKtx2Native(bytes, c.format, { ...c.opts, flipY: false });

        expect(nat.length).toBe(wasm.length);
        expect(Buffer.from(nat).equals(Buffer.from(wasm))).toBe(true);
      },
      ENCODE_TIMEOUT_MS,
    );
  }
});
