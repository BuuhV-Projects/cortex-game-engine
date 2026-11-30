/**
 * Dados por instância do renderer nativo que saíram do `NativeRenderer.ts` (SPEC-0668: arquivo ≤ 500 linhas): o
 * intervalo de desenho (o `getDrawParameters` do `three`) e o bloco do vento (SPEC-0795) depois das matrizes do objeto.
 */
import type { Object3D } from 'three';
import { OBJECT_FLOATS, OBJECT_WIND_FLOATS } from './models/NativeModel.js';
import { windGlobals, windVersion } from './WindGlobals.js';
import { WIND_MATERIAL_KEY } from './windFormula.js';
import {
  FLOAT_BYTES, OBJECT_SLOTS_PER_CHUNK, TRIANGLE_VERTICES, UNIFORM_ALIGN_BYTES, type GeometryLike, type Gpu, type Inst,
} from './nativeRendererShared.js';

/** Parâmetros por material do vento (`userData.cortexWind`, ver `VegetationWind.ts`). */
interface WindParams {
  strength: number;
  flex: number;
  yScale: number;
  yOffset: number;
}

const windScratch = new Float32Array(OBJECT_WIND_FLOATS);

/** Bytes do bloco do objeto ligados no grupo 3: as matrizes, mais o vento quando o objeto o tem. */
export function objectBlockBytes(wind: boolean): number {
  return (OBJECT_FLOATS + (wind ? OBJECT_WIND_FLOATS : 0)) * FLOAT_BYTES;
}

/**
 * Grava `wind` (força, flex, yScale, yOffset) e `windGlobals` (direção x, z, frequência, rajada) depois das matrizes,
 * só quando algum parâmetro de vento mudou desde a última escrita desta instância ({@link windVersion}).
 */
export function writeWindBlock(device: Gpu, inst: Inst): void {
  const version = windVersion();
  if (inst.windVersion === version) return;
  inst.windVersion = version;
  const p = inst.material.userData[WIND_MATERIAL_KEY] as WindParams;
  const g = windGlobals();
  const w = windScratch;
  w[0] = p.strength;
  w[1] = p.flex;
  w[2] = p.yScale;
  w[3] = p.yOffset;
  w[4] = g.direction[0];
  w[5] = g.direction[1];
  w[6] = g.frequency;
  w[7] = g.gust;
  const at = (inst.slot % OBJECT_SLOTS_PER_CHUNK) * UNIFORM_ALIGN_BYTES + OBJECT_FLOATS * FLOAT_BYTES;
  device.queue.writeBuffer(inst.chunk, at, w);
}

/** The three's `RenderObject.getDrawParameters`: drawRange clamped to the items; instances from the geometry's `instanceCount` or the object's `count`. */
export function drawParameters(inst: Inst): void {
  const g = inst.geometry;
  const items = inst.geo.indexSource ? inst.geo.indexSource.count : g.attributes['position']!.count;
  const first = Math.max(g.drawRange.start, 0);
  const count = Math.max(Math.min(g.drawRange.start + g.drawRange.count, items) - first, 0);
  inst.first = first;
  inst.count = count;
  inst.triangles = count / TRIANGLE_VERTICES;
  const instancedGeometry = g as GeometryLike & { isInstancedBufferGeometry?: boolean; instanceCount?: number };
  const objectCount = (inst.object as Object3D & { count?: number }).count;
  // Non-finite instanceCount (the three's Infinity default) draws nothing (SPEC-0555).
  if (instancedGeometry.isInstancedBufferGeometry) inst.instances = Number.isFinite(instancedGeometry.instanceCount) ? instancedGeometry.instanceCount! : 0;
  else inst.instances = objectCount !== undefined ? Math.max(0, objectCount) : 1;
}
