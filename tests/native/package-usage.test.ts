/**
 * Export leva só os materiais (SPEC-0641 §6) e modelos (SPEC-0831) de pacote que o jogo cita.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
// @ts-expect-error — módulo .mjs do toolchain do export, sem .d.ts
import { usedPackageAssets, assertPackageModels, packageAssetFilter } from '../../native/scripts/package-usage.mjs';
// @ts-expect-error — idem
import { cookAssets } from '../../native/scripts/cook-assets.mjs';

let game: string;
const put = (rel: string, text = 'x'): void => {
  const f = join(game, rel);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, text);
};

beforeEach(() => {
  game = mkdtempSync(join(tmpdir(), 'cortex-game-'));
  for (const m of ['grass01', 'clay', 'salt']) {
    put(`assets/packages/cortex-yughues-ground-textures/materials/${m}/color.jpg`);
    put(`assets/packages/cortex-yughues-ground-textures/materials/${m}/normal.png`);
  }
  put('assets/packages/cortex-yughues-ground-textures/cortex-package.json', '{}');
  put('assets/textures/grass.png');
  // a cena cita a COR do grass01; o código cita o clay; salt não aparece em lugar nenhum
  put('scenes/fase1.json', JSON.stringify({ terrainPaint: { t: { layers: [{ url: 'assets/packages/cortex-yughues-ground-textures/materials/grass01/color.jpg' }] } } }));
  put('src/main.ts', "const t = '/assets/packages/cortex-yughues-ground-textures/materials/clay/color.jpg';");
  // citação dentro de node_modules/vendor não conta
  put('node_modules/x/index.js', "'packages/cortex-yughues-ground-textures/materials/salt/color.jpg'");
});
afterEach(() => rmSync(game, { recursive: true, force: true }));

describe('package-usage', () => {
  it('acha os materiais citados por cena e código, ignorando node_modules', () => {
    expect([...usedPackageAssets(game).materials].sort()).toEqual([
      'cortex-yughues-ground-textures/clay',
      'cortex-yughues-ground-textures/grass01',
    ]);
  });

  it('filtro: material inteiro entra, resto do pacote fica fora, asset solto sempre entra', () => {
    const inc = packageAssetFilter(usedPackageAssets(game));
    expect(inc('packages\\cortex-yughues-ground-textures\\materials\\grass01\\normal.png')).toBe(true);
    expect(inc('packages/cortex-yughues-ground-textures/materials/salt/color.jpg')).toBe(false);
    expect(inc('packages/cortex-yughues-ground-textures/cortex-package.json')).toBe(false);
    expect(inc('textures/grass.png')).toBe(true);
  });

  it('cookAssets com o filtro copia só o usado', async () => {
    const out = join(game, 'cooked');
    const stats = await cookAssets(join(game, 'assets'), out, join(game, '.cache'), undefined,
      packageAssetFilter(usedPackageAssets(game)));
    const pkg = join(out, 'packages/cortex-yughues-ground-textures');
    expect(existsSync(join(pkg, 'materials/grass01/normal.png'))).toBe(true);
    expect(existsSync(join(pkg, 'materials/clay/color.jpg'))).toBe(true);
    expect(existsSync(join(pkg, 'materials/salt'))).toBe(false);
    expect(existsSync(join(out, 'textures/grass.png'))).toBe(true);
    expect(stats.skipped).toBe(3); // salt (2) + manifesto
  });

  describe('modelos (SPEC-0831)', () => {
    beforeEach(() => {
      for (const m of ['caverna', 'subsolo/lago', 'sobra']) put(`assets/packages/meu-jogo-models/${m}.glb`);
      put('scenes/subsolo.json', JSON.stringify({ nodes: [{ url: 'assets/packages/meu-jogo-models/caverna.glb' }] }));
      put('assets/scene-data.json', JSON.stringify({ added: [{ url: '/assets/packages/meu-jogo-models/subsolo/lago.glb?v=2' }] }));
      put('.cortex/velho.json', JSON.stringify({ url: 'assets/packages/meu-jogo-models/sobra.glb' }));
    });

    it('entra o .glb citado pela cena e pelo overlay; o resto e o cache ficam fora', () => {
      const used = usedPackageAssets(game);
      expect([...used.models].sort()).toEqual(['meu-jogo-models/caverna.glb', 'meu-jogo-models/subsolo/lago.glb']);
      const inc = packageAssetFilter(used);
      expect(inc('packages\\meu-jogo-models\\subsolo\\lago.glb')).toBe(true);
      expect(inc('packages/meu-jogo-models/caverna.glb')).toBe(true);
      expect(inc('packages/meu-jogo-models/sobra.glb')).toBe(false);
    });

    it('comentário e teste não contam; URL com // e extensão maiúscula contam', () => {
      put('src/fase.ts', [
        "// antes: 'assets/packages/meu-jogo-models/comentado.glb'",
        "/* e 'assets/packages/meu-jogo-models/bloco.glb' */",
        "const a = 'https://x.y/assets/packages/meu-jogo-models/Torre.GLB' // 'assets/packages/meu-jogo-models/fim.glb'",
      ].join('\n'));
      put('tests/fase.ts', "'assets/packages/meu-jogo-models/pasta-de-teste.glb'");
      put('src/fase.test.ts', "'assets/packages/meu-jogo-models/arquivo-de-teste.glb'");
      expect([...usedPackageAssets(game).models].sort()).toEqual(['meu-jogo-models/Torre.GLB', 'meu-jogo-models/caverna.glb', 'meu-jogo-models/subsolo/lago.glb']);
    });

    it('/* dentro de aspas não abre comentário, e cena em pasta chamada test conta', () => {
      put('src/globs.ts', ["const all = 'fases/*.json'", "const a = \"assets/packages/meu-jogo-models/depois-do-glob.glb\"", '/* fim */'].join('\n'));
      put('scenes/test/arena.json', JSON.stringify({ url: 'assets/packages/meu-jogo-models/arena.glb' }));
      const { models } = usedPackageAssets(game);
      expect(models.has('meu-jogo-models/depois-do-glob.glb')).toBe(true);
      expect(models.has('meu-jogo-models/arena.glb')).toBe(true);
    });

    it('modelo citado e não instalado para o export, dizendo qual', () => {
      const assets = join(game, 'assets');
      expect(() => assertPackageModels(assets, usedPackageAssets(game))).not.toThrow();
      rmSync(join(assets, 'packages/meu-jogo-models/caverna.glb'));
      expect(() => assertPackageModels(assets, usedPackageAssets(game))).toThrow(/assets\/packages\/meu-jogo-models\/caverna\.glb.*Studio/);
    });
  });
});
