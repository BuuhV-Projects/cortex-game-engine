/** Sombra declarada no nó `vegetation` (SPEC-0830). */
import { describe, it, expect, vi } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type InstancedMesh, type Object3D } from 'three';
import { Scene } from '../../src/core/Scene.js';
import { buildScene } from '../../src/scene/SceneBuilder.js';
import { parseSceneNode, type SceneNode } from '../../src/scene/SceneDefinition.js';

vi.mock('../../src/scene/SceneAssets.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/scene/SceneAssets.js')>()),
  loadGLB: vi.fn(async () => {
    const scene = new Group();
    scene.add(new Mesh(new BoxGeometry(), new MeshBasicMaterial()), new Mesh(new BoxGeometry(), new MeshBasicMaterial()));
    return { scene, animations: [] };
  }),
}));

const MODEL = '/kit/arvore.glb';
type VegetationNode = Extract<SceneNode, { type: 'vegetation' }>;

async function shadowsOf(fields: Partial<VegetationNode>): Promise<{ cast: boolean[]; receive: boolean[] }> {
  const node = { type: 'vegetation', id: 'mata', instances: [0, 0, 0, 0, 1], ...fields } as VegetationNode;
  const { byId } = await buildScene(new Scene(), { version: 1, nodes: [node] });
  const meshes = (byId.get('mata') as Object3D).children as InstancedMesh[];
  expect(meshes.length).toBeGreaterThan(0);
  return { cast: meshes.map((m) => m.castShadow), receive: meshes.map((m) => m.receiveShadow) };
}

describe.each([['placeholder', {}], ['modelo', { model: MODEL }]] as const)('sombra da vegetação: %s', (_, base) => {
  it('sem os campos, projeta', async () => {
    expect((await shadowsOf(base)).cast).not.toContain(false);
  });

  it('castShadow: false cala todas as sub-malhas', async () => {
    expect((await shadowsOf({ ...base, castShadow: false })).cast).not.toContain(true);
  });

  it('receiveShadow: false não mexe em quem projeta', async () => {
    const { cast, receive } = await shadowsOf({ ...base, receiveShadow: false });
    expect(receive).not.toContain(true);
    expect(cast).not.toContain(false);
  });
});

it('o schema guarda os campos: o nó gravado pelo editor passa por ele', () => {
  expect(parseSceneNode({ type: 'vegetation', id: 'mata', castShadow: false, receiveShadow: false })).toMatchObject({ castShadow: false, receiveShadow: false });
});
