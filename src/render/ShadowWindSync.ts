/**
 * Vento da vegetação no passe de sombra nativo (SPEC-0795, ADR-0794).
 *
 * Antes de cada passe nativo, manda ao host (`__cortexShadowWind`, `shadow_wind_shim.cpp`) as globais do quadro
 * (direção, frequência, rajada, `shaderTime`) e os parâmetros (`userData.cortexWind`) de cada `InstancedMesh`
 * espelhado cujo material ATUAL tem vento — `setWind` depois de a cena entrar no espelho também chega à sombra. O
 * parâmetro de um nó só atravessa quando muda (`windVersion`), e quem perde o vento é apagado.
 *
 * A flag `kNodeWind` é ESTÁTICA (sai do `build`). Um nó que nasceu com ela e perdeu o vento depois (`setWind(null)`)
 * não é apagado: recebe o "sem vento" ({@link NO_WIND}, força 0). Apagar faria o gate recusar o nó como
 * `position-node` e devolver o passe de sombra inteiro ao `three`.
 *
 * Sem material com vento (e nada registrado nem marcado), retorna antes de qualquer chamada: o host recebe exatamente o
 * de antes.
 */
import type { Object3D } from 'three';
import { shaderTime } from './native/ShaderClock.js';
import { windDirection, windFrequency, windGust, windMaterialCount, windVersion } from './native/WindGlobals.js';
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
  /** Nós que nasceram com `FLAG_WIND` (ver `MirrorSlots.windFlagNodes`). */
  readonly windFlagNodes: ReadonlySet<Object3D>;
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

/**
 * "Sem vento" de um nó marcado com `kNodeWind`: força 0 desloca nada. A base da curva fica em 1 (`yScale` 0,
 * `yOffset` 1) para o `pow(base, flex)` do shader nunca ver `pow(0, ·)`, que pode dar NaN e `0 · NaN` não é 0.
 */
const NO_WIND: Readonly<ParametrosDoVento> = { strength: 0, flex: 1, yScale: 0, yOffset: 1 };
/** `versao` do {@link Enviado} quando o host tem o {@link NO_WIND}; `windVersion()` nunca é negativo. */
const SENT_NO_WIND = -1;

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
  /** Nós com vento (ou "sem vento") no host. Podado quando o nó sai do espelho. */
  private readonly _enviados = new Map<Object3D, Enviado>();
  private _geracao = -1;
  private _api: PonteDoVento | null = null;
  private _espelho: EspelhoDoVento | null = null;
  private _versao = 0;
  private readonly _visitar = (_: unknown, objeto: Object3D): void => this._sincronizar(objeto);
  /** Saiu do espelho: o host já apagou o slot (`eraseIf` do `removeNode`). */
  private readonly _podar = (_: Enviado, objeto: Object3D): void => {
    if (this._espelho!.nodeIndex(objeto) === undefined) this._enviados.delete(objeto);
  };

  /** Roda antes de todo passe nativo, junto do recorte alfa. */
  sync(espelho: EspelhoDoVento): void {
    const api = ponte();
    if (!api) return;
    if (espelho.generation !== this._geracao) {
      // Espelho novo: o host já esqueceu o vento de todos os nós.
      this._geracao = espelho.generation;
      this._enviados.clear();
    }
    if (windMaterialCount() === 0 && this._enviados.size === 0 && espelho.windFlagNodes.size === 0) return;
    // Direto dos uniforms: este caminho roda até duas vezes por quadro (sol + CSM) e não aloca.
    const direcao = windDirection.value;
    api.globals(direcao.x, direcao.y, windFrequency.value, windGust.value, shaderTime.value);
    this._api = api;
    this._espelho = espelho;
    this._versao = windVersion();
    espelho.instancedNodes.forEach(this._visitar);
    if (this._enviados.size > 0) this._enviados.forEach(this._podar);
    this._api = null;
    this._espelho = null;
  }

  private _sincronizar(objeto: Object3D): void {
    const espelho = this._espelho!;
    const indice = espelho.nodeIndex(objeto);
    if (indice === undefined) return;
    const vento = ventoDe(objeto);
    const enviado = this._enviados.get(objeto);
    // Slot novo para o mesmo objeto: o host apagou o antigo quando ele saiu (`eraseIf`).
    const mesmoSlot = enviado !== undefined && enviado.indice === indice;
    if (vento === null && espelho.windFlagNodes.has(objeto)) {
      if (mesmoSlot && enviado.versao === SENT_NO_WIND) return;
      this._enviar(objeto, indice, NO_WIND, SENT_NO_WIND);
      return;
    }
    if (vento === null) {
      if (!enviado) return;
      if (mesmoSlot) this._api!.erase(indice);
      this._enviados.delete(objeto);
      return;
    }
    if (mesmoSlot && enviado.versao === this._versao) return;
    this._enviar(objeto, indice, vento, this._versao);
  }

  private _enviar(objeto: Object3D, indice: number, p: Readonly<ParametrosDoVento>, versao: number): void {
    if (!this._api!.set(indice, p.strength, p.flex, p.yScale, p.yOffset)) return;
    this._enviados.set(objeto, { indice, versao });
  }
}
