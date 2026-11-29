/**
 * Qual encoder converte cada textura (SPEC-0763): com o basisu nativo instalado, ele encoda também abaixo do teto do
 * WASM; o WASM fica de reserva para o exe ausente ou que não roda. A recusa da imagem não tenta o WASM, e acima do
 * teto não há reserva. O nativo é simulado; o WASM é o de verdade (pula sem ele, como os outros testes do encode).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const native = vi.hoisted(() => ({ has: vi.fn(), encode: vi.fn() }));
vi.mock('../../native/scripts/encode-ktx2-native.mjs', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  hasNativeEncoder: native.has,
  encodeKtx2Native: native.encode,
}));

const {
  encodeKtx2,
  resetNativeFallback,
  ERR_ENCODE_FAILED,
  ERR_NATIVE_ENCODER_FAILED,
  ERR_NATIVE_ENCODER_MISSING,
  // @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
} = await import('../../native/scripts/encode-ktx2.mjs');

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const hasWasm = fs.existsSync(path.join(repoRoot, 'native', 'tools', 'basis-encoder', 'basis_encoder.js'));

const KTX2_MAGIC = [0xab, 0x4b, 0x54, 0x58];
const NATIVE_OUTPUT = new Uint8Array([1, 2, 3, 4]);
const SIDE = 64;
const RGB = 3;
const GRAY = 128;
/** Lado acima do teto do WASM (3600² = 12.960.000 texels) e múltiplo de 4. */
const OVER_LIMIT_DIM = 3600;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_IHDR = [0x49, 0x48, 0x44, 0x52];
const PNG_IHDR_LENGTH = 13;
/** Assinatura (8) + tamanho do chunk (4) + tipo (4) + largura (4) + altura (4), com folga até 32 bytes. */
const PNG_HEADER_BYTES = 32;
/** Encodes ao mesmo tempo, como as tarefas do cook, e o tempo da sonda que falha. */
const PARALLEL_ENCODES = 4;
const PROBE_DELAY_MS = 20;
const PNG_CHUNK_LENGTH_OFFSET = 8;
const PNG_CHUNK_TYPE_OFFSET = 12;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;

async function smallPng(): Promise<Uint8Array> {
  const raw = Buffer.alloc(SIDE * SIDE * RGB, GRAY);
  return new Uint8Array(await sharp(raw, { raw: { width: SIDE, height: SIDE, channels: RGB } }).png().toBuffer());
}

/** Só o header de um PNG `w`×`h`: o plano lê as dimensões dele, sem decodificar. */
function pngHeaderOnly(w: number, h: number): Uint8Array {
  const bytes = new Uint8Array(PNG_HEADER_BYTES);
  bytes.set(PNG_SIGNATURE);
  const view = new DataView(bytes.buffer);
  view.setUint32(PNG_CHUNK_LENGTH_OFFSET, PNG_IHDR_LENGTH);
  bytes.set(PNG_IHDR, PNG_CHUNK_TYPE_OFFSET);
  view.setUint32(PNG_WIDTH_OFFSET, w);
  view.setUint32(PNG_HEIGHT_OFFSET, h);
  return bytes;
}

const fail = (code: string) => Object.assign(new Error(code), { code });

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  native.has.mockReset();
  native.encode.mockReset();
  resetNativeFallback();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('encodeKtx2 — o nativo encoda toda textura quando existe (SPEC-0763)', () => {
  it('abaixo do teto vai para o nativo, com o formato e as opções', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockResolvedValue(NATIVE_OUTPUT);

    const out = await encodeKtx2(await smallPng(), { srgb: false, rdoScalar: 0 });

    expect(out).toBe(NATIVE_OUTPUT);
    expect(native.encode).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      'png',
      expect.objectContaining({ uastc: true, srgb: false, rdoScalar: 0 }),
      expect.any(Object),
    );
  });

  it.skipIf(!hasWasm)('sem o exe, abaixo do teto, vai para o WASM', async () => {
    native.has.mockReturnValue(false);

    const out = await encodeKtx2(await smallPng());

    expect(native.encode).not.toHaveBeenCalled();
    expect([...out.slice(0, KTX2_MAGIC.length)]).toEqual(KTX2_MAGIC);
  });

  it.skipIf(!hasWasm)('o exe que não roda (instalação) cai no WASM abaixo do teto', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockRejectedValue(fail(ERR_NATIVE_ENCODER_FAILED));

    const out = await encodeKtx2(await smallPng());

    expect(native.encode).toHaveBeenCalledTimes(1);
    expect([...out.slice(0, KTX2_MAGIC.length)]).toEqual(KTX2_MAGIC);
  });

  it.skipIf(!hasWasm)('depois da 1ª falha de instalação, as próximas vão direto ao WASM, com um aviso só', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockRejectedValue(fail(ERR_NATIVE_ENCODER_FAILED));

    await encodeKtx2(await smallPng());
    await encodeKtx2(await smallPng());

    expect(native.encode).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/basisu nativo não rodou/);
  });

  it.skipIf(!hasWasm)('com várias ao mesmo tempo, o exe travado é sondado por uma só e avisa uma vez', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockImplementation(
      () => new Promise((_, reject) => setTimeout(() => reject(fail(ERR_NATIVE_ENCODER_FAILED)), PROBE_DELAY_MS)),
    );
    const png = await smallPng();

    const outs = await Promise.all(Array.from({ length: PARALLEL_ENCODES }, () => encodeKtx2(png)));

    expect(native.encode).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    for (const out of outs) expect([...out.slice(0, KTX2_MAGIC.length)]).toEqual(KTX2_MAGIC);
  });

  it('a sonda que dá certo libera as outras para o nativo', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockResolvedValue(NATIVE_OUTPUT);
    const png = await smallPng();

    const outs = await Promise.all(Array.from({ length: PARALLEL_ENCODES }, () => encodeKtx2(png)));

    expect(native.encode).toHaveBeenCalledTimes(PARALLEL_ENCODES);
    expect(outs.every((o) => o === NATIVE_OUTPUT)).toBe(true);
  });

  it('a imagem que o nativo recusa não tenta o WASM', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockRejectedValue(fail(ERR_ENCODE_FAILED));

    await expect(encodeKtx2(await smallPng())).rejects.toMatchObject({ code: ERR_ENCODE_FAILED });
  });

  it('acima do teto, a falha do nativo vai para quem chama (sem reserva)', async () => {
    native.has.mockReturnValue(true);
    native.encode.mockRejectedValue(fail(ERR_NATIVE_ENCODER_MISSING));

    await expect(encodeKtx2(pngHeaderOnly(OVER_LIMIT_DIM, OVER_LIMIT_DIM))).rejects.toMatchObject({
      code: ERR_NATIVE_ENCODER_MISSING,
    });
    expect(native.encode).toHaveBeenCalledTimes(1);
  });
});
