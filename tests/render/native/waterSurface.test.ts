/**
 * Água Gerstner no renderer nativo (SPEC-0808): o material da água vai para o modelo `cortexWaterSurface` (não volta ao
 * three em JS), a variante liga `flow` só com o atributo do traçado, o WGSL do modelo é o da fonte única que o
 * navegador usa por `wgslFn`, e o bloco de parâmetros segue a tabela da SPEC e os uniforms ao vivo.
 */
import { describe, it, expect } from 'vitest';
import { BufferAttribute, DataTexture, Mesh, PlaneGeometry, Vector4 } from 'three';
import { classifyDrawable, type Classification } from '../../../src/render/native/RendererClassifier.js';
import { gameMaterialModel } from '../../../src/render/native/GameMaterials.js';
import { WATER_FLOW_ATTRIBUTE, waterSurfaceModel } from '../../../src/render/native/models/waterSurface.js';
import { WATER_PARAM_FLOATS, WATER_ROWS, WATER_WGSL } from '../../../src/render/native/models/waterSurfaceWgsl.js';
import { WATER_MAX_WAVES, createWaterSurfaceMaterial, setWaterLighting } from '../../../src/scene/WaterSurfaceMaterial.js';

type Covered = Classification & { kind: 'covered' };

function classify(mesh: Mesh): Covered {
  return classifyDrawable(mesh, mesh.material as never) as Covered;
}

function params(material: Mesh['material']): Float32Array {
  const out = new Float32Array(waterSurfaceModel.paramFloats);
  waterSurfaceModel.writeParams(material as never, out);
  return out;
}

const row = (out: Float32Array, name: (typeof WATER_ROWS)[number]): number[] => {
  const at = WATER_ROWS.indexOf(name) * 4;
  return [...out.slice(at, at + 4)];
};

describe('água Gerstner no nativo (SPEC-0808)', () => {
  it('classifica o material para o modelo da água, não para o three', () => {
    const { material } = createWaterSurfaceMaterial();
    const c = classify(new Mesh(new PlaneGeometry(), material));
    expect(c.kind).toBe('covered');
    expect(c.model).toBe('wgsl:cortexWaterSurface');
    expect(gameMaterialModel(c.model)).toBeDefined();
  });

  it('oceano sem traçado: variante sem flow e só a posição como atributo', () => {
    const { material } = createWaterSurfaceMaterial();
    const mesh = new Mesh(new PlaneGeometry(), material);
    const variant = waterSurfaceModel.variant({ ...classify(mesh), features: ['alpha', 'fog'] }, mesh, material);
    expect(variant).toEqual(['fog', 'alpha']);
    expect(waterSurfaceModel.attributes(variant!)).toEqual(['position']);
  });

  it('rio com waterFlow: variante flow e o atributo do traçado no vértice', () => {
    const { material } = createWaterSurfaceMaterial({ flow: true });
    const geometry = new PlaneGeometry();
    geometry.setAttribute(WATER_FLOW_ATTRIBUTE, new BufferAttribute(new Float32Array(geometry.getAttribute('position').count * 3), 3));
    const mesh = new Mesh(geometry, material);
    const variant = waterSurfaceModel.variant({ ...classify(mesh), features: ['alpha'] }, mesh, material)!;
    expect(variant).toContain('flow');
    expect(waterSurfaceModel.attributes(variant)).toEqual(['position', WATER_FLOW_ATTRIBUTE]);
    expect(waterSurfaceModel.attributeTypes?.[WATER_FLOW_ATTRIBUTE]).toBe('vec3<f32>');
    expect(waterSurfaceModel.wgsl(variant)).toContain('nativeModel(vin) * vec4<f32>(vin.waterFlow.x, 0.0, vin.waterFlow.y, 0.0)');
  });

  it('recusa feature que não desenha e material que não é da água', () => {
    const { material } = createWaterSurfaceMaterial();
    const mesh = new Mesh(new PlaneGeometry(), material);
    expect(waterSurfaceModel.variant({ ...classify(mesh), features: ['map'] }, mesh, material)).toBeNull();
    const other = new Mesh(new PlaneGeometry());
    expect(waterSurfaceModel.variant({ ...classify(mesh), features: [] }, other, other.material as never)).toBeNull();
  });

  it('o WGSL do modelo é o da fonte única, com névoa e alfa só nas variantes', () => {
    const code = waterSurfaceModel.wgsl(['fog', 'alpha']);
    expect(code).toContain(WATER_WGSL);
    expect(code).toContain('waterShade(in.world, cam');
    expect(code).toContain('waterGerstner(rest.xz, view.time');
    expect(code).toContain('view.fogColor');
    expect(waterSurfaceModel.wgsl([])).not.toContain('view.fogColor');
    expect(waterSurfaceModel.wgsl([])).toContain('color.w = 1.0;');
  });

  it('escreve as linhas na ordem da tabela, a partir das opções', () => {
    const { material } = createWaterSurfaceMaterial({ depth: 2.5, clarity: 1.5, foam: 0.4, flowSpeed: 0.9, waveHeight: 0.7, waveLength: 100, choppy: 0.3 });
    const out = params(material);
    expect(waterSurfaceModel.paramFloats).toBe(WATER_PARAM_FLOATS);
    expect(row(out, 'body')[3]).toBeCloseTo(2.5);
    expect(row(out, 'deep')[3]).toBeCloseTo(1.5);
    expect(row(out, 'foam')[3]).toBeCloseTo(0.4);
    expect(row(out, 'wind')[2]).toBeCloseTo(0.9);
    const waves = row(out, 'waves');
    expect(waves[0]).toBe(16);
    expect(waves[1]).toBeCloseTo((Math.PI * 2) / 100);
    expect(waves[2]).toBeCloseTo(0.7);
    expect(waves[3]).toBeCloseTo(0.3);
  });

  it('sem waveHeight não soma onda nenhuma (rio) e o nº de ondas tem teto', () => {
    expect(row(params(createWaterSurfaceMaterial().material), 'waves')[0]).toBe(0);
    const many = createWaterSurfaceMaterial({ waveHeight: 1, waveCount: 99 }).material;
    expect(row(params(many), 'waves')[0]).toBe(WATER_MAX_WAVES);
  });

  it('com flow, a ondulação e os flocos da correnteza ligam por padrão', () => {
    const river = row(params(createWaterSurfaceMaterial({ flow: true }).material), 'look');
    const sea = row(params(createWaterSurfaceMaterial().material), 'look');
    expect(river[3]).toBeGreaterThan(0);
    expect(sea[3]).toBe(0);
    expect(river[0]).toBeGreaterThan(sea[0]!);
  });

  it('segue os uniforms ao vivo e o sol global de setWaterLighting', () => {
    const surface = createWaterSurfaceMaterial();
    surface.rows.body.value.w = 9;
    setWaterLighting({ sunDirection: [0, 2, 0], sunColor: 0xffffff, sunIntensity: 2 });
    const out = params(surface.material);
    expect(row(out, 'body')[3]).toBe(9);
    expect(row(out, 'sun').slice(0, 3)).toEqual([0, 1, 0]);
    expect(row(out, 'sunColor')[0]).toBeCloseTo(2);
    setWaterLighting({ sunDirection: [0.4, 0.6, 0.3], sunColor: 0xfff4e0, sunIntensity: 1 });
  });

  it('liga a máscara de margem como textura e os limites dela', () => {
    const surface = createWaterSurfaceMaterial();
    const empty = waterSurfaceModel.textures(surface.material, []);
    expect(empty).toHaveLength(1);
    const mask = new DataTexture(new Uint8Array(4), 1, 1);
    surface.setShoreline({ texture: mask, bounds: new Vector4(-10, -20, 30, 40) });
    expect(waterSurfaceModel.textures(surface.material, [])).toEqual([mask]);
    expect(row(params(surface.material), 'shoreBounds')).toEqual([-10, -20, 30, 40]);
  });
});
