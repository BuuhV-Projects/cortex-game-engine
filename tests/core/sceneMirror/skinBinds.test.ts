import { afterEach, describe, expect, it } from 'vitest';
import {
  Bone,
  BufferGeometry,
  DetachedBindMode,
  Float32BufferAttribute,
  Group,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from 'three';
import { NativeSceneMirror } from '../../../src/core/NativeSceneMirror.js';

/** Capacidade da ponte falsa (nós). */
const CAPACITY = 32;
const MAT4 = 16;
/** Linha de sincronização do host (`scene_mirror.h`). */
const SYNC_FLOATS = 12;
/** Tolerância de comparação de ponto flutuante. */
const EPS = 1e-9;
/** Deslocamento e giro do personagem depois do bind. */
const MOVE = new Vector3(12, 0.5, -7);
const TURN_Y = Math.PI * 0.75;
/** Vértice de prova, preso ao osso. */
const PROBE_VERTEX = new Vector3(0.2, 1.1, 0.05);
const BONE_HEIGHT = 1;

/**
 * Ponte falsa: o `update` compõe o `matrixWorld` de toda a cena por fora do
 * `updateMatrixWorld` do `three`, como o C++ faz (o `elements` de cada nó é a
 * fatia de `Float64Array` entregue pelo `worldMatrices`).
 */
function installFakeBridge(scene: Scene): void {
  const matrices = new Float64Array(CAPACITY * MAT4);
  const sync = new Float64Array(CAPACITY * SYNC_FLOATS);
  const compose = (no: Object3D) => {
    no.updateMatrix();
    if (no.parent) no.matrixWorld.multiplyMatrices(no.parent.matrixWorld, no.matrix);
    else no.matrixWorld.copy(no.matrix);
    no.children.forEach(compose);
  };
  (globalThis as Record<string, unknown>)['__cortexSceneMirror'] = {
    build: () => true,
    worldMatrices: () => matrices,
    syncBuffer: () => sync,
    update: (changed: number) => {
      compose(scene);
      return changed;
    },
  };
}

afterEach(() => {
  delete (globalThis as Record<string, unknown>)['__cortexSceneMirror'];
});

/** Personagem: raiz com um osso e uma malha skinada de um vértice, já em bind. */
function makeRig(scene: Scene) {
  const root = new Group();
  const bone = new Bone();
  bone.position.y = BONE_HEIGHT;
  root.add(bone);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(PROBE_VERTEX.toArray(), 3));
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute([0, 0, 0, 0], 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute([1, 0, 0, 0], 4));
  const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial());
  root.add(mesh);
  scene.add(root);
  scene.updateMatrixWorld(true);
  mesh.bind(new Skeleton([bone]));
  return { root, bone, mesh };
}

/** Move/gira o personagem e dobra o osso — o quadro de jogo. */
function animate(rig: ReturnType<typeof makeRig>): void {
  rig.root.position.copy(MOVE);
  rig.root.rotation.y = TURN_Y;
  rig.bone.rotation.x = TURN_Y / 3;
}

/** Posição final do vértice de prova no mundo, como o skinning a desenha. */
function skinnedWorld(mesh: SkinnedMesh): Vector3 {
  return mesh.applyBoneTransform(0, PROBE_VERTEX.clone()).applyMatrix4(mesh.matrixWorld);
}

/** O que o `three` daria no navegador: a mesma cena, com o `updateMatrixWorld` dele. */
function browserReference() {
  const scene = new Scene();
  const rig = makeRig(scene);
  animate(rig);
  scene.updateMatrixWorld();
  return { inverse: rig.mesh.bindMatrixInverse.clone(), vertex: skinnedWorld(rig.mesh) };
}

function mirroredRig() {
  const scene = new Scene();
  const rig = makeRig(scene);
  installFakeBridge(scene);
  const mirror = new NativeSceneMirror();
  expect(mirror.install(scene)).toBe(true);
  animate(rig);
  return { scene, rig, mirror, camera: new PerspectiveCamera() };
}

function expectSameMatrix(a: Matrix4, b: Matrix4): void {
  for (let i = 0; i < MAT4; i++) expect(a.elements[i]).toBeCloseTo(b.elements[i]!, 9);
}

describe('SPEC-0782: bind do SkinnedMesh no espelho', () => {
  it('sem o passo o vértice sairia deslocado (o bug), com ele bate com o navegador', () => {
    const ref = browserReference();
    const { rig, mirror, camera } = mirroredRig();
    const staleInverse = rig.mesh.bindMatrixInverse.clone();

    mirror.update(camera);

    // O bug: bind velho sobre o matrixWorld novo leva a translação em dobro.
    const stale = rig.mesh.applyBoneTransform(0, PROBE_VERTEX.clone());
    stale.applyMatrix4(rig.mesh.bindMatrixInverse.clone().invert()).applyMatrix4(staleInverse);
    expect(stale.applyMatrix4(rig.mesh.matrixWorld).distanceTo(ref.vertex)).toBeGreaterThan(1);

    expectSameMatrix(rig.mesh.bindMatrixInverse, ref.inverse);
    expect(skinnedWorld(rig.mesh).distanceTo(ref.vertex)).toBeLessThan(EPS);
  });

  it('o remendo antigo (updateMatrixWorld(true) no onBeforeRender) dá o mesmo resultado', () => {
    const ref = browserReference();
    const { rig, mirror, camera } = mirroredRig();
    mirror.update(camera);
    const world = rig.mesh.matrixWorld.clone();

    rig.root.updateMatrixWorld(true);

    expectSameMatrix(rig.mesh.matrixWorld, world);
    expectSameMatrix(rig.mesh.bindMatrixInverse, ref.inverse);
    expect(skinnedWorld(rig.mesh).distanceTo(ref.vertex)).toBeLessThan(EPS);
  });

  it('escondido (por ancestral) não paga; ao reaparecer o quadro seguinte acerta', () => {
    const ref = browserReference();
    const { rig, mirror, camera } = mirroredRig();
    const before = rig.mesh.bindMatrixInverse.clone();
    rig.root.visible = false;
    mirror.update(camera);
    expectSameMatrix(rig.mesh.bindMatrixInverse, before);

    rig.root.visible = true;
    mirror.update(camera);
    expectSameMatrix(rig.mesh.bindMatrixInverse, ref.inverse);
  });

  it('modo detached não é tocado; malha removida sai do registro', () => {
    const { scene, rig, mirror, camera } = mirroredRig();
    rig.mesh.bindMode = DetachedBindMode;
    const before = rig.mesh.bindMatrixInverse.clone();
    mirror.update(camera);
    expectSameMatrix(rig.mesh.bindMatrixInverse, before);

    const skins = (mirror as unknown as { _skins: { size: number } })._skins;
    expect(skins.size).toBe(1);
    scene.remove(rig.root);
    expect(skins.size).toBe(0);
  });
});
