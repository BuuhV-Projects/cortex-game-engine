/**
 * Merge da geometria estática (SPEC-0121): funde malhas paradas por material com
 * transform baked; preserva `cortexSolid`; NÃO toca subárvore dinâmica (script/
 * player/animada), skinned, vegetação, terreno, água nem invisível.
 */
import { describe, it, expect } from 'vitest';
import {
  Object3D,
  Mesh,
  SkinnedMesh,
  InstancedMesh,
  Group,
  BoxGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  DirectionalLight,
  Vector3,
  Box3,
} from 'three';
import { mergeStaticScene, wrapStaticInBundle } from '../../src/scene/StaticMerge.js';
import { World } from '../../src/ecs/World.js';
import { TransformComponent } from '../../src/components/TransformComponent.js';
import { Object3DComponent } from '../../src/components/Object3DComponent.js';
import { Collider2DComponent } from '../../src/components/Collider2DComponent.js';
import { CharacterBodyComponent } from '../../src/components/CharacterBodyComponent.js';
import { ScriptComponent } from '../../src/components/ScriptComponent.js';

function box(mat: MeshBasicMaterial | MeshStandardMaterial, x = 0): Mesh {
  const m = new Mesh(new BoxGeometry(1, 1, 1), mat);
  m.position.x = x;
  return m;
}

function countMeshes(root: Object3D): number {
  let n = 0;
  root.traverse((o) => {
    if ((o as Mesh).isMesh) n++;
  });
  return n;
}

describe('mergeStaticScene', () => {
  it('funde malhas de mesmo material em 1 e preserva as posições (baked)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial({ color: 0x00ff00 });
    root.add(box(mat, 0), box(mat, 5), box(mat, -3));
    const stats = mergeStaticScene(root);
    expect(stats.merged).toBe(3);
    expect(stats.groups).toBe(1);
    expect(countMeshes(root)).toBe(1);
    const merged = root.children.find((c) => (c as Mesh).isMesh) as Mesh;
    merged.geometry.computeBoundingBox();
    const bb = merged.geometry.boundingBox!;
    expect(bb.min.x).toBeCloseTo(-3.5); // box em x=-3 (meia aresta 0.5)
    expect(bb.max.x).toBeCloseTo(5.5); // box em x=5
  });

  it('materiais diferentes viram grupos diferentes; grupo de 1 fica como está', () => {
    const root = new Object3D();
    const verde = new MeshBasicMaterial({ color: 0x00ff00 });
    const azul = new MeshBasicMaterial({ color: 0x0000ff });
    const unico = new MeshStandardMaterial({ color: 0xffffff });
    root.add(box(verde, 0), box(verde, 2), box(azul, 4), box(azul, 6), box(unico, 8));
    const stats = mergeStaticScene(root);
    expect(stats.groups).toBe(2); // verde + azul
    expect(stats.merged).toBe(4);
    expect(stats.kept).toBe(1); // o standard sozinho não vale o bake
    expect(countMeshes(root)).toBe(3); // 2 fundidas + 1 original
  });

  it('preserva cortexSolid no grupo (parede do Character sobrevive)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const a = box(mat, 0);
    const b = box(mat, 2);
    a.userData['cortexSolid'] = true;
    b.userData['cortexSolid'] = true;
    const c = box(mat, 4); // NÃO sólido — não pode cair no mesmo grupo
    root.add(a, b, c);
    mergeStaticScene(root);
    const merged = root.children.filter((o) => (o as Mesh).isMesh) as Mesh[];
    const solid = merged.find((m) => m.userData['cortexSolid'] === true);
    const plain = merged.find((m) => m.userData['cortexSolid'] !== true);
    expect(solid).toBeDefined();
    expect(plain).toBeDefined(); // o não-sólido ficou de fora do grupo sólido
  });

  it('preserva cortexRoad no grupo (chão do veículo montado DEPOIS do build, SPEC-0316)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const street = new Object3D();
    street.userData['cortexRoad'] = true; // herdado pelo ancestral, como a cidade marca
    street.add(box(mat, 0), box(mat, 2));
    root.add(street, box(mat, 4), box(mat, 6)); // mesmo material, NÃO é rua
    mergeStaticScene(root);
    const merged = root.children.filter((o) => (o as Mesh).isMesh) as Mesh[];
    expect(merged).toHaveLength(2); // rua e não-rua em grupos separados
    expect(merged.filter((m) => m.userData['cortexRoad'] === true)).toHaveLength(1);
  });

  it('NÃO funde: skinned, invisível, vegetação, terreno, água', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const skinned = new SkinnedMesh(new BoxGeometry(1, 1, 1), mat);
    const invisible = box(mat, 1);
    invisible.visible = false;
    const veg = box(mat, 2);
    veg.userData['cortexVegetationSub'] = true;
    const terr = box(mat, 3);
    terr.userData['cortexTerrain'] = {};
    const water = box(mat, 4);
    water.userData['cortexWater'] = true;
    root.add(skinned, invisible, veg, terr, water);
    const stats = mergeStaticScene(root);
    expect(stats.merged).toBe(0);
    expect(stats.groups).toBe(0);
    expect(countMeshes(root)).toBe(5);
  });

  it('NÃO funde a subárvore marcada pelo jogo com cortexDynamic (carro criado em código, SPEC-0316)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const car = new Group();
    car.userData['cortexDynamic'] = true; // marcado na RAIZ: carroceria e rodas ficam de fora
    car.add(box(mat, 0), box(mat, 1));
    root.add(car, box(mat, 5), box(mat, 6)); // cenário do mesmo material continua fundindo
    const stats = mergeStaticScene(root);
    expect(stats.merged).toBe(2);
    expect(car.parent).toBe(root);
    expect(car.children).toHaveLength(2); // nada saiu do carro
  });

  it('NÃO funde o nó da cena com dynamic: true, nem a subárvore dele (SPEC-0799)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const gate = new Group();
    gate.name = 'portao';
    gate.userData['cortexNodeDef'] = { id: 'portao', type: 'model', url: 'g.glb', dynamic: true };
    gate.add(box(mat, 0), box(mat, 1));
    const road = box(mat, 2);
    road.name = 'estrada';
    road.userData['cortexNodeDef'] = { id: 'estrada', type: 'road', dynamic: false }; // false = funde normal
    root.add(gate, road, box(mat, 5));
    const stats = mergeStaticScene(root);
    expect(stats.merged).toBe(2); // estrada + a caixa solta; o portão fica
    expect(root.getObjectByName('portao')?.children).toHaveLength(2);
    expect(root.getObjectByName('estrada')).toBeUndefined();
  });

  it('NÃO funde InstancedMesh (as instâncias sumiriam no bake), SPEC-0316', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const inst = new InstancedMesh(new BoxGeometry(1, 1, 1), mat, 3);
    root.add(inst, box(mat, 5));
    const stats = mergeStaticScene(root);
    expect(stats.merged).toBe(0);
    expect(inst.parent).toBe(root);
  });

  it('NÃO funde subárvores de entidades dinâmicas (script/character); estática com collider funde', () => {
    const root = new Object3D();
    const world = new World();
    const mat = new MeshBasicMaterial();

    const coin = box(mat, 0); // moeda: entidade com ScriptComponent (sem Object3DComponent)
    const coinE = world.createEntity();
    coinE.addComponent(new ScriptComponent(coin, [{ type: 'CoinScript' }]));

    const player = box(mat, 2); // character: dinâmico
    const pE = world.createEntity();
    pE.addComponent(new TransformComponent(2, 0, 0));
    pE.addComponent(new Object3DComponent(player));
    pE.addComponent(new CharacterBodyComponent());

    const plat1 = box(mat, 4); // plataformas estáticas (Transform+Object3D+Collider2D)
    const plat2 = box(mat, 6);
    for (const [obj, x] of [[plat1, 4], [plat2, 6]] as const) {
      const e = world.createEntity();
      e.addComponent(new TransformComponent(x, 0, 0));
      e.addComponent(new Object3DComponent(obj));
      e.addComponent(new Collider2DComponent(0.5, 0.5));
    }

    root.add(coin, player, plat1, plat2);
    const stats = mergeStaticScene(root, world);
    expect(stats.merged).toBe(2); // só as plataformas
    expect(stats.groups).toBe(1);
    // moeda e player continuam malhas próprias na cena
    expect(root.children).toContain(coin);
    expect(root.children).toContain(player);
  });

  it('não remove um pai fundível cujo filho não é fundível (filho não some da tela)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const parent = box(mat, 0);
    const dynamicChild = box(mat, 0);
    dynamicChild.position.set(0, 2, 0);
    dynamicChild.userData['cortexWater'] = true; // filho inelegível
    parent.add(dynamicChild);
    const sibling = box(mat, 5);
    root.add(parent, sibling);
    const stats = mergeStaticScene(root);
    // parent não pode sair (levaria o filho); sobra só sibling elegível → grupo de 1
    expect(stats.merged).toBe(0);
    expect(countMeshes(root)).toBe(3);
  });

  it('extraDynamicRoots preserva subárvores animadas (SceneAnimator)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const animated = box(mat, 0);
    const a = box(mat, 2);
    const b = box(mat, 4);
    root.add(animated, a, b);
    const stats = mergeStaticScene(root, undefined, [animated]);
    expect(stats.merged).toBe(2); // só a+b
    expect(root.children).toContain(animated);
  });

  it('raycast de chão enxerga a malha fundida na MESMA altura (física preservada)', () => {
    const root = new Object3D();
    const mat = new MeshBasicMaterial();
    const floorA = new Mesh(new BoxGeometry(10, 1, 10), mat);
    floorA.position.set(0, 1.5, 0); // topo em y=2
    const floorB = new Mesh(new BoxGeometry(10, 1, 10), mat);
    floorB.position.set(20, 1.5, 0);
    root.add(floorA, floorB);
    mergeStaticScene(root);
    const merged = root.children.find((c) => (c as Mesh).isMesh) as Mesh;
    merged.geometry.computeBoundingBox();
    expect(merged.geometry.boundingBox!.max.y).toBeCloseTo(2);
    expect(merged.getWorldPosition(new Vector3()).y).toBe(0); // baked: mesh na origem
  });
  // ADR-0220/SPEC-0221: gatilho (`collider.solid: false`) é objeto de jogo — o
  // jogo o mede, esconde e consome. Fundido, sobra um Group vazio: bbox vazio
  // (coleta nunca acerta) e `visible = false` não esconde nada (a arte foi pra
  // malha fundida). Foi o bug do poder do kart-racer no export nativo.
  it('deixa FORA o gatilho (Collider2D não-sólido) e continua fundindo o sólido', () => {
    const root = new Object3D();
    const world = new World();
    const mat = new MeshBasicMaterial();

    // Dois pickups iguais (grupo de 2 — fundiriam, se fossem cenário).
    const pickups = [0, 3].map((x) => {
      const group = new Object3D(); // o nó da cena (`item-box-*`)
      group.position.x = x;
      const art = box(mat);
      group.add(art);
      root.add(group);
      const e = world.createEntity();
      e.addComponent(new TransformComponent(x, 0, 0));
      e.addComponent(new Object3DComponent(group));
      e.addComponent(new Collider2DComponent(0.5, 0.5, false)); // solid = false
      return { group, art };
    });

    // Duas plataformas sólidas — o cenário que o merge existe pra fundir.
    const plats = [6, 9].map((x) => {
      const obj = box(mat, x);
      root.add(obj);
      const e = world.createEntity();
      e.addComponent(new TransformComponent(x, 0, 0));
      e.addComponent(new Object3DComponent(obj));
      e.addComponent(new Collider2DComponent(0.5, 0.5, true));
      return obj;
    });

    const stats = mergeStaticScene(root, world);

    expect(stats.merged).toBe(2); // só as plataformas
    for (const { group, art } of pickups) {
      expect(art.parent).toBe(group); // a arte continua sob o nó da cena
      expect(new Box3().setFromObject(group).isEmpty()).toBe(false); // bbox real
    }
    for (const obj of plats) expect(obj.parent).toBeNull(); // fundidas e removidas
  });

});

describe('wrapStaticInBundle (render bundles — M-perf-2b)', () => {
  function bundleOf(root: Object3D): Object3D | undefined {
    return root.children.find((c) => c.name === 'static-bundle');
  }

  it('põe as subárvores estáticas num static-bundle, preservando o world transform', () => {
    const root = new Object3D();
    const mat = new MeshStandardMaterial();
    const a = box(mat, 3);
    const b = box(mat, -5);
    root.add(a, b);
    const n = wrapStaticInBundle(root);
    expect(n).toBe(2);
    const bundle = bundleOf(root);
    expect(bundle).toBeDefined();
    expect(bundle!.children).toContain(a);
    expect(bundle!.children).toContain(b);
    // attach preserva a posição de mundo
    expect(a.getWorldPosition(new Vector3()).x).toBeCloseTo(3);
    expect(b.getWorldPosition(new Vector3()).x).toBeCloseTo(-5);
  });

  it('bundla geometria interleaved/qualquer estático (não exige fundível)', () => {
    const root = new Object3D();
    // dois materiais distintos (não fundiriam) — mas ambos bundláveis
    root.add(box(new MeshStandardMaterial({ color: 1 }), 0), box(new MeshStandardMaterial({ color: 2 }), 4));
    expect(wrapStaticInBundle(root)).toBe(2);
    expect(countMeshes(bundleOf(root)!)).toBe(2);
  });

  it('deixa FORA: luz, skinned, água/vegetação, invisível', () => {
    const root = new Object3D();
    const mat = new MeshStandardMaterial();
    const light = new DirectionalLight();
    const skinned = new SkinnedMesh(new BoxGeometry(1, 1, 1), mat);
    const water = box(mat, 1);
    water.userData['cortexWater'] = true;
    const invisible = box(mat, 2);
    invisible.visible = false;
    const ok = box(mat, 3);
    root.add(light, skinned, water, invisible, ok);
    const n = wrapStaticInBundle(root);
    expect(n).toBe(1); // só `ok`
    expect(bundleOf(root)!.children).toContain(ok);
    expect(root.children).toContain(light); // luz fica na cena
    expect(root.children).toContain(water);
  });

  it('deixa FORA subárvores de entidades dinâmicas (script/character)', () => {
    const root = new Object3D();
    const world = new World();
    const mat = new MeshStandardMaterial();
    const coin = box(mat, 0);
    world.createEntity().addComponent(new ScriptComponent(coin, [{ type: 'CoinScript' }]));
    const player = box(mat, 2);
    const pE = world.createEntity();
    pE.addComponent(new TransformComponent(2, 0, 0));
    pE.addComponent(new Object3DComponent(player));
    pE.addComponent(new CharacterBodyComponent());
    const wall = box(mat, 4); // estático
    root.add(coin, player, wall);
    const n = wrapStaticInBundle(root, world);
    expect(n).toBe(1); // só a parede
    expect(bundleOf(root)!.children).toContain(wall);
    expect(root.children).toContain(coin);
    expect(root.children).toContain(player);
  });

  it('sem nada estático, não cria bundle', () => {
    const root = new Object3D();
    root.add(new DirectionalLight());
    expect(wrapStaticInBundle(root)).toBe(0);
    expect(bundleOf(root)).toBeUndefined();
  });
});
