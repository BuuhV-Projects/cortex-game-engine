/**
 * Sem o encoder basis WASM (SPEC-0821): o cook conta as texturas mantidas e NÃO grava o GLB no cache — senão o export
 * seguinte, já com o encoder, reusaria o GLB com as texturas em PNG. E o export para antes do cook, a menos que o flag
 * peça o contrário.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { ERR_BASIS_ENCODER_MISSING } from '../../native/scripts/encode-ktx2.mjs';
import {
  cookEncoderPreflight,
  ENV_ALLOW_MISSING_ENCODER,
  ENV_NO_COOK,
  FETCH_ENCODER_COMMAND,
  // @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
} from '../../native/scripts/cook-preflight.mjs';

const encodeKtx2 = vi.hoisted(() => vi.fn());
vi.mock('../../native/scripts/encode-ktx2.mjs', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  encodeKtx2,
}));

// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { cookAssets } = await import('../../native/scripts/cook-assets.mjs');
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { resetKtx2GlbWarnings } = await import('../../native/scripts/ktx2-glb.mjs');

const TEX_DIM = 128;
const TEX_COUNT = 2;
const RGB = 3;
/** Um KTX2 qualquer: o teste só confere que o cook trocou a imagem. */
const FAKE_KTX2 = new Uint8Array([0xab, 0x4b, 0x54, 0x58]);

async function writeGlb(file: string): Promise<void> {
  const doc = new Document();
  doc.createBuffer();
  const png = await sharp(Buffer.alloc(TEX_DIM * TEX_DIM * RGB, 90), {
    raw: { width: TEX_DIM, height: TEX_DIM, channels: RGB },
  })
    .png()
    .toBuffer();
  for (let i = 0; i < TEX_COUNT; i++) doc.createTexture(`tex${i}`).setImage(new Uint8Array(png)).setMimeType('image/png');
  writeFileSync(file, await new NodeIO().writeBinary(doc));
}

const mimeTypes = async (file: string) =>
  (await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file))
    .getRoot()
    .listTextures()
    .map((t) => t.getMimeType());

let root: string;
let assets: string;
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'cortex-cook-encoder-'));
  assets = join(root, 'assets');
  mkdirSync(assets);
  await writeGlb(join(assets, 'npc.glb'));
  encodeKtx2.mockReset();
  resetKtx2GlbWarnings();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  rmSync(root, { recursive: true, force: true });
});

const missing = () => Object.assign(new Error('basis_encoder ausente'), { code: ERR_BASIS_ENCODER_MISSING });

describe('cookAssets — encoder basis WASM ausente', () => {
  it('conta as texturas mantidas e não grava nada no cache', async () => {
    encodeKtx2.mockRejectedValue(missing());
    const cache = join(root, 'cache');

    const stats = await cookAssets(assets, join(root, 'out'), cache);

    expect(stats.texKept).toBe(TEX_COUNT);
    expect(stats.texKeptReasons).toEqual({ [ERR_BASIS_ENCODER_MISSING]: TEX_COUNT });
    expect(readdirSync(cache)).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('encoder basis ausente'));
  });

  it('com o encoder de volta, o mesmo GLB converte em vez de vir cru do cache', async () => {
    const cache = join(root, 'cache');
    encodeKtx2.mockRejectedValue(missing());
    await cookAssets(assets, join(root, 'out1'), cache);

    encodeKtx2.mockReset();
    encodeKtx2.mockResolvedValue(FAKE_KTX2);
    const stats = await cookAssets(assets, join(root, 'out2'), cache);

    expect(stats.glbCached).toBe(0);
    expect(stats.glbConverted).toBe(1);
    expect(await mimeTypes(join(root, 'out2', 'npc.glb'))).toEqual(Array(TEX_COUNT).fill('image/ktx2'));
    expect(readdirSync(cache)).toHaveLength(1);
  });
});

describe('cookEncoderPreflight', () => {
  it('segue com o encoder presente', () => {
    expect(cookEncoderPreflight({ env: {}, encoderPresent: true })).toEqual({ ok: true });
  });

  it('segue com CORTEX_NO_COOK=1, que pula o cook', () => {
    expect(cookEncoderPreflight({ env: { [ENV_NO_COOK]: '1' }, encoderPresent: false })).toEqual({ ok: true });
  });

  it('segue com aviso quando o flag explícito permite exportar sem o encoder', () => {
    const r = cookEncoderPreflight({ env: { [ENV_ALLOW_MISSING_ENCODER]: '1' }, encoderPresent: false });
    expect(r.ok).toBe(true);
    expect(r.message).toContain('encoder basis ausente');
  });

  it('falha sem o encoder e sem flag, dizendo como instalar', () => {
    const r = cookEncoderPreflight({ env: {}, encoderPresent: false });
    expect(r.ok).toBe(false);
    expect(r.message).toContain(FETCH_ENCODER_COMMAND);
    expect(r.message).toContain(ENV_ALLOW_MISSING_ENCODER);
  });
});
