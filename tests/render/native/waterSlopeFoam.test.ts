/**
 * Espuma pela inclinação da malha (SPEC-0818): opt-in por `slopeFoam`. Sem a opção a variante, os atributos e o termo
 * são os de antes; com ela, o nativo lê a normal e o `waterShade` soma a espuma da água que cai.
 */
import { describe, it, expect } from 'vitest';
import { Mesh, PlaneGeometry, BufferGeometry, BufferAttribute } from 'three';
import { classifyDrawable, type Classification } from '../../../src/render/native/RendererClassifier.js';
import { waterSurfaceModel } from '../../../src/render/native/models/waterSurface.js';
import { WATER_ROWS, WATER_SHADE_WGSL, WATER_WGSL } from '../../../src/render/native/models/waterSurfaceWgsl.js';
import { SLOPE_FOAM_FROM, SLOPE_FOAM_TO, createWaterSurfaceMaterial } from '../../../src/scene/WaterSurfaceMaterial.js';
import { buildWaterMaterial } from '../../../src/scene/waterMaterialConfig.js';
import { waterShadeScreenWgsl } from '../../../src/render/native/models/waterScreenWgsl.js';

type Covered = Classification & { kind: 'covered' };
const classify = (mesh: Mesh): Covered => classifyDrawable(mesh, mesh.material as never) as Covered;
const slopeRow = (material: Mesh['material']): number[] => {
  const out = new Float32Array(waterSurfaceModel.paramFloats);
  waterSurfaceModel.writeParams(material as never, out);
  const at = WATER_ROWS.indexOf('slope') * 4;
  return [...out.slice(at, at + 4)];
};
const variantOf = (mesh: Mesh) => waterSurfaceModel.variant({ ...classify(mesh), features: ['alpha'] }, mesh, mesh.material as never)!;

describe('espuma pela inclinação (SPEC-0818)', () => {
  it('desligada por padrão: sem variante slope, sem normal e com o termo zerado (bordas válidas)', () => {
    const { material } = createWaterSurfaceMaterial();
    const variant = variantOf(new Mesh(new PlaneGeometry(), material));
    expect(variant).not.toContain('slope');
    expect(waterSurfaceModel.attributes(variant)).toEqual(['position']);
    const [strength, from, to] = slopeRow(material);
    expect(strength).toBe(0);
    // smoothstep com bordas iguais é indefinido no WGSL: as bordas existem mesmo desligado
    expect(from).toBeCloseTo(SLOPE_FOAM_FROM);
    expect(to).toBeCloseTo(SLOPE_FOAM_TO);
    expect(from).toBeLessThan(to!);
    expect(waterSurfaceModel.wgsl(variant)).toContain('let geoN = vec3<f32>(0.0, 1.0, 0.0);');
  });

  it('ligada numa malha com normal: variante slope lê a normal e a leva ao fragmento', () => {
    const { material } = createWaterSurfaceMaterial({ slopeFoam: 0.8 });
    const variant = variantOf(new Mesh(new PlaneGeometry(), material));
    expect(variant).toContain('slope');
    expect(waterSurfaceModel.attributes(variant)).toEqual(['position', 'normal']);
    const code = waterSurfaceModel.wgsl(variant);
    expect(code).toContain('@location(5) geoN : vec3<f32>');
    expect(code).toContain('nativeNormalMatrix(vin) * nativeLocalNormal(vin)');
    expect(code).toContain('let geoN = normalize(in.geoN);');
    expect(slopeRow(material)[0]).toBeCloseTo(0.8);
  });

  it('ligada numa malha sem normal: fica sem a variante (não pede atributo que não existe)', () => {
    const { material } = createWaterSurfaceMaterial({ slopeFoam: 1 });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
    expect(variantOf(new Mesh(geometry, material))).not.toContain('slope');
  });

  it('o termo entra no waterShade e no waterShadeScreen, e o nó da cena passa a opção', () => {
    // com traçado, só a inclinação ao longo da correnteza (a margem que afunda de lado não espuma)
    expect(WATER_SHADE_WGSL).toContain('let steep = smoothstep(slope.y, slope.z, 1.0 - alongUp);');
    expect(WATER_SHADE_WGSL).toContain('let tilt = max(dot(geoN.xz, down), 0.0);');
    expect(WATER_SHADE_WGSL).toContain('waterFallFoam(vec2<f32>(dot(pos.xz, side), pos.y), t)');
    // através da face pelo traçado (contínuo), não pela normal de cada face (xadrez)
    expect(WATER_SHADE_WGSL).toContain('flow.xy / max(flowLen, 0.0001), flowLen > 0.001)');
    expect(WATER_WGSL).toContain('fn waterFallFoam(');
    expect(WATER_SHADE_WGSL).toContain('* foamRow.w + steepE');
    expect(waterShadeScreenWgsl('texture_depth_2d')).toContain('slope: vec4<f32>, geoN: vec3<f32>, shoreFade: f32,');
    expect(slopeRow(buildWaterMaterial({ type: 'realisticWater', slopeFoam: 0.5 }))[0]).toBeCloseTo(0.5);
  });
});
