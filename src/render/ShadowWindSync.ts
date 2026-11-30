/**
 * Vento da vegetação no passe de sombra nativo (SPEC-0795, ADR-0794).
 *
 * Antes de cada passe nativo, manda ao host (`__cortexShadowWind`, `shadow_wind_shim.cpp`) as globais do quadro
 * (direção, frequência, rajada, `shaderTime`) e os parâmetros (`userData.cortexWind`) de cada `InstancedMesh`
 * espelhado cujo material ATUAL tem vento — `setWind` depois de a cena entrar no espelho também chega à sombra. O
 * parâmetro de um nó só atravessa quando muda (`windVersion`), e quem perde o vento é apagado.
 *
 * Sem material com vento (e nada registrado), retorna antes de qualquer chamada: o host recebe exatamente o de antes.
 */
import type { Object3D } from 'three';
import { shaderTime } from './native/ShaderClock.js';
import { windGlobals, windMaterialCount, windVersion } from './native/WindGlobals.js';
import { WIND_MATERIAL_KEY } from './native/windFormula.js';

/** A ponte `__cortexShadowWind` do host. */
interface PonteDoVento {
  set(no: number, strength: number, flex: number, yScale: number, yOffset: number): boolean;
  erase(no: number): void;
  globals(dirX: number, dirZ: number, frequency: number, gust: number, time: number): void;
}

/** A parte do `NativeSceneMirror` que este módulo usa. */
export interface EspelhoDoVento {
  readonly instancedNodes: ReadonlyMap<Object3D, unknown>;
  nodeIndex(objeto: Object3D): number | undefined;
  readonly generation: number;
}

/** Parâmetros que o material com vento guarda (ver `VegetationWind.ts`). */
interface ParametrosDoVento {
  strength: number;
  flex: number;
  yScale: number;
  yOffset: number;
}

/** O que já foi mandado de um nó. */
interface Enviado {
  indice: number;
  versao: number;
}

function ponte(): PonteDoVento | null {
  return (globalThis as { __cortexShadowWind?: PonteDoVento }).__cortexShadowWind ?? null;
}

/** O vento do material atual do nó, ou `null`. */
function ventoDe(objeto: Object3D): ParametrosDoVento | null {
  const material = (objeto as Object3D & { material?: { userData?: Record<string, unknown> } | unknown[] }).material;
  if (!material || Array.isArray(material)) return null;
  const vento = material.userData?.[WIND_MATERIAL_KEY];
  return typeof vento === 'object' && vento !== null ? (vento as ParametrosDoVento) : null;
}

/** Mantém o vento do host em dia com os `InstancedMesh` do espelho (SPEC-0795). */
export class ShadowWindSync {
  private _enviados = new WeakMap<Object3D, Enviado>();
  /** Nós com vento no host: com zero (e nenhum material com vento), o sync não chama a ponte. */
  private _registrados = 0;
  private _geracao = -1;
  private _api: PonteDoVento | null = null;
  private _espelho: EspelhoDoVento | null = null;
  private _versao = 0;
  private readonly _visitar = (_: unknown, objeto: Object3D): void => this._sincronizar(objeto);

  /** Roda antes de todo passe nativo, junto do recorte alfa. */
  sync(espelho: EspelhoDoVento): void {
    const api = ponte();
    if (!api) return;
    if (espelho.generation !== this._geracao) {
      // Espelho novo: o host já esqueceu o vento de todos os nós.
      this._geracao = espelho.generation;
      this._enviados = new WeakMap();
      this._registrados = 0;
    }
    if (windMaterialCount() === 0 && this._registrados === 0) return;
    const g = windGlobals();
    api.globals(g.direction[0], g.direction[1], g.frequency, g.gust, shaderTime.value);
    this._api = api;
    this._espelho = espelho;
    this._versao = windVersion();
    espelho.instancedNodes.forEach(this._visitar);
    this._api = null;
    this._espelho = null;
  }

  private _sincronizar(objeto: Object3D): void {
    const indice = this._espelho!.nodeIndex(objeto);
    if (indice === undefined) return;
    const api = this._api!;
    const vento = ventoDe(objeto);
    const enviado = this._enviados.get(objeto);
    // Slot novo para o mesmo objeto: o host apagou o antigo quando ele saiu (`eraseIf`).
    const mesmoSlot = enviado !== undefined && enviado.indice === indice;
    if (vento === null) {
      if (!enviado) return;
      if (mesmoSlot) api.erase(indice);
      this._enviados.delete(objeto);
      this._registrados--;
      return;
    }
    if (mesmoSlot && enviado.versao === this._versao) return;
    if (!api.set(indice, vento.strength, vento.flex, vento.yScale, vento.yOffset)) return;
    if (!enviado) this._registrados++;
    this._enviados.set(objeto, { indice, versao: this._versao });
  }
}
