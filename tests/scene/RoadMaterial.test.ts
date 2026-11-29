/**
 * SPEC-0780 (estrada): material PBR opt-in. Sem os campos, só `map` e rugosidade 0,95; com eles, normalMap,
 * roughnessMap e metalnessMap (a mesma ARM) vindos do cache linear.
 */
import { describe, it, expect, vi } from 'vitest';
import { Group, Mesh, MeshStandardMaterial, type Texture } from 'three';
import type { RoadNode } from '../../src/scene/SceneDefinition.js';

const { loaded, dataUrls } = vi.hoisted(() => ({ loaded: new Map<string, Texture>(), dataUrls: [] as string[] }));
vi.mock('../../src/scene/roadTextures.js', async () => {
  const three = await import('three');
  const get = (url: string): Promise<Texture> => {
    if (!loaded.has(url)) loaded.set(url, new three.Texture());
    return Promise.resolve(loaded.get(url)!);
  };
  return {
    roadTexture: get,
    roadDataTexture: (url: string) => {
      dataUrls.push(url);
      return get(url);
    },
    clearRoadTextures: () => undefined,
  };
});

import { applyRoad, ROAD_DEFAULT_ROUGHNESS } from '../../src/scene/RoadBuild.js';

const node = (extra: Partial<RoadNode> = {}): RoadNode =>
  ({ type: 'road', id: 'r', points: [[0, 0, 0], [0, 0, 20]], grade: 'points', texture: 'asfalto.png', ...extra }) as RoadNode;

/** Monta a estrada e deixa as cargas (promessas já resolvidas) chegarem ao material. */
async function build(n: RoadNode): Promise<Mesh> {
  const mesh = new Mesh();
  await applyRoad(mesh, n, new Group(), []);
  await new Promise((r) => setTimeout(r, 0));
  return mesh;
}

describe('material da estrada (SPEC-0780)', () => {
  it('sem os campos: só map e rugosidade 0,95, sem textura de dado', async () => {
    dataUrls.length = 0;
    const m = (await build(node())).material as MeshStandardMaterial;
    expect(m.map).toBe(loaded.get('asfalto.png'));
    expect(m.roughness).toBe(ROAD_DEFAULT_ROUGHNESS);
    expect(m.metalness).toBe(0);
    expect(m.normalMap).toBeNull();
    expect(m.roughnessMap).toBeNull();
    expect(m.metalnessMap).toBeNull();
    expect(dataUrls).toEqual([]);
  });

  it('com normal e ARM: normalMap, roughnessMap = metalnessMap = ARM e rugosidade pedida', async () => {
    const mesh = await build(node({ normalTexture: 'n.png', normalScale: 0.6, armTexture: 'arm.png', roughness: 0.8 }));
    const m = mesh.material as MeshStandardMaterial;
    expect(m.normalMap).toBe(loaded.get('n.png'));
    expect(m.normalScale.x).toBeCloseTo(0.6);
    expect(m.normalScale.y).toBeCloseTo(0.6);
    expect(m.roughnessMap).toBe(loaded.get('arm.png'));
    expect(m.metalnessMap).toBe(m.roughnessMap);
    expect(m.metalness).toBe(1);
    expect(m.roughness).toBeCloseTo(0.8);
    expect(m.aoMap).toBeNull();
  });

  it('uvAcross meters chega na geometria', async () => {
    const mesh = await build(node({ width: 8, tile: 4, uvAcross: 'meters' }));
    expect(Math.abs(mesh.geometry.getAttribute('uv').getX(0))).toBeCloseTo(1, 6);
  });
});
