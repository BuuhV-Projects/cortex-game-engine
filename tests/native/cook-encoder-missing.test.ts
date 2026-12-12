/**
 * Sem o encoder basis WASM (SPEC-0821): o cook PARA com o erro de instalação e NÃO grava o GLB no cache — senão o
 * export seguinte, já com o encoder, reusaria o GLB com as texturas em PNG. E o export confere os dois encoders (WASM e
 * nativo) antes do cook: sem um deles, para. Só o `CORTEX_NO_COOK=1` empacota textura crua.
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
  BUILD_BASISU_COMMAND,
  cookEncoderPreflight,
  ENV_NO_COOK,
  ERR_COOK_ENCODER_INSTALL,
  FETCH_ENCODER_COMMAND,
  // @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
} from '../../native/scripts/cook-preflight.mjs';
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { cookTexturesOf } from '../../native/scripts/cook-textures.mjs';

const encodeKtx2 = vi.hoisted(() => vi.fn());
vi.mock('../../native/scripts/encode-ktx2.mjs', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  encodeKtx2,
}));

// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { cookAssets } = await import('../../native/scripts/cook-assets.mjs');
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { convertGlbTextures, resetKtx2GlbWarnings } = await import('../../native/scripts/ktx2-glb.mjs');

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
  it('para o cook dizendo o que falta e o comando, e não grava nada no cache', async () => {
    encodeKtx2.mockRejectedValue(missing());
    const cache = join(root, 'cache');

    const err = await cookAssets(assets, join(root, 'out'), cache).catch((e: Error) => e);

    expect(err).toMatchObject({ code: ERR_COOK_ENCODER_INSTALL });
    expect(err.message).toContain(FETCH_ENCODER_COMMAND);
    expect(err.message).toContain('npc.glb');
    expect(readdirSync(cache)).toEqual([]);
  });

  it('conta as texturas do GLB que ficariam sem converter (ktx2-glb)', async () => {
    encodeKtx2.mockRejectedValue(missing());
    const doc = await new NodeIO().read(join(assets, 'npc.glb'));
    const stats = { texKept: 0, texKeptReasons: {} };

    await convertGlbTextures(doc, undefined, { label: 'npc.glb', stats });

    expect(stats).toEqual({ texKept: TEX_COUNT, texKeptReasons: { [ERR_BASIS_ENCODER_MISSING]: TEX_COUNT } });
  });

  it('imagem solta da cookTextures sem o encoder também para o cook', async () => {
    rmSync(join(assets, 'npc.glb'));
    await sharp({ create: { width: TEX_DIM, height: TEX_DIM, channels: RGB, background: '#808080' } })
      .png()
      .toFile(join(assets, 'sky.png'));
    encodeKtx2.mockRejectedValue(missing());
    const cache = join(root, 'cache');
    const cookTextures = cookTexturesOf([{ files: ['assets/sky.png'] }]);

    const run = cookAssets(assets, join(root, 'out'), cache, undefined, undefined, { cookTextures });

    await expect(run).rejects.toMatchObject({ code: ERR_COOK_ENCODER_INSTALL });
    expect(readdirSync(cache)).toEqual([]);
  });

  it('com o encoder de volta, o mesmo GLB converte em vez de vir cru do cache', async () => {
    const cache = join(root, 'cache');
    encodeKtx2.mockRejectedValue(missing());
    await cookAssets(assets, join(root, 'out1'), cache).catch(() => {});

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
  it('segue com os dois encoders presentes', () => {
    expect(cookEncoderPreflight({ env: {}, encoderPresent: true, nativeEncoderPresent: true })).toEqual({ ok: true });
  });

  it('segue com CORTEX_NO_COOK=1, que pula o cook (o único jeito de empacotar textura crua)', () => {
    const r = cookEncoderPreflight({ env: { [ENV_NO_COOK]: '1' }, encoderPresent: false, nativeEncoderPresent: false });
    expect(r).toEqual({ ok: true });
  });

  it('falha sem o encoder WASM, com o comando que o baixa', () => {
    const r = cookEncoderPreflight({ env: {}, encoderPresent: false, nativeEncoderPresent: true });
    expect(r.ok).toBe(false);
    expect(r.message).toContain(FETCH_ENCODER_COMMAND);
    expect(r.message).not.toContain(BUILD_BASISU_COMMAND);
  });

  it('falha sem o basisu nativo, com o comando que o compila', () => {
    const r = cookEncoderPreflight({ env: {}, encoderPresent: true, nativeEncoderPresent: false });
    expect(r.ok).toBe(false);
    expect(r.message).toContain(BUILD_BASISU_COMMAND);
  });

  it('nenhum flag além do CORTEX_NO_COOK libera o export sem encoder', () => {
    const env = { CORTEX_ALLOW_MISSING_ENCODER: '1', CORTEX_EXPORT_ALL_PACKAGES: '1' };
    expect(cookEncoderPreflight({ env, encoderPresent: false, nativeEncoderPresent: false }).ok).toBe(false);
  });
});
