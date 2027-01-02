/** Estado da chuva da cadeia de pós (SPEC-0844): opções, padrões e o bloco que vai aos uniforms e ao host. */

import * as THREE from 'three';

/** Faixa no eixo X do mundo onde chove outro tanto. */
export interface RainZone {
  /** Início (m). */
  from: number;
  /** Fim (m). */
  to: number;
  /** Quanto chove, 0 a 1. */
  amount: number;
}

/** Guarda-chuva: embaixo dele não chove. */
export interface RainCover {
  x: number;
  /** Altura da cobertura (m). */
  y: number;
  z: number;
  /** Meia largura (m). */
  half: number;
  /** Meia profundidade (m). */
  depth: number;
}

/** Ajustes da chuva. */
export interface RainConfig {
  /** Relógio da chuva (s): quem o anda é o jogo. @default 0 */
  time?: number;
  /** Quanto chove fora das zonas, 0 a 1. @default 1 */
  amount?: number;
  /** Até {@link MAX_RAIN_ZONES} faixas; vence a primeira que contém o fio. @default nenhuma */
  zones?: readonly RainZone[];
  /** Além desta distância da câmera (m) vale `backAmount`, sem olhar as zonas. @default sem fundo */
  backDistance?: number;
  /** Quanto chove no fundo, 0 a 1. @default 1 */
  backAmount?: number;
  /** Guarda-chuva; `null` tira. @default nenhum */
  cover?: RainCover | null;
  /** Cor dos fios (linear da cena). @default 0xd5e2e8 */
  color?: THREE.ColorRepresentation;
  /** Força, 0 a 1; 0 desliga. @default 0.6 */
  opacity?: number;
  /** Queda (m/s). @default 8 */
  speed?: number;
  /** Comprimento do fio (m). @default 0.3 */
  length?: number;
  /** Largura do fio, em fração da altura da tela. @default 0.0014 */
  width?: number;
  /** Metros para o lado (direita da câmera) a cada metro que cai. @default 0 */
  slant?: number;
  /** Distância (m) da primeira camada. @default 1.2 */
  near?: number;
  /** Distância (m) da última camada. @default 12 */
  far?: number;
}

/** Teto de zonas (quatro mat4 no shader). */
export const MAX_RAIN_ZONES = 16;
const ZONE_FLOATS = 4;
/** Índice de cada bloco de 4 floats em `data`; a ordem é a dos parâmetros do WGSL, com a cor no fim. */
export const RAIN_DATA = { A: 0, B: 4, C: 8, D: 12, COLOR: 16, ZONES: 20, COUNT: 20 + MAX_RAIN_ZONES * ZONE_FLOATS } as const;
const NO_BACK = 1e9;
const MIN_LENGTH = 0.01;
const MIN_NEAR = 0.05;

export interface ResolvedRain {
  data: Float32Array;
}

const _color = new THREE.Color();
const unit = (v: number): number => (v > 0 ? Math.min(v, 1) : 0);
const finite = (v: number, fallback: number): number => (Number.isFinite(v) ? v : fallback);

export function createRain(config: RainConfig): ResolvedRain {
  const rain = { data: new Float32Array(RAIN_DATA.COUNT) };
  applyRain(rain, {
    time: 0, amount: 1, backDistance: NO_BACK, backAmount: 1, color: 0xd5e2e8, opacity: 0.6, speed: 8, length: 0.3, width: 0.0014, slant: 0, near: 1.2, far: 12,
  });
  applyRain(rain, config);
  return rain;
}

/** Aplica `p` (parcial) sobre a chuva resolvida, sem alocar (roda todo quadro). */
export function applyRain({ data }: ResolvedRain, p: RainConfig): void {
  const { A, B, C, D, COLOR, ZONES } = RAIN_DATA;
  if (p.amount !== undefined) data[A] = unit(p.amount);
  if (p.opacity !== undefined) data[A + 1] = unit(p.opacity);
  if (p.time !== undefined) data[A + 2] = finite(p.time, 0);
  if (p.slant !== undefined) data[A + 3] = finite(p.slant, 0);
  if (p.speed !== undefined) data[B] = finite(p.speed, 0);
  if (p.length !== undefined) data[B + 1] = Math.max(MIN_LENGTH, finite(p.length, MIN_LENGTH));
  if (p.width !== undefined) data[B + 2] = Math.max(0, finite(p.width, 0));
  if (p.backDistance !== undefined) data[B + 3] = Math.min(NO_BACK, Math.max(0, p.backDistance || 0));
  if (p.near !== undefined) data[C] = Math.max(MIN_NEAR, finite(p.near, MIN_NEAR));
  if (p.far !== undefined) data[C + 1] = finite(p.far, 0);
  data[C + 1] = Math.max(data[C + 1]!, data[C]! * 1.01);
  if (p.backAmount !== undefined) data[D + 3] = unit(p.backAmount);
  if (p.color !== undefined) _color.set(p.color).toArray(data, COLOR);
  if (p.cover !== undefined) {
    const c = p.cover;
    data[C + 2] = c ? Math.max(0, finite(c.half, 0)) : 0;
    data[C + 3] = c ? Math.max(0, finite(c.depth, 0)) : 0;
    data[D] = c ? finite(c.x, 0) : 0;
    data[D + 1] = c ? finite(c.y, 0) : 0;
    data[D + 2] = c ? finite(c.z, 0) : 0;
  }
  if (!p.zones) return;
  data.fill(0, ZONES);
  const count = Math.min(p.zones.length, MAX_RAIN_ZONES);
  for (let i = 0; i < count; i++) {
    const zone = p.zones[i]!;
    const at = ZONES + i * ZONE_FLOATS;
    data[at] = finite(zone.from, 0);
    data[at + 1] = finite(zone.to, 0);
    data[at + 2] = unit(zone.amount);
  }
}
