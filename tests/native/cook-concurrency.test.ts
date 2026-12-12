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
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { ERR_COOK_ENCODER_INSTALL } from '../../native/scripts/cook-preflight.mjs';

const encodeKtx2 = vi.hoisted(() => vi.fn());
vi.mock('../../native/scripts/encode-ktx2.mjs', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  encodeKtx2,
}));

// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { cookAssets, defaultCookConcurrency, DEFAULT_MAX_COOK_JOBS } = await import('../../native/scripts/cook-assets.mjs');
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
const { cookTexturesOf, resetCookTexturesWarnings, writeCacheFile } = await import('../../native/scripts/cook-textures.mjs');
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
/** Tons de cinza das fontes: cada arquivo com o seu, a partir destas bases. */
const LOOSE_SHADE_BASE = 10;
const GLB_SHADE_BASE = 100;
const KTX2_MAGIC = [0xab, 0x4b, 0x54, 0x58];

let root: string;
let warn: ReturnType<typeof vi.spyOn>;
let inFlight = 0;
let maxInFlight = 0;
let calls = 0;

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

/** KTX2 falso que muda com a fonte (o tamanho dela nos 2 últimos bytes). */
const fakeKtx2 = (bytes: Uint8Array) => new Uint8Array([...KTX2_MAGIC, bytes.length & 0xff, bytes.length >> 8]);

/** Promessa com o `resolve` de fora (a trava dos encodes do teste do cache). */
function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve = () => {};
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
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
  for (let i = 0; i < LOOSE_COUNT; i++) await png(join(assets, 'paint', `p${i}.png`), LOOSE_DIM, LOOSE_SHADE_BASE + i);
  for (let i = 0; i < GLB_COUNT; i++) await glb(join(assets, 'models', `m${i}.glb`), TEX_DIM + i * TEX_SIDE_STEP, GLB_SHADE_BASE + i);
  writeFileSync(join(assets, 'readme.txt'), 'texto');
  inFlight = 0;
  maxInFlight = 0;
  calls = 0;
  encodeKtx2.mockReset();
  // Cada encode espera mais que o seguinte: com várias tarefas, eles terminam fora da ordem em que começaram.
  encodeKtx2.mockImplementation(async (bytes: Uint8Array) => {
    const order = calls++;
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, (LOOSE_COUNT + GLB_COUNT - order) * DELAY_STEP_MS));
    inFlight--;
    return fakeKtx2(bytes);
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

  it('o nativo faltando num GLB para o cook, mas não tira do cache o GLB que cozinhou junto', async () => {
    // A textura do m0 falha como basisu ausente ENQUANTO as do m1 e do m2 ainda encodam: a trava só deixa o m0 falhar
    // depois que os três começaram, e só solta os outros dois depois da falha. Com a contagem geral (o defeito que o
    // `own` corrige), o m1 e o m2 veriam a falha do m0 e ficariam fora do cache.
    const texLength = async (name: string) =>
      (await new NodeIO().read(join(root, 'assets', 'models', name))).getRoot().listTextures()[0].getImage()!.length;
    const failing = await texLength('m0.glb');
    const glbTextures = new Set([failing, await texLength('m1.glb'), await texLength('m2.glb')]);
    const allStarted = deferred();
    const othersFree = deferred();
    let started = 0;
    encodeKtx2.mockImplementation(async (bytes: Uint8Array) => {
      if (!glbTextures.has(bytes.length)) return fakeKtx2(bytes);
      if (++started === GLB_COUNT) allStarted.resolve();
      await allStarted.promise;
      if (bytes.length === failing) {
        setTimeout(othersFree.resolve, 0); // depois da falha (que o cook conta num microtask)
        throw Object.assign(new Error('basisu ausente'), { code: ERR_NATIVE_ENCODER_MISSING });
      }
      await othersFree.promise;
      return fakeKtx2(bytes);
    });

    // SPEC-0821: o cook para (espera os dois que estavam no meio), e o m0 não vai pro cache.
    await expect(cook('paralelo', JOBS)).rejects.toMatchObject({ code: ERR_COOK_ENCODER_INSTALL });

    const cachedGlbs = readdirSync(join(root, 'paralelo', 'cache')).filter((f) => f.endsWith('.glb'));
    expect(cachedGlbs).toHaveLength(GLB_COUNT - 1);
  });
});

describe('writeCacheFile — o cache por temporário e rename', () => {
  it('grava o item inteiro e não deixa temporário', () => {
    const src = join(root, 'fonte.bin');
    writeFileSync(src, 'conteúdo do item');
    const cached = join(root, 'item.ktx2');

    writeCacheFile(src, cached);
    writeCacheFile(src, cached); // por cima do que já existe

    expect(readFileSync(cached, 'utf8')).toBe('conteúdo do item');
    expect(readdirSync(root).filter((f) => f.endsWith('.tmp'))).toEqual([]);
  });

  it('o rename que falha avisa, tira o temporário e não lança', () => {
    const src = join(root, 'fonte.bin');
    writeFileSync(src, 'x');
    const blocked = join(root, 'pasta-no-lugar');
    mkdirSync(join(blocked, 'dentro'), { recursive: true }); // uma pasta com conteúdo onde iria o item

    expect(() => writeCacheFile(src, blocked)).not.toThrow();
    expect(readdirSync(root).filter((f) => f.endsWith('.tmp'))).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/cache: não gravou/));
  });
});

describe('defaultCookConcurrency', () => {
  it('CORTEX_COOK_JOBS inteiro ≥ 1 manda; senão, os núcleos da máquina até o teto do padrão', () => {
    const FEW_CORES = 4;
    const MANY_CORES = 32;
    const ABOVE_CAP = 16;
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: '3' }, MANY_CORES)).toBe(3);
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: String(ABOVE_CAP) }, MANY_CORES)).toBe(ABOVE_CAP);
    expect(defaultCookConcurrency({}, FEW_CORES)).toBe(FEW_CORES);
    expect(defaultCookConcurrency({}, MANY_CORES)).toBe(DEFAULT_MAX_COOK_JOBS);
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: '0' }, FEW_CORES)).toBe(FEW_CORES);
    expect(defaultCookConcurrency({ CORTEX_COOK_JOBS: 'muitos' }, FEW_CORES)).toBe(FEW_CORES);
  });
});
