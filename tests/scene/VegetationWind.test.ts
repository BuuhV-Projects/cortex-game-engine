/**
 * SPEC-0795 — vento na vegetação (navegador): desligado por padrão (o material do modelo, sem `positionNode`), ligado
 * clona e marca `userData.cortexWind`, atualizar não troca o clone, `null` volta ao original, e a esfera de culling
 * ganha a folga da amplitude.
 */
import { describe, it, expect } from 'vitest';
import { BoxGeometry, InstancedMesh, Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three';
import { Vegetation, makePlaceholderVegetation } from '../../src/scene/Vegetation.js';
import { DEFAULT_WIND_FLEX, WIND_KEY, windMargin } from '../../src/scene/VegetationWind.js';
import { MAX_WIND_GUST, windVersion } from '../../src/render/native/WindGlobals.js';
import { parseSceneNode } from '../../src/scene/SceneDefinition.js';

const STRENGTH = 0.3;
const INSTANCES = [0, 0, 0, 0, 1, 10, 0, 5, 1, 2];

function box(): { source: Object3D; material: MeshStandardMaterial } {
  const material = new MeshStandardMaterial();
  return { source: new Mesh(new BoxGeometry(1, 2, 1), material), material };
}

const subs = (veg: Vegetation): InstancedMesh[] => veg.group.children as InstancedMesh[];
const positionNode = (m: Material): unknown => (m as Material & { positionNode?: unknown }).positionNode ?? null;

describe('vento na vegetação (SPEC-0795)', () => {
  it('sem vento: o material é o mesmo objeto do modelo, sem positionNode nem marca', () => {
    const { source, material } = box();
    const veg = new Vegetation(source);
    veg.setInstances(INSTANCES);
    expect(subs(veg)[0]!.material).toBe(material);
    expect(positionNode(material)).toBeNull();
    expect(material.userData[WIND_KEY]).toBeUndefined();
    expect(veg.windOptions).toBeNull();
  });

  it('com vento: clone com positionNode e cortexWind; o original fica intocado', () => {
    const { source, material } = box();
    const veg = new Vegetation(source);
    veg.setWind({ strength: STRENGTH });
    const clone = subs(veg)[0]!.material as Material;
    expect(clone).not.toBe(material);
    expect(positionNode(clone)).not.toBeNull();
    expect(clone.userData[WIND_KEY]).toMatchObject({ strength: STRENGTH, flex: 2 });
    expect(positionNode(material)).toBeNull();
    expect(material.userData[WIND_KEY]).toBeUndefined();
  });

  it('o y da geometria vira a altura 0..1 do modelo (sub-malhas com offset, como o placeholder)', () => {
    const veg = new Vegetation(makePlaceholderVegetation('tree'));
    veg.setWind({ strength: STRENGTH, flex: 1.5 });
    const height = (mesh: InstancedMesh, y: number): number => {
      const p = (mesh.material as Material).userData[WIND_KEY] as { yScale: number; yOffset: number; flex: number };
      expect(p.flex).toBe(1.5);
      return y * p.yScale + p.yOffset;
    };
    const [trunk, crown] = subs(veg) as [InstancedMesh, InstancedMesh];
    trunk.geometry.computeBoundingBox();
    crown.geometry.computeBoundingBox();
    // pé do tronco no chão (0) e topo da copa no topo do modelo (1)
    expect(height(trunk, trunk.geometry.boundingBox!.min.y)).toBeCloseTo(0, 9);
    expect(height(crown, crown.geometry.boundingBox!.max.y)).toBeCloseTo(1, 9);
  });

  it('atualizar a força mantém o clone (sem recompilar) e sobe a versão; null volta ao original', () => {
    const { source, material } = box();
    const veg = new Vegetation(source);
    veg.setWind({ strength: STRENGTH });
    const clone = subs(veg)[0]!.material as Material;
    const v = windVersion();
    veg.setWind({ strength: 2 * STRENGTH });
    expect(subs(veg)[0]!.material).toBe(clone);
    expect(clone.userData[WIND_KEY]).toMatchObject({ strength: 2 * STRENGTH });
    expect(windVersion()).toBeGreaterThan(v);
    veg.setWind(null);
    expect(subs(veg)[0]!.material).toBe(material);
    expect(veg.windOptions).toBeNull();
  });

  it('a esfera de culling ganha a folga força · (1 + rajada máxima)', () => {
    const plain = new Vegetation(box().source);
    plain.setInstances(INSTANCES);
    const windy = new Vegetation(box().source);
    windy.setInstances(INSTANCES);
    windy.setWind({ strength: STRENGTH });
    const r0 = subs(plain)[0]!.boundingSphere!.radius;
    const r1 = subs(windy)[0]!.boundingSphere!.radius;
    expect(windMargin({ strength: STRENGTH })).toBeCloseTo(STRENGTH * (1 + MAX_WIND_GUST));
    expect(r1).toBeGreaterThan(r0);
    expect(r1 - r0).toBeLessThanOrEqual(windMargin({ strength: STRENGTH }) + 1e-6);
    // escrita por faixa não acumula a folga
    windy.writeInstances(0, INSTANCES.slice(0, 5));
    expect(subs(windy)[0]!.boundingSphere!.radius).toBeCloseTo(r1, 6);
  });

  it('trocar o modelo mantém o vento nas sub-malhas novas', () => {
    const veg = new Vegetation(box().source);
    veg.setWind({ strength: STRENGTH });
    const other = box();
    veg.setSource(other.source);
    const m = subs(veg)[0]!.material as Material;
    expect(m).not.toBe(other.material);
    expect(m.userData[WIND_KEY]).toMatchObject({ strength: STRENGTH });
  });

  it('setWind valida como o schema: força negativa vira 0 e flex ≤ 0 volta ao padrão', () => {
    const veg = new Vegetation(new Mesh(new BoxGeometry(), new MeshStandardMaterial()));
    veg.setWind({ strength: -1, flex: 0 });
    expect(veg.windOptions).toEqual({ strength: 0, flex: DEFAULT_WIND_FLEX });
    veg.setWind({ strength: STRENGTH, flex: -2 });
    expect(veg.windOptions).toEqual({ strength: STRENGTH, flex: DEFAULT_WIND_FLEX });
  });

  it('o nó vegetation ainda não tem wind no schema (o SceneBuilder não o lê): o campo não passa adiante', () => {
    const base = { type: 'vegetation', id: 'v', transform: { position: [0, 0, 0] } };
    const node = parseSceneNode({ ...base, wind: { strength: 0.2 } });
    expect(node).not.toBeNull();
    expect(node).not.toHaveProperty('wind');
  });
});
