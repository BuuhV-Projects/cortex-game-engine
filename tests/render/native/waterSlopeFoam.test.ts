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
import { prepareWaterMesh, releaseWaterMesh } from '../../../src/scene/waterMaterialConfig.js';
import { smoothWaterNormals } from '../../../src/scene/waterNormals.js';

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
    // fios nos dois planos verticais do mundo, misturados pela normal: contínuo e sem depender do traçado
    expect(WATER_SHADE_WGSL).toContain('waterFallFoam(vec2<f32>(pos.z, pos.y), t, wind.w) * wx + waterFallFoam(vec2<f32>(pos.x, pos.y), t, wind.w) * wz');
    expect(WATER_WGSL).toContain('fn waterFallFoam(');
    expect(WATER_SHADE_WGSL).toContain('* foamRow.w + steepE');
    // some na borda da lâmina só na água que cai (steep = 0: fator 1)
    expect(WATER_SHADE_WGSL).toContain('let edgeFade = mix(1.0, smoothstep(0.0, 0.3, thickness) * (1.0 - smoothstep(0.45, 1.0, shore)), steep);');
    expect(waterShadeScreenWgsl('texture_depth_2d')).toContain('slope: vec4<f32>, geoN: vec3<f32>, touch: vec3<f32>, shoreFade: f32,');
    expect(slopeRow(buildWaterMaterial({ type: 'realisticWater', slopeFoam: 0.5 }))[0]).toBeCloseTo(0.5);
  });

  it('normal suavizada: os dois triângulos de um quadrado dobrado ficam com a mesma normal nos vértices em comum', () => {
    // quadrado não plano, como a cachoeira com a borda afundando: triângulos (0,2,1) e (2,3,1), de frente para cima
    const q = [[0, 0, 0], [1, 0, 0], [0, -1, 1], [1, -1.5, 1]];
    const tri = [0, 2, 1, 2, 3, 1].flatMap((i) => q[i]!);
    // o mesmo vértice com um −0,00001 de arredondamento no 2º triângulo ainda é o mesmo ponto
    tri[16] = -0.00001;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(tri), 3));
    geometry.computeVertexNormals();
    const at = (v: number) => [0, 1, 2].map((c) => geometry.getAttribute('normal').getComponent(v, c));
    expect(at(2)).not.toEqual(at(5));
    smoothWaterNormals(geometry);
    // o vértice 2 do 1º triângulo e o 5 do 2º estão na mesma posição
    at(2).forEach((v, c) => expect(v).toBeCloseTo(at(5)[c]!));
    expect(at(2)[1]).toBeGreaterThan(0);
  });

  it('a malha só ganha a normal suavizada (numa cópia da geometria) com slopeFoam', () => {
    const plain = new Mesh(new PlaneGeometry());
    const before = plain.geometry;
    prepareWaterMesh(plain, { type: 'realisticWater' });
    expect(plain.geometry).toBe(before);
    const foamy = new Mesh(new PlaneGeometry());
    const shared = foamy.geometry;
    prepareWaterMesh(foamy, { type: 'realisticWater', slopeFoam: 0.5 });
    expect(foamy.geometry).not.toBe(shared);
    expect(foamy.geometry.getAttribute('normal')).toBeDefined();
  });

  it('normal suavizada: faces que se anulam na mesma posição dão a normal deitada, não NaN', () => {
    // o mesmo triângulo nas duas faces (frente e verso): as normais somam zero
    const t = [[0, 0, 0], [0, 0, 1], [1, 0, 0]];
    const tri = [0, 1, 2, 0, 2, 1].flatMap((i) => t[i]!);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(tri), 3));
    smoothWaterNormals(geometry);
    const normal = geometry.getAttribute('normal');
    for (let v = 0; v < normal.count; v++) expect([normal.getX(v), normal.getY(v), normal.getZ(v)]).toEqual([0, 1, 0]);
  });

  it('desligar o slopeFoam depois devolve a normal original da geometria', () => {
    const mesh = new Mesh(new PlaneGeometry());
    // plano torcido: a normal suavizada difere da original
    mesh.geometry.getAttribute('position').setZ(0, 0.4);
    const original = [...(mesh.geometry.getAttribute('normal').array as Float32Array)];
    prepareWaterMesh(mesh, { type: 'realisticWater', slopeFoam: 0.5 });
    expect([...(mesh.geometry.getAttribute('normal').array as Float32Array)]).not.toEqual(original);
    prepareWaterMesh(mesh, { type: 'realisticWater' });
    expect([...(mesh.geometry.getAttribute('normal').array as Float32Array)]).toEqual(original);
    // a malha que deixa de ser água também volta à normal original
    prepareWaterMesh(mesh, { type: 'realisticWater', slopeFoam: 0.5 });
    mesh.material = buildWaterMaterial({ type: 'realisticWater', slopeFoam: 0.5 });
    releaseWaterMesh(mesh);
    expect([...(mesh.geometry.getAttribute('normal').array as Float32Array)]).toEqual(original);
  });

  it('geometria sem normal: a suavização cria uma e desligar a opção a apaga', () => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 0, 0, 1, 1, 0, 0]), 3));
    const mesh = new Mesh(geometry);
    prepareWaterMesh(mesh, { type: 'realisticWater', slopeFoam: 0.5 });
    expect(mesh.geometry.getAttribute('normal')).toBeDefined();
    prepareWaterMesh(mesh, { type: 'realisticWater' });
    expect(mesh.geometry.getAttribute('normal')).toBeUndefined();
  });
});
