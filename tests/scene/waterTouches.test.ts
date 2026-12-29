/** SPEC-0838: toques na superfície da água. */
import { Group, Mesh, PlaneGeometry } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { advanceShaderTime, shaderTime } from '../../src/render/native/ShaderClock.js';
import { waterSurfaceModel, waterSurfaceSource } from '../../src/render/native/models/waterSurface.js';
import { WATER_PARAM_FLOATS, WATER_ROWS, WATER_SHADE_WGSL } from '../../src/render/native/models/waterSurfaceWgsl.js';
import { WATER_TOUCH_CAPACITY } from '../../src/render/native/models/waterTouchWgsl.js';
import { waterScreenWgsl } from '../../src/render/native/models/waterScreenWgsl.js';
import { createWaterSurfaceMaterial, touchWater } from '../../src/scene/WaterSurfaceMaterial.js';

const river = (touches?: boolean) => {
  const { material } = createWaterSurfaceMaterial({ touches });
  return new Mesh(new PlaneGeometry(1, 1), material);
};
const variantOf = (mesh: Mesh) =>
  waterSurfaceModel.variant({ features: ['alpha'] } as never, mesh, mesh.material as never) as string[];
const params = (mesh: Mesh) => {
  const out = new Float32Array(WATER_PARAM_FLOATS);
  waterSurfaceModel.writeParams!(mesh.material as never, out, [] as never);
  return (row: (typeof WATER_ROWS)[number]) => [...out.slice(WATER_ROWS.indexOf(row) * 4, WATER_ROWS.indexOf(row) * 4 + 4)];
};
afterEach(() => { shaderTime.value = 0; });

describe('touchWater', () => {
  it('sem a opção, não toca e nem entra no shader do export', () => {
    const plain = river();
    expect(touchWater(plain, { x: 0, z: 0 })).toBe(false);
    expect(variantOf(plain)).not.toContain('touch');
    const code = waterSurfaceModel.wgsl(variantOf(plain));
    expect(code).toContain('let touch = vec3<f32>(0.0, 0.0, 0.0);');
    expect(code).not.toContain('let touch = waterTouch(');
    expect(waterSurfaceSource(plain.material as never)?.touches).toBe(false);
  });

  it('com a opção, grava o lugar, o instante e a força nas linhas que o export lê', () => {
    const mesh = river(true);
    advanceShaderTime(12.5);
    expect(touchWater(new Group().add(mesh), { x: 4, z: -0.25, size: 0.5, ripple: 2, foam: 0.75, seconds: 3 })).toBe(true);
    const row = params(mesh);
    expect(row('touchA0')).toEqual([4, -0.25, 12.5, 0.5]);
    expect(row('touchB0')).toEqual([1, 0.75, 3, 0]);
    expect(row('touchB1')).toEqual([0, 0, 0, 0]);
    expect(waterSurfaceModel.wgsl(variantOf(mesh))).toContain('let touch = waterTouch(in.world.xz, view.time');
  });

  it('o nono toque ocupa o lugar do mais antigo', () => {
    const mesh = river(true);
    for (let i = 0; i <= WATER_TOUCH_CAPACITY; i++) touchWater(mesh.material, { x: i, z: 0 });
    expect(params(mesh)('touchA0')[0]).toBe(WATER_TOUCH_CAPACITY);
    expect(params(mesh)('touchA1')[0]).toBe(1);
  });

  it('cada material tem os seus toques', () => {
    const [a, b] = [river(true), river(true)];
    touchWater(a, { x: 1, z: 1 });
    expect(params(b)('touchB0')).toEqual([0, 0, 0, 0]);
  });

  it.each([{ x: NaN, z: 0 }, { x: 0, z: 0, size: 0 }, { x: 0, z: 0, seconds: -1 }])('recusa toque inválido: %o', (touch) => {
    expect(() => touchWater(river(true), touch)).toThrow(RangeError);
  });

  it('a variante de tela herda os toques', () => {
    expect(WATER_SHADE_WGSL).toContain('max(ownFoam, touch.z * 0.7)');
    expect(waterScreenWgsl('texture_depth_2d')).toContain('detail.x + touch.x');
  });
});
