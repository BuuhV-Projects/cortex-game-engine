/**
 * O cook em paralelo (SPEC-0763): com os encodes terminando fora de ordem, `concurrency` 4 dá o mesmo cozido, as
 * mesmas contagens e o mesmo manifesto (byte a byte) de `concurrency` 1, nunca passa de 4 encodes ao mesmo tempo, e a
 * textura que falta o nativo num GLB não impede o cache de outro GLB que cozinhou junto.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, relative } from 'path';
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { ERR_NATIVE_ENCODER_MISSING } from '../../native/scripts/encode-ktx2.mjs';

const encodeKtx2 = vi.hoisted(() => vi.fn());
vi.mock('../../native/scripts/encode-ktx2.mjs', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  encodeKtx2,
}));

// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { cookAssets, defaultCookConcurrency } = await import('../../native/scripts/cook-assets.mjs');
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { cookTexturesOf, resetCookTexturesWarnings } = await import('../../native/scripts/cook-textures.mjs');
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { resetKtx2GlbWarnings } = await import('../../native/scripts/ktx2-glb.mjs');

const LOOSE_COUNT = 6;
const GLB_COUNT = 3;
const TEX_DIM = 128;
/** Lados das texturas dos GLB: 128, 132, 136 (múltiplos de 4). */
const TEX_SIDE_STEP = 4;
const LOOSE_DIM = 8;
const RGB = 3;
const JOBS = 4;
const DELAY_STEP_MS = 4;
const KTX2_MAGIC = [0xab, 0x4b, 0x54, 0x58];

let root: string;
let warn: ReturnType<typeof vi.spyOn>;
let inFlight = 0;
let maxInFlight = 0;
let calls = 0;
/** Os bytes de fonte cujo encode falha como o basisu nativo ausente (o 1º GLB). */
let missingFor: number | null = null;

async function png(file: string, side: number, shade: number): Promise<Buffer> {
  mkdirSync(dirname(file), { recursive: true });
  const raw = Buffer.alloc(side * side * RGB, shade);
  const bytes = await sharp(raw, { raw: { width: side, height: side, channels: RGB } }).png().toBuffer();
  writeFileSync(file, bytes);
  return bytes;
}

/** GLB com uma textura de `side`²: o lado muda por GLB, para os bytes de cada textura serem distintos. */
async function glb(file: string, side: number, shade: number): Promise<number> {
  const doc = new Document();
  doc.createBuffer();
  const tex = await sharp(Buffer.alloc(side * side * RGB, shade), {
    raw: { width: side, height: side, channels: RGB },
  })
    .png()
    .toBuffer();
  doc.createTexture('tex').setImage(new Uint8Array(tex)).setMimeType('image/png');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, await new NodeIO().writeBinary(doc));
  return tex.length;
}

/** Todos os arquivos de `dir` (caminho relativo → bytes). */
function tree(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else out[relative(dir, full).split('\\').join('/')] = readFileSync(full).toString('base64');
    }
  };
  walk(dir);
  return out;
}

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), 'cortex-cook-jobs-'));
  const assets = join(root, 'assets');
  for (let i = 0; i < LOOSE_COUNT; i++) await png(join(assets, 'paint', `p${i}.png`), LOOSE_DIM, 10 + i);
  for (let i = 0; i < GLB_COUNT; i++) await glb(join(assets, 'models', `m${i}.glb`), TEX_DIM + i * TEX_SIDE_STEP, 100 + i);
  writeFileSync(join(assets, 'readme.txt'), 'texto');
  inFlight = 0;
  maxInFlight = 0;
  calls = 0;
  missingFor = null;
  encodeKtx2.mockReset();
  // Cada encode espera mais que o seguinte: com várias tarefas, eles terminam fora da ordem em que começaram.
  encodeKtx2.mockImplementation(async (bytes: Uint8Array) => {
    const order = calls++;
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, (LOOSE_COUNT + GLB_COUNT - order) * DELAY_STEP_MS));
    inFlight--;
    if (bytes.length === missingFor) throw Object.assign(new Error('basisu ausente'), { code: ERR_NATIVE_ENCODER_MISSING });
    return new Uint8Array([...KTX2_MAGIC, bytes.length & 0xff, bytes.length >> 8]);
  });
  resetCookTexturesWarnings();
  resetKtx2GlbWarnings();
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  rmSync(root, { recursive: true, force: true });
});

const list = cookTexturesOf([{ files: 'assets/paint/*.png' }]);
const cook = (name: string, concurrency: number) =>
  cookAssets(join(root, 'assets'), join(root, name, 'out'), join(root, name, 'cache'), undefined, undefined, {
    cookTextures: list,
    concurrency,
  });

describe('cookAssets — várias texturas ao mesmo tempo (SPEC-0763)', () => {
  it('o resultado de 4 tarefas é o mesmo de 1, e nunca passam de 4 encodes juntos', async () => {
    const serialStats = await cook('serial', 1);
    expect(maxInFlight).toBe(1);

    maxInFlight = 0;
    calls = 0;
    const parallelStats = await cook('paralelo', JOBS);

    expect(maxInFlight).toBeGreaterThan(1);
    expect(maxInFlight).toBeLessThanOrEqual(JOBS);
    expect(parallelStats).toEqual(serialStats);
    expect(serialStats).toMatchObject({ looseConverted: LOOSE_COUNT, glbConverted: GLB_COUNT, copied: 1 });
    expect(tree(join(root, 'paralelo', 'out'))).toEqual(tree(join(root, 'serial', 'out')));
    expect(tree(join(root, 'paralelo', 'cache'))).toEqual(tree(join(root, 'serial', 'cache')));
  });

  it('o manifesto sai com as chaves em ordem', async () => {
    await cook('paralelo', JOBS);

    const keys = Object.keys(JSON.parse(readFileSync(join(root, 'paralelo', 'out', 'cooked-textures.json'), 'utf8')));
    expect(keys).toHaveLength(LOOSE_COUNT);
    expect(keys).toEqual([...keys].sort());
  });

  it('o nativo faltando num GLB não tira do cache o GLB que cozinhou junto', async () => {
    // A textura do 1º GLB falha como basisu ausente; as dos outros dois convertem ao mesmo tempo.
    const doc = await new NodeIO().read(join(root, 'assets', 'models', 'm0.glb'));
    missingFor = doc.getRoot().listTextures()[0].getImage()!.length;

    const stats = await cook('paralelo', JOBS);

    expect(stats.texKeptReasons).toEqual({ [ERR_NATIVE_ENCODER_MISSING]: 1 });
    const cachedGlbs = readdirSync(join(root, 'paralelo', 'cache')).filter((f) => f.endsWith('.glb'));
    expect(cachedGlbs).toHaveLength(GLB_COUNT - 1);
  });
});

describe('defaultCookConcurrency', () => {
  it('CORTEX_COOK_JOBS inteiro ≥ 1 manda; senão, os núcleos da máquina', () => {
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: '3' })).toBe(3);
    const cores = defaultCookConcurrency({});
    expect(cores).toBeGreaterThanOrEqual(1);
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: '0' })).toBe(cores);
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: 'muitos' })).toBe(cores);
  });
});
