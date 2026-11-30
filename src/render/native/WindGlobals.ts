/**
 * Globais do vento da vegetação (SPEC-0795, ADR-0794): direção, frequência e rajada, comuns a todo nó com vento. Os
 * três lugares que desenham a fórmula ({@link windScalar}) as leem daqui: o TSL do navegador pelos uniforms abaixo, o
 * núcleo WGSL nativo pelo bloco do objeto e a sombra nativa pelo uniforme do caster. O tempo é o `shaderTime`
 * (`ShaderClock.ts`). Sem nó com vento, nada daqui é lido — o padrão não muda nada.
 */
import { Vector2 } from 'three';
import { uniform } from 'three/tsl';

/** Globais do vento. A direção é no plano XZ (espaço da malha) e é normalizada. */
export interface WindGlobals {
  direction: readonly [number, number];
  /** Radianos por segundo da onda principal. */
  frequency: number;
  /** Peso da rajada (onda mais rápida por cima), em `[0, MAX_WIND_GUST]`. */
  gust: number;
}

/** Frequência padrão da onda (rad/s): um balanço lento de folhagem. */
export const DEFAULT_WIND_FREQUENCY = 1.3;
/** Rajada padrão. */
export const DEFAULT_WIND_GUST = 0.35;
/** Teto da rajada: a folga da esfera de culling conta com ele (`força · (1 + MAX_WIND_GUST)`). */
export const MAX_WIND_GUST = 1;
const DEFAULT_DIRECTION_X = 1;
const DEFAULT_DIRECTION_Z = 0;

/** Direção (x, z) para o TSL. */
export const windDirection = uniform(new Vector2(DEFAULT_DIRECTION_X, DEFAULT_DIRECTION_Z));
/** Frequência para o TSL. */
export const windFrequency = uniform(DEFAULT_WIND_FREQUENCY);
/** Rajada para o TSL. */
export const windGust = uniform(DEFAULT_WIND_GUST);

let version = 0;
/** Materiais com vento vivos: zero = a sombra nativa não chama a ponte do vento (nenhuma chamada nova ao host). */
let windMaterials = 0;

/** Quantos materiais com vento existem agora. */
export function windMaterialCount(): number {
  return windMaterials;
}

/** Conta um material com vento criado (`+1`) ou liberado (`-1`). */
export function trackWindMaterial(delta: number): void {
  windMaterials = Math.max(0, windMaterials + delta);
}

/** Sobe a cada mudança das globais ou dos parâmetros de um nó: o renderer nativo reescreve o bloco de quem tem vento. */
export function windVersion(): number {
  return version;
}

/** Avisa que algum parâmetro de vento mudou (chamado por quem os troca). */
export function bumpWindVersion(): void {
  version++;
}

/**
 * Troca as globais do vento (o que faltar fica como está).
 *
 * @example
 * setWindGlobals({ direction: [1, 0.3], frequency: 1.6, gust: 0.5 });
 */
export function setWindGlobals(globals: Partial<WindGlobals>): void {
  if (globals.direction) {
    const [x, z] = globals.direction;
    const length = Math.hypot(x, z);
    if (length > 0) windDirection.value.set(x / length, z / length);
  }
  if (globals.frequency !== undefined) windFrequency.value = globals.frequency;
  if (globals.gust !== undefined) windGust.value = Math.min(MAX_WIND_GUST, Math.max(0, globals.gust));
  bumpWindVersion();
}

/** As globais atuais (direção já normalizada). */
export function windGlobals(): WindGlobals {
  const d = windDirection.value;
  return { direction: [d.x, d.y], frequency: windFrequency.value, gust: windGust.value };
}
