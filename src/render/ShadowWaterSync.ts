/**
 * Água Gerstner no passe de sombra nativo (SPEC-0810, ADR-0809).
 *
 * Antes de cada passe nativo, manda ao host (`__cortexShadowWater`, `shadow_water_shim.cpp`) o `shaderTime` do quadro
 * e, de cada nó do espelho marcado com `FLAG_WATER`, as linhas `waves`, `shape` e a direção do vento do material
 * (`WaterSurfaceSource`, SPEC-0808). Um nó só atravessa quando uma das 10 entradas muda; quem deixa de ser água é
 * apagado (o gate passa a excluí-lo). Sem nó de água no espelho, retorna antes de qualquer chamada.
 */
import type { Material, Object3D } from 'three';
import { shaderTime } from './native/ShaderClock.js';
import { waterSurfaceSource } from './native/models/waterSurface.js';

/** A ponte `__cortexShadowWater` do host. */
interface PonteDaAgua {
  set(
    no: number,
    wavesX: number, wavesY: number, wavesZ: number, wavesW: number,
    shapeX: number, shapeY: number, shapeZ: number, shapeW: number,
    dirX: number, dirZ: number,
  ): boolean;
  erase(no: number): void;
  time(t: number): void;
}

/** A parte do `NativeSceneMirror` que este módulo usa. */
export interface EspelhoDaAgua {
  /** Nós que nasceram com `FLAG_WATER` (ver `MirrorSlots.waterFlagNodes`). */
  readonly waterFlagNodes: ReadonlySet<Object3D>;
  nodeIndex(objeto: Object3D): number | undefined;
  readonly generation: number;
}

/** Entradas mandadas por nó: `waves` (4), `shape` (4), direção (2). */
const ENTRADAS = 10;

interface Enviado {
  indice: number;
  valores: Float64Array;
}

function ponte(): PonteDaAgua | null {
  return (globalThis as { __cortexShadowWater?: PonteDaAgua }).__cortexShadowWater ?? null;
}

/** As 10 entradas do material atual do nó em `out`; `false` = o material não é mais água. */
function lerAgua(objeto: Object3D, out: Float64Array): boolean {
  const material = (objeto as Object3D & { material?: Material | Material[] }).material;
  if (!material || Array.isArray(material)) return false;
  const rows = waterSurfaceSource(material)?.rows;
  if (!rows) return false;
  const w = rows.waves.value;
  const s = rows.shape.value;
  const d = rows.wind.value;
  out.set([w.x, w.y, w.z, w.w, s.x, s.y, s.z, s.w, d.x, d.y]);
  return true;
}

/** Mantém a água do host em dia com os nós de água do espelho (SPEC-0810). */
export class ShadowWaterSync {
  private readonly _enviados = new Map<Object3D, Enviado>();
  private readonly _lido = new Float64Array(ENTRADAS);
  private _geracao = -1;

  /** Roda antes de todo passe nativo, junto do vento. */
  sync(espelho: EspelhoDaAgua): void {
    const api = ponte();
    if (!api) return;
    if (espelho.generation !== this._geracao) {
      // Espelho novo: o host já esqueceu a água de todos os nós.
      this._geracao = espelho.generation;
      this._enviados.clear();
    }
    if (espelho.waterFlagNodes.size === 0 && this._enviados.size === 0) return;
    api.time(shaderTime.value);
    for (const objeto of espelho.waterFlagNodes) this._sincronizar(api, espelho, objeto);
    // saiu do espelho: o host já apagou o slot (`eraseIf` do `removeNode`)
    for (const objeto of this._enviados.keys()) {
      if (!espelho.waterFlagNodes.has(objeto)) this._enviados.delete(objeto);
    }
  }

  private _sincronizar(api: PonteDaAgua, espelho: EspelhoDaAgua, objeto: Object3D): void {
    const indice = espelho.nodeIndex(objeto);
    if (indice === undefined) return;
    const enviado = this._enviados.get(objeto);
    const mesmoSlot = enviado !== undefined && enviado.indice === indice;
    if (!lerAgua(objeto, this._lido)) {
      if (mesmoSlot) api.erase(indice);
      this._enviados.delete(objeto);
      return;
    }
    if (mesmoSlot && this._lido.every((v, i) => v === enviado.valores[i])) return;
    const v = this._lido;
    if (!api.set(indice, v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!, v[9]!)) return;
    this._enviados.set(objeto, { indice, valores: Float64Array.from(v) });
  }
}
