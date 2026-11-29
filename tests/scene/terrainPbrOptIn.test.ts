/**
 * SPEC-0780 — terreno PBR opt-in no Studio (TSL) e no `Terrain.setPaint`.
 *
 * O que estes testes travam: sem os campos novos o material não ganha `normalNode`/`roughnessNode`/`metalnessNode` e
 * o grafo do `colorNode` é o de antes (impressão digital do grafo anterior à SPEC-0780); com os campos, os nós
 * existem; o `setPaint` remonta o material só quando as opções mudam e o `getPaint` devolve os campos (e nenhum a
 * mais sem eles); normal/ARM sobem lineares, a cor sRGB, e a anisotropia da pintura chega às texturas.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { DataTexture, NoColorSpace, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { buildTerrainSplatMaterial } from '../../src/scene/terrainSplatMaterial.js';
import { Terrain } from '../../src/scene/Terrain.js';
import { clearTerrainLayerTextures } from '../../src/scene/terrainLayerTextures.js';

afterEach(() => {
  clearTerrainLayerTextures();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Impressão digital estrutural de um grafo TSL (tipo, operador, método, valor e filhos; sem ids). */
function fingerprint(root: unknown): string {
  const ids = new Map<unknown, number>();
  const out: string[] = [];
  type GraphNode = { getChildren(): Iterable<GraphNode>; op?: string; method?: string; nodeType?: string; property?: string; value?: unknown };
  const walk = (n: GraphNode): number => {
    const known = ids.get(n);
    if (known !== undefined) return known;
    const id = ids.size;
    ids.set(n, id);
    const kids = [...n.getChildren()].map(walk);
    const v = typeof n.value === 'number' || typeof n.value === 'boolean' ? n.value : '';
    out.push(`${id}:${n.constructor.name}:${n.op ?? ''}:${n.method ?? ''}:${n.nodeType ?? ''}:${n.property ?? ''}:${v}:[${kids.join(',')}]`);
    return id;
  };
  walk(root as GraphNode);
  return createHash('sha256').update(out.join('\n')).digest('hex');
}
/** O `colorNode` de antes da SPEC-0780. */
const COLOR_GRAPH_BEFORE = '09a95453d7b25c32a36591fb180bf5944cbfef2b7165844f22615e901333bd88';

const splat = (): DataTexture => new DataTexture(new Uint8Array(4), 1, 1);
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const SPLAT_BYTES = new Uint8Array(16);
type PaintNodes = { painter: { built: ReturnType<typeof buildTerrainSplatMaterial> } };

describe('terreno PBR opt-in (SPEC-0780)', () => {
  it('sem opção: sem normal/roughness/metalness e o mesmo grafo de cor', () => {
    const { material, normals, arms, roughness } = buildTerrainSplatMaterial(splat());
    expect(material.normalNode).toBeNull();
    expect(material.roughnessNode).toBeNull();
    expect(material.metalnessNode).toBeNull();
    expect([normals.length, arms.length, roughness.length]).toEqual([0, 0, 0]);
    expect(fingerprint(material.colorNode)).toBe(COLOR_GRAPH_BEFORE);
  });

  it('com opção: os nós existem; o anti-ladrilho muda só o grafo de cor', () => {
    const all = buildTerrainSplatMaterial(splat(), { normal: true, arm: true, roughness: true });
    expect(all.material.normalNode).not.toBeNull();
    expect(all.material.roughnessNode).not.toBeNull();
    expect(all.material.metalnessNode).not.toBeNull();
    expect([all.normals.length, all.arms.length, all.roughness.length]).toEqual([4, 4, 4]);
    expect(fingerprint(all.material.colorNode)).toBe(COLOR_GRAPH_BEFORE);
    const rough = buildTerrainSplatMaterial(splat(), { roughness: true });
    expect(rough.material.roughnessNode).not.toBeNull();
    expect(rough.material.metalnessNode).toBeNull();
    expect(rough.material.normalNode).toBeNull();
    const anti = buildTerrainSplatMaterial(splat(), { antiTile: true });
    expect(fingerprint(anti.material.colorNode)).not.toBe(COLOR_GRAPH_BEFORE);
    expect(anti.material.normalNode).toBeNull();
  });

  it('setPaint sem os campos: getPaint igual ao de antes e material sem nós novos', () => {
    const t = new Terrain({ size: 10, resolution: 4 });
    t.setPaint({ layers: [{ url: 'a.png', repeat: 2 }], size: 2, splat: SPLAT_BYTES });
    const paint = t.getPaint()!;
    expect(Object.keys(paint).sort()).toEqual(['layers', 'size', 'splat']);
    expect(paint.layers).toEqual([{ url: 'a.png', repeat: 2 }]);
    const m = t.mesh.material as { normalNode: unknown; roughnessNode: unknown };
    expect(m.normalNode).toBeNull();
    expect(m.roughnessNode).toBeNull();
  });

  it('setPaint com os campos: remonta o material, guarda e devolve tudo, rugosidade ao vivo', () => {
    const t = new Terrain({ size: 10, resolution: 4 });
    t.setPaint({ layers: [{ url: 'a.png', repeat: 2 }], size: 2, splat: SPLAT_BYTES });
    const plain = t.mesh.material;
    const layers = [{ url: 'a.png', repeat: 2, normal: 'a_n.png', roughness: 0.7 }, { url: 'b.png', repeat: 3 }];
    t.setPaint({ layers, size: 2, splat: SPLAT_BYTES, anisotropy: 8, antiTile: true });
    expect(t.mesh.material).not.toBe(plain);
    const m = t.mesh.material as { normalNode: unknown; roughnessNode: unknown; metalnessNode: unknown };
    expect(m.normalNode).not.toBeNull();
    expect(m.roughnessNode).not.toBeNull();
    expect(m.metalnessNode).toBeNull();
    expect(t.getPaint()).toMatchObject({ layers, anisotropy: 8, antiTile: true });
    const built = (t as unknown as PaintNodes).painter.built;
    expect(built.roughness.map((r) => r.value)).toEqual([0.7, 1, 1, 1]);
    // mesmas opções: o material fica
    const same = t.mesh.material;
    t.setPaint({ layers, size: 2, splat: SPLAT_BYTES, anisotropy: 8, antiTile: true });
    expect(t.mesh.material).toBe(same);
  });

  it('normal/ARM sobem lineares, a cor sRGB, com a anisotropia da pintura nos nós', async () => {
    vi.stubGlobal('document', {}); // o carregamento só roda com DOM
    const loaded = new Map<string, Texture>();
    vi.spyOn(TextureLoader.prototype, 'loadAsync').mockImplementation(async (url: string) => {
      const tex = new Texture();
      loaded.set(url, tex);
      return tex as never;
    });
    const t = new Terrain({ size: 10, resolution: 4 });
    t.setPaint({ layers: [{ url: 'c.png', repeat: 1, normal: 'n.png', arm: 'arm.png' }], size: 2, splat: SPLAT_BYTES, anisotropy: 8 });
    await settle();
    expect(loaded.get('c.png')!.colorSpace).toBe(SRGBColorSpace);
    expect(loaded.get('n.png')!.colorSpace).toBe(NoColorSpace);
    expect(loaded.get('arm.png')!.colorSpace).toBe(NoColorSpace);
    for (const url of ['c.png', 'n.png', 'arm.png']) expect(loaded.get(url)!.anisotropy).toBe(8);
    const built = (t as unknown as PaintNodes).painter.built;
    expect(built.layers[0]!.value).toBe(loaded.get('c.png'));
    expect(built.normals[0]!.value).toBe(loaded.get('n.png'));
    expect(built.arms[0]!.value).toBe(loaded.get('arm.png'));

    // outro terreno com a mesma URL sem anisotropia: outra textura, a do three (1)
    const plain = new Terrain({ size: 10, resolution: 4 });
    loaded.clear();
    plain.layerFor('c.png');
    await settle();
    expect(loaded.get('c.png')!.anisotropy).toBe(1);
  });

  it('normalRough: nós de normal e rugosidade, e substitui normal/arm da camada (precedência)', () => {
    const nr = buildTerrainSplatMaterial(splat(), { normalRough: true });
    expect(nr.material.normalNode).not.toBeNull();
    expect(nr.material.roughnessNode).not.toBeNull();
    expect(nr.material.metalnessNode).toBeNull();
    expect([nr.normals.length, nr.arms.length, nr.normalRoughs.length, nr.roughness.length]).toEqual([0, 0, 4, 4]);
    expect(fingerprint(nr.material.colorNode)).toBe(COLOR_GRAPH_BEFORE);

    const t = new Terrain({ size: 10, resolution: 4 });
    const layers = [{ url: 'a.png', repeat: 1, normal: 'a_n.png', arm: 'a_arm.png', normalRough: 'a_nr.png' }];
    t.setPaint({ layers, size: 2, splat: SPLAT_BYTES });
    const built = (t as unknown as PaintNodes).painter.built;
    expect(built.options).toEqual({ normalRough: true });
    expect(t.getPaint()!.layers).toEqual(layers);
  });
});
