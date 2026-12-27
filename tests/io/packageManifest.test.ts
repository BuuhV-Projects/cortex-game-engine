/**
 * Manifesto de pacote de textura (SPEC-0641): validação e itens do seletor.
 */
import { describe, it, expect } from 'vitest';
import { parsePackageManifest, packageMaterialPicks } from '../../src/io/packages/manifest.js';

const base = () => ({
  schema: 1,
  id: 'cortex-yughues-ground-textures',
  kind: 'textures',
  name: 'Yughues — Ground',
  version: '1.0.0',
  license: { spdx: 'LicenseRef-Unity-Asset-Store-EULA', redistributable: false },
  materials: [
    {
      id: 'grass01',
      name: 'Grass 01',
      size: 1024,
      maps: { color: 'materials/grass01/color.jpg', normal: 'materials/grass01/normal.png', roughness: 'materials/grass01/roughness.png' },
    },
    { id: 'lava', name: 'Lava', size: 1024, maps: { emissive: 'materials/lava/emissive.jpg' } },
    { id: 'snow', name: 'Snow', size: 1024, maps: { normal: 'materials/snow/normal.png' }, incomplete: true },
  ],
});

describe('parsePackageManifest', () => {
  it('aceita o manifesto do pacote e aplica defaults', () => {
    const m = parsePackageManifest(base());
    expect(m.materials[0].tiling).toBe(1);
    expect(m.materials[0].tags).toEqual([]);
    expect(m.materials[2].incomplete).toBe(true);
  });

  it('recusa material completo sem cor nem emissivo', () => {
    const raw = base();
    raw.materials[2] = { id: 'snow', name: 'Snow', size: 1024, maps: { normal: 'materials/snow/normal.png' } } as never;
    expect(() => parsePackageManifest(raw)).toThrow(/color.*emissive/);
  });

  it('recusa caminho que sai da pasta do pacote', () => {
    const raw = base();
    raw.materials[0].maps.color = '../../evil.jpg';
    expect(() => parsePackageManifest(raw)).toThrow(/relativo/);
  });

  it('recusa versão fora de X.Y.Z e kind desconhecido', () => {
    expect(() => parsePackageManifest({ ...base(), version: 'latest' })).toThrow(/version/);
    expect(() => parsePackageManifest({ ...base(), kind: 'sounds' })).toThrow(/kind/);
  });

  it('aceita pacote de animações com as bibliotecas e sem materiais (SPEC-0775)', () => {
    const { materials: _materials, ...rest } = base();
    const m = parsePackageManifest({ ...rest, id: 'cortex-mixamo-animations', kind: 'animations', animations: [{ id: 'mixamo', name: 'Mixamo', glb: 'mixamo.glb' }] });
    expect(m.animations).toEqual([{ id: 'mixamo', name: 'Mixamo', glb: 'mixamo.glb' }]);
    expect(m.materials).toEqual([]);
    expect(parsePackageManifest(base()).animations).toEqual([]);
  });

  it('pacote de animações: recusa sem biblioteca, com material, e biblioteca que não é .glb ou sai da pasta', () => {
    const { materials, ...rest } = base();
    const anim = (animations: unknown[], extra: object = {}): unknown => ({ ...rest, kind: 'animations', animations, ...extra });
    expect(() => parsePackageManifest(anim([]))).toThrow(/animations: pacote de animações precisa de pelo menos uma biblioteca/);
    expect(() => parsePackageManifest(anim([{ id: 'a', name: 'A', glb: 'a.glb' }], { materials }))).toThrow(/não traz materiais/);
    expect(() => parsePackageManifest(anim([{ id: 'a', name: 'A', glb: 'a.fbx' }]))).toThrow(/a biblioteca é um \.glb/);
    expect(() => parsePackageManifest(anim([{ id: 'a', name: 'A', glb: '../a.glb' }]))).toThrow(/relativo/);
    expect(() => parsePackageManifest({ ...base(), animations: [{ id: 'a', name: 'A', glb: 'a.glb' }] })).toThrow(/pacote de textura não traz bibliotecas/);
  });

  it('pacote de modelos: aceita os .glb e recusa vazio, outro formato e lista de outro tipo (SPEC-0831)', () => {
    const { materials, ...rest } = base();
    const pack = (models: unknown[], extra: object = {}): unknown => ({ ...rest, id: 'meu-jogo-models', kind: 'models', models, ...extra });
    const cave = { id: 'caverna', name: 'Caverna', glb: 'subsolo/caverna.glb' };
    expect(parsePackageManifest(pack([cave]))).toMatchObject({ models: [cave], materials: [], animations: [] });
    expect(parsePackageManifest(base()).models).toEqual([]);
    expect(() => parsePackageManifest(pack([]))).toThrow(/precisa de pelo menos um modelo/);
    expect(() => parsePackageManifest(pack([{ ...cave, glb: 'caverna.fbx' }]))).toThrow(/o modelo é um \.glb/);
    expect(() => parsePackageManifest(pack([{ ...cave, glb: '../caverna.glb' }]))).toThrow(/relativo/);
    expect(() => parsePackageManifest(pack([cave], { materials }))).toThrow(/não traz materiais nem animações/);
    expect(() => parsePackageManifest({ ...base(), models: [cave] })).toThrow(/só o pacote de modelos traz modelos/);
  });

  it('valida o sha256 do archive', () => {
    expect(() =>
      parsePackageManifest({ ...base(), archive: { file: 'x.zip', sha256: 'abc', bytes: 1 } }),
    ).toThrow(/archive\.sha256/);
  });
});

describe('packageMaterialPicks', () => {
  it('um item por material com cor, com URLs relativas à pasta do pacote', () => {
    const picks = packageMaterialPicks(parsePackageManifest(base()), '/assets/packages/cortex-yughues-ground-textures');
    expect(picks).toHaveLength(1);
    expect(picks[0]).toEqual({
      name: 'Grass 01',
      thumb: '/assets/packages/cortex-yughues-ground-textures/materials/grass01/color.jpg',
      group: 'Yughues — Ground',
      value: {
        diffuse: '/assets/packages/cortex-yughues-ground-textures/materials/grass01/color.jpg',
        normal: '/assets/packages/cortex-yughues-ground-textures/materials/grass01/normal.png',
        roughness: '/assets/packages/cortex-yughues-ground-textures/materials/grass01/roughness.png',
      },
    });
  });
});
