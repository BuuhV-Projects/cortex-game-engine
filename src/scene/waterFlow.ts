/**
 * Correnteza do rio (SPEC-0808 §Rio): grava em cada vértice o atributo `waterFlow = (dirX, dirZ, a)`, com a direção
 * XZ do traçado no ponto mais perto (da nascente para a foz) e `a` = posição na seção (−1 na margem esquerda, 0 no eixo,
 * +1 na direita, olhando rio abaixo). A meia largura local é a maior distância ao eixo entre os vértices que se projetam
 * perto, então serve a uma faixa (só as bordas) e a uma malha com vértices no meio.
 */
import { BufferAttribute, type BufferGeometry } from 'three';
import { WATER_FLOW_ATTRIBUTE } from '../render/native/models/waterSurface.js';

/** Ponto do traçado no plano XZ. */
export type FlowPoint = readonly [number, number];

/** Vértices que se projetam até esta distância ao longo do eixo (m) definem a meia largura local. */
const WIDTH_WINDOW = 4;
/** Na junta de dois segmentos, a direção mistura os dois ao longo deste trecho (m) de cada lado. */
const JOIN_BLEND = 4;
const FLOW_COMPONENTS = 3;

interface Segment { ax: number; az: number; tx: number; tz: number; length: number; start: number }

function segmentsOf(path: readonly FlowPoint[]): Segment[] {
  const out: Segment[] = [];
  let start = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i]!;
    const [bx, bz] = path[i + 1]!;
    const length = Math.hypot(bx - ax, bz - az);
    if (length <= 0) continue;
    out.push({ ax, az, tx: (bx - ax) / length, tz: (bz - az) / length, length, start });
    start += length;
  }
  return out;
}

/** Projeção de (x, z) no traçado: segmento mais perto, distância ao longo, distância com sinal. */
function project(segments: Segment[], x: number, z: number): { k: number; along: number; d: number } {
  let best = { k: 0, along: 0, d: 0, dist: Infinity };
  segments.forEach((sg, k) => {
    const along = Math.max(0, Math.min(sg.length, (x - sg.ax) * sg.tx + (z - sg.az) * sg.tz));
    const px = sg.ax + sg.tx * along;
    const pz = sg.az + sg.tz * along;
    const dist = Math.hypot(x - px, z - pz);
    if (dist < best.dist) best = { k, along, d: sg.tx * (z - sg.az) - sg.tz * (x - sg.ax), dist };
  });
  return best;
}

/** Direção no ponto: a do segmento, misturada com a do vizinho perto da junta. */
function directionAt(segments: Segment[], k: number, along: number): [number, number] {
  const sg = segments[k]!;
  let dx = sg.tx;
  let dz = sg.tz;
  const prev = segments[k - 1];
  const next = segments[k + 1];
  const half = 0.5;
  if (prev) {
    const w = Math.max(0, 1 - along / JOIN_BLEND) * half;
    dx += prev.tx * w;
    dz += prev.tz * w;
  }
  if (next) {
    const w = Math.max(0, 1 - (sg.length - along) / JOIN_BLEND) * half;
    dx += next.tx * w;
    dz += next.tz * w;
  }
  const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

/**
 * Grava `waterFlow` na geometria (espaço local da malha) a partir do traçado `path`: uma vez, ao aplicar o material,
 * nunca por quadro. Custo O(vértices × segmentos): a lâmina do rio (centenas de vértices, dezenas de segmentos) leva
 * frações de ms. Para malha densa com traçado longo, indexar os segmentos numa grade XZ antes da projeção.
 *
 * @param geometry - A malha da lâmina d'água.
 * @param path - Pontos [x, z] do eixo, da nascente para a foz (2 ou mais).
 */
export function applyWaterFlow(geometry: BufferGeometry, path: readonly FlowPoint[]): void {
  const segments = segmentsOf(path);
  const position = geometry.getAttribute('position');
  if (!position) return;
  const count = position.count;
  const data = new Float32Array(count * FLOW_COMPONENTS);
  // sem traçado válido o atributo existe (o material o lê) e fica zerado: água parada, sem margem
  if (segments.length === 0) {
    geometry.setAttribute(WATER_FLOW_ATTRIBUTE, new BufferAttribute(data, FLOW_COMPONENTS));
    return;
  }
  const along = new Float64Array(count);
  const signed = new Float64Array(count);
  const widest = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    const p = project(segments, position.getX(i), position.getZ(i));
    const [dx, dz] = directionAt(segments, p.k, p.along);
    data[i * FLOW_COMPONENTS] = dx;
    data[i * FLOW_COMPONENTS + 1] = dz;
    along[i] = segments[p.k]!.start + p.along;
    signed[i] = p.d;
    const bucket = Math.floor(along[i]! / WIDTH_WINDOW);
    widest.set(bucket, Math.max(widest.get(bucket) ?? 0, Math.abs(p.d)));
  }
  for (let i = 0; i < count; i++) {
    const bucket = Math.floor(along[i]! / WIDTH_WINDOW);
    const half = Math.max(widest.get(bucket - 1) ?? 0, widest.get(bucket)!, widest.get(bucket + 1) ?? 0);
    data[i * FLOW_COMPONENTS + 2] = half > 0 ? Math.max(-1, Math.min(1, signed[i]! / half)) : 0;
  }
  geometry.setAttribute(WATER_FLOW_ATTRIBUTE, new BufferAttribute(data, FLOW_COMPONENTS));
}
