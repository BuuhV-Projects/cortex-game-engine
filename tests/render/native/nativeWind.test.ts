/**
 * SPEC-0795 — vento no passe principal nativo: o classificador aceita `cortexWind` (e só instanciado), o núcleo WGSL
 * sem a feature é byte a byte o de antes (hash), a fórmula WGSL é a mesma da referência numérica em pontos fixos, e o
 * bloco do objeto ganha os parâmetros só para quem tem vento.
 */
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { BoxGeometry, InstancedMesh, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene } from 'three';
import { classifyDrawable } from '../../../src/render/native/RendererClassifier.js';
import { coreWgsl } from '../../../src/render/native/models/NativeModel.js';
import {
  NUMBER_WIND_OPS, WIND_MATERIAL_KEY, windScalar, windScalarWgsl, type WindInputs, WIND_PHASE_X, WIND_PHASE_Z } from '../../../src/render/native/windFormula.js';
import { NativeRenderer } from '../../../src/render/native/NativeRenderer.js';
import { NATIVE_MODELS } from '../../../src/render/native/models/index.js';
import { setWindGlobals } from '../../../src/render/native/WindGlobals.js';
import type { DrawBatchBridge } from '../../../src/render/DrawBatch.js';

/** sha256 do núcleo WGSL antes da SPEC-0795 (posição, normal, uv). */
const CORE_BEFORE = {
  plain: 'def848b59e2625ba04f2880bed560eee3eebbd1b217df5e8362b3ac61235f06f',
  instanced: 'ca937431d4efab1827e2e924e2a7dbcae090fb5fbf740cb68896edb7b7662885',
  skinned: '011f4283df7a3c627fab9fbaf23ae4eb86be3ed0d93bdad8d588e8d926f81f15',
  instancedNoNormal: '929adb94ba66925e5e45fea6434d957e1bd399364cbf2b60b20c6834bb6cfe8d',
};
const SEMANTICS = ['position', 'normal', 'uv'];
const sha = (s: string): string => createHash('sha256').update(s).digest('hex');
const PARAMS = { strength: 0.2, flex: 2, yScale: 0.25, yOffset: 0 };
/** Bytes do bloco do objeto sem vento (mat4 + mat3) e com vento (+ 2 vec4). */
const OBJECT_BYTES = 112;
const WIND_OBJECT_BYTES = 144;

function windMesh(): InstancedMesh {
  const material = new MeshStandardMaterial();
  (material as unknown as { positionNode: unknown }).positionNode = { isNode: true };
  material.userData[WIND_MATERIAL_KEY] = { ...PARAMS };
  return new InstancedMesh(new BoxGeometry(), material, 3);
}

/** Avalia em JS a expressão WGSL gerada (só `sin`/`pow`/`max`/`fract`, `f32(...)` e aritmética). */
function evalWgsl(expr: string, scope: Record<string, unknown>): number {
  const names = Object.keys(scope);
  const body = `return ${expr.replace(/f32\(/g, '(')};`;
  const fn = new Function('sin', 'pow', 'max', 'fract', ...names, body) as (...a: unknown[]) => number;
  return fn(Math.sin, Math.pow, Math.max, (a: number) => a - Math.floor(a), ...names.map((n) => scope[n]));
}

function fakeHost() {
  const writes: Array<{ offset: number; data: Float32Array }> = [];
  const groups: unknown[] = [];
  const modules: string[] = [];
  const device = {
    createBuffer: (d: object) => ({ ...d }),
    createSampler: () => ({}),
    createTexture: () => ({ createView: () => ({}) }),
    createBindGroupLayout: (d: unknown) => ({ d }),
    createBindGroup: (d: unknown) => (groups.push(d), { d }),
    createPipelineLayout: () => ({}),
    createShaderModule: (d: { code: string }) => (modules.push(d.code), {}),
    createRenderPipeline: () => ({}),
    queue: { writeBuffer: (_b: unknown, offset: number, data: Float32Array) => writes.push({ offset, data: data.slice() }) },
  };
  const records = new WeakMap<object, Record<string, unknown>>();
  const get = (o: object): Record<string, unknown> => {
    let d = records.get(o);
    if (!d) records.set(o, (d = {}));
    return d;
  };
  const host = {
    backend: {
      device,
      get,
      utils: { getCurrentColorFormat: () => 'rgba16float', getCurrentDepthStencilFormat: () => 'depth24plus', getSampleCountRenderContext: () => 1 },
    },
    _textures: {
      updateTexture: (o: object) => void (get(o)['texture'] ??= { createView: () => ({}) }),
      updateSampler: (o: object) => void (get(o)['sampler'] ??= {}),
    },
    toneMapping: 0,
  };
  const bridge: DrawBatchBridge = { record: () => 0, release: () => undefined, flush: () => 0 };
  const nr = new NativeRenderer(host as never, bridge, NATIVE_MODELS, null);
  const camera = new PerspectiveCamera();
  camera.updateMatrixWorld();
  return { nr, writes, groups, modules, frame: () => nr.beginFrame(camera, new Scene()) };
}

/** Tamanho do binding 0 do último bind group de objeto criado. */
function lastObjectSize(groups: unknown[]): number {
  const g = [...groups].reverse().find((x) => (x as { label?: string; entries?: unknown[] }).entries?.length === 1 &&
    ((x as { entries: Array<{ resource: { size?: number } }> }).entries[0]!.resource.size ?? 0) > 0);
  return (g as { entries: Array<{ resource: { size: number } }> }).entries[0]!.resource.size;
}

describe('vento no passe principal nativo (SPEC-0795)', () => {
  it('classificador: cortexWind instanciado é coberto com a feature wind; positionNode comum e vento sem instância recusam', () => {
    const wind = windMesh();
    const c = classifyDrawable(wind, wind.material);
    expect(c.kind).toBe('covered');
    expect(c.kind === 'covered' && c.features).toContain('wind');
    const plain = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 1);
    (plain.material as unknown as { positionNode: unknown }).positionNode = { isNode: true };
    expect(classifyDrawable(plain, plain.material)).toEqual({ kind: 'refused', reason: 'node:positionNode' });
    const single = new Mesh(new BoxGeometry(), wind.material);
    expect(classifyDrawable(single, single.material)).toEqual({ kind: 'refused', reason: 'wind:notInstanced' });
  });

  it('sem a feature o núcleo WGSL é o de antes (hash), inclusive com wind: false', () => {
    expect(sha(coreWgsl(SEMANTICS))).toBe(CORE_BEFORE.plain);
    expect(sha(coreWgsl(SEMANTICS, '', { instanced: true }))).toBe(CORE_BEFORE.instanced);
    expect(sha(coreWgsl(SEMANTICS, '', { instanced: true, wind: false }))).toBe(CORE_BEFORE.instanced);
    expect(sha(coreWgsl(SEMANTICS, '', { skinned: true }))).toBe(CORE_BEFORE.skinned);
    expect(sha(coreWgsl(['position'], '', { instanced: true }))).toBe(CORE_BEFORE.instancedNoNormal);
    // vento sem instância não muda nada (o classificador já recusa esse caso)
    expect(sha(coreWgsl(SEMANTICS, '', { wind: true }))).toBe(CORE_BEFORE.plain);
  });

  it('com a feature: campos no ObjectBlock e o deslocamento somado à posição instanciada', () => {
    const code = coreWgsl(SEMANTICS, '', { instanced: true, wind: true });
    expect(code).toContain('  normalMatrix : mat3x3<f32>,\n  wind : vec4<f32>,\n  windGlobals : vec4<f32>,\n};');
    expect(code).toContain('fn nativeWind(vin : VIn, instanced : vec3<f32>) -> vec3<f32>');
    expect(code).toContain('let instanced = (nativeInstanceMatrix(vin) * vec4<f32>(vin.position, 1.0)).xyz;');
    expect(code).toContain('return vec4<f32>(instanced + nativeWind(vin, instanced), 1.0);');
  });

  it('a expressão WGSL é a fórmula da referência numérica em pontos fixos', () => {
    const names: WindInputs<string> = {
      y: 'y', yScale: 'yScale', yOffset: 'yOffset', flex: 'flex', x: 'x', z: 'z', timeFrequency: 'tf', gust: 'gust',
    };
    const expr = windScalarWgsl(names);
    const points = [
      { y: 0, yScale: 0.25, yOffset: 0, flex: 2, x: 0, z: 0, tf: 0, gust: 0.35 },
      { y: 4, yScale: 0.25, yOffset: 0, flex: 2, x: 12.5, z: -40, tf: 3.1, gust: 0.35 },
      { y: 1.5, yScale: 0.3, yOffset: 0.2, flex: 1.5, x: -150.25, z: 87, tf: 1234.5, gust: 1 },
      { y: -1, yScale: 0.5, yOffset: 0, flex: 2, x: 3, z: 3, tf: 2, gust: 0.5 },
    ];
    for (const p of points) {
      const reference = windScalar(NUMBER_WIND_OPS, { ...p, timeFrequency: p.tf });
      expect(evalWgsl(expr, p)).toBeCloseTo(reference, 12);
    }
    // base parada, topo com o valor esperado (na origem: fase 0)
    expect(windScalar(NUMBER_WIND_OPS, { ...points[0]!, timeFrequency: 0 })).toBe(0);
    const top = windScalar(NUMBER_WIND_OPS, { y: 4, yScale: 0.25, yOffset: 0, flex: 2, x: 0, z: 0, timeFrequency: 1, gust: 0.5 });
    expect(top).toBeCloseTo(Math.sin(1) + 0.5 * Math.sin(2.3), 12);
  });

  it('a fase vem da posição no mundo (ADR-0813): não há índice, vizinhas quase juntas, a onda anda pela mata', () => {
    const at = (x: number, z: number): number =>
      windScalar(NUMBER_WIND_OPS, { y: 4, yScale: 0.25, yOffset: 0, flex: 2, x, z, timeFrequency: 1, gust: 0.35 })
    const NEIGHBOR = 1
    const HALF_WAVE = 0.5 / Math.hypot(WIND_PHASE_X, WIND_PHASE_Z)
    expect(at(10, 20)).toBe(at(10, 20))
    expect(Math.abs(at(10, 20) - at(10 + NEIGHBOR, 20))).toBeLessThan(0.3)
    const along = { x: WIND_PHASE_X / Math.hypot(WIND_PHASE_X, WIND_PHASE_Z), z: WIND_PHASE_Z / Math.hypot(WIND_PHASE_X, WIND_PHASE_Z) }
    expect(Math.abs(at(10, 20) - at(10 + along.x * HALF_WAVE, 20 + along.z * HALF_WAVE))).toBeGreaterThan(0.5)
  });

  it('o renderer liga o bloco de 144 B e grava os parâmetros só para o vento; sem vento, 112 B e nada a mais', () => {
    const t = fakeHost();
    setWindGlobals({ direction: [0, 2], frequency: 1.5, gust: 0.25 });
    const plain = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial(), 2);
    plain.updateMatrixWorld();
    t.frame();
    const before = t.writes.length;
    expect(t.nr.take(plain, plain.material, plain.geometry)).not.toBeNull();
    expect(lastObjectSize(t.groups)).toBe(OBJECT_BYTES);
    expect(t.writes.slice(before).some((w) => w.offset % 256 === OBJECT_BYTES)).toBe(false);

    const wind = windMesh();
    wind.updateMatrixWorld();
    const entry = t.nr.take(wind, wind.material, wind.geometry);
    expect(entry).not.toBeNull();
    expect(lastObjectSize(t.groups)).toBe(WIND_OBJECT_BYTES);
    const tail = t.writes.filter((w) => w.offset % 256 === OBJECT_BYTES);
    expect(tail).toHaveLength(1);
    expect(Array.from(tail[0]!.data)).toEqual([0.2, 2, 0.25, 0, 0, 1, 1.5, 0.25].map(Math.fround));
    t.nr.recipeFor(entry!, {});
    expect(t.modules.at(-1)).toContain('nativeWind(vin, instanced)');
    // mesmo quadro seguinte sem mudança: não regrava; globais novas: regrava
    t.frame();
    t.nr.take(wind, wind.material, wind.geometry);
    expect(t.writes.filter((w) => w.offset % 256 === OBJECT_BYTES)).toHaveLength(1);
    setWindGlobals({ gust: 0.5 });
    t.nr.take(wind, wind.material, wind.geometry);
    expect(t.writes.filter((w) => w.offset % 256 === OBJECT_BYTES)).toHaveLength(2);
  });
});
