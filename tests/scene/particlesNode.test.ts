/**
 * Nó `particles` incompleto (SPEC-0829): campo ausente vale o padrão, e o `place` de um
 * objeto sem geometria visível usa a posição pedida como está.
 */
import { describe, it, expect } from 'vitest';
import { Group, InstancedMesh, MeshBasicMaterial, PlaneGeometry, Scene as ThreeScene } from 'three';
import { Scene } from '../../src/core/Scene.js';
import { buildScene } from '../../src/scene/SceneBuilder.js';
import { ParticleEmitter, spawnParticles } from '../../src/scene/Particles.js';
import { placeOnGround } from '../../src/scene/SceneAssets.js';

const FRAME = 1 / 60;
const PLACE = { x: 4, y: 2, z: -3 };

/** As matrizes das instâncias vivas não têm NaN nem infinito. */
const finiteMatrices = (mesh: InstancedMesh): boolean =>
  Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16)).every(Number.isFinite);

describe('nó `particles` só com o essencial', () => {
  it('emite por vários quadros, na posição pedida e sem NaN', async () => {
    const handle = await buildScene(new Scene(), {
      version: 1,
      nodes: [{ type: 'particles', id: 'brasa', place: PLACE, rate: 60, life: 10, size: 0.2, speed: 1 }],
    });
    const mesh = handle.byId.get('brasa') as InstancedMesh;
    expect(mesh.position.toArray()).toEqual([PLACE.x, PLACE.y, PLACE.z]);

    for (let i = 0; i < 30; i++) handle.update(FRAME);
    const halfSecond = mesh.count;
    expect(halfSecond).toBeGreaterThan(20);
    for (let i = 0; i < 30; i++) handle.update(FRAME);
    expect(mesh.count).toBeGreaterThan(halfSecond + 20); // não parou no primeiro quadro
    expect(finiteMatrices(mesh)).toBe(true);
    expect(mesh.matrixWorld.elements.every(Number.isFinite)).toBe(true);
  });
});

describe('padrões do emissor com `undefined` explícito', () => {
  it('`undefined` vale o mesmo que o campo ausente', () => {
    const fx = new ParticleEmitter({
      rate: 60, life: 10, max: undefined, loop: undefined, spread: undefined, gravity: undefined, drag: undefined,
    });
    for (let i = 0; i < 5; i++) fx.update(0.1);
    expect(fx.active).toBe(true);
    expect(fx.alive).toBeGreaterThan(20);
    expect(finiteMatrices(fx.object as InstancedMesh)).toBe(true);
    fx.dispose();
  });

  it('spawnParticles segue sendo evento com `loop: undefined`', () => {
    const fx = spawnParticles(new ThreeScene(), { rate: 60, loop: undefined });
    fx.update(0.1);
    expect(fx.active).toBe(false);
    fx.dispose();
  });
});

describe('placeOnGround de objeto sem geometria visível', () => {
  const empties = {
    'instanciado sem instâncias': () => {
      const mesh = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial(), 4);
      mesh.count = 0;
      return mesh;
    },
    'grupo vazio': () => new Group(),
  };

  it.each(Object.entries(empties))('%s: vai para a posição pedida, mesmo repetindo', (_name, make) => {
    const obj = make();
    placeOnGround(obj, PLACE);
    placeOnGround(obj, PLACE); // não acumula a posição anterior
    expect(obj.position.toArray()).toEqual([PLACE.x, PLACE.y, PLACE.z]);
  });
});
