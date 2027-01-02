/**
 * Efeitos de pós que leem PROFUNDIDADE (ADR-0789): oclusão de ambiente (SPEC-0791),
 * neblina de altura com dispersão (SPEC-0792) e raios de sol/lua (SPEC-0793).
 *
 * Aqui moram só as opções, os padrões e o estado vivo (alterado pelos `set*` do
 * `PostFX`). O navegador lê este estado em uniforms TSL; o host nativo o recebe
 * empacotado nos `params` do `__cortexSceneHdr` (`postParams.ts`).
 *
 * Tudo DESLIGADO por padrão: sem o campo na opção do `PostFX`, o efeito não existe
 * (nem nó no grafo, nem profundidade, nem pass no host).
 */

import * as THREE from 'three';
import { createLensDrops, type ResolvedLensDrops } from './lensDrops.js';
import { createRain, type RainConfig, type ResolvedRain } from './rain.js';

/** Oclusão de ambiente pela profundidade (SPEC-0791). */
export interface AOConfig {
  /** Força do escurecimento [0..1]; 0 desliga sem recompilar. @default 1 */
  intensity?: number;
  /** Raio de busca em metros (espaço de vista). @default 1 */
  radius?: number;
  /** Amostras no hemisfério (host: até 16). @default 8 */
  samples?: number;
}

/** Neblina de altura com dispersão do sol/lua (SPEC-0792). */
export interface HeightFogConfig {
  /** Cor da neblina (linear da cena). @default 0xb0b8c0 */
  color?: THREE.ColorRepresentation;
  /** Densidade na altura-base (por metro); 0 desliga. @default 0.02 */
  density?: number;
  /** Altura (m, mundo) onde a densidade vale `density`. @default 0 */
  baseHeight?: number;
  /** Queda exponencial da densidade por metro acima da base. @default 0.1 */
  falloff?: number;
  /** Cor da luz espalhada na direção do astro. @default a própria `color` */
  scatterColor?: THREE.ColorRepresentation;
  /** Anisotropia do lóbulo Henyey-Greenstein (g, 0..0,95). @default 0 */
  scatter?: number;
  /** Opacidade máxima [0..1] (o céu continua visível). @default 1 */
  maxOpacity?: number;
  /** Luz direcional (sol/lua) que dá a direção da dispersão. @default a `source` dos raios, se houver */
  source?: THREE.Object3D;
}

/** Névoa no pé do céu (SPEC-0815): o céu perto do horizonte puxado para a cor da névoa linear. */
export interface HorizonFogConfig {
  /** Cor da faixa (linear da cena); passe a da `scene.fog`. @default 0xb0b8c0 */
  color?: THREE.ColorRepresentation;
  /** Ângulo (graus) acima do horizonte onde a névoa some; 0 desliga. @default 8 */
  height?: number;
}

/** Raios de sol/lua em tela (SPEC-0793). */
export interface SunShaftsConfig {
  /** Luz direcional (sol/lua): a direção sai do objeto a cada quadro. */
  source: THREE.Object3D;
  /** Força dos raios somados na cor HDR; 0 desliga. @default 1 */
  intensity?: number;
  /** Queda do peso a cada amostra do desfoque radial [0..1]. @default 0.95 */
  decay?: number;
  /** Peso inicial de cada amostra [0..1]. @default 0.4 */
  weight?: number;
  /** Amostras do desfoque radial (host: até 64). @default 32 */
  samples?: number;
  /** Cor dos raios (linear). @default branco */
  color?: THREE.ColorRepresentation;
  /**
   * Teto da luminância HDR do céu que entra na máscara, acima do limiar (SPEC-0803). Um sol de HDRI de dia passa
   * de dezenas de milhares e lava a tela; de 2 a 8 segura o clarão. 0 = sem teto. @default 0
   */
  maxLuminance?: number;
}

/** Desfoque de profundidade (SPEC-0826): nítido no foco, desfocado na frente e no fundo. */
export interface DepthOfFieldConfig {
  /** Distância da câmera ao plano nítido (m). @default 10 */
  focusDistance?: number;
  /** Espessura da faixa toda nítida, em volta do foco (m). @default 0 */
  focusRange?: number;
  /** Raio do desfoque no infinito, em fração da altura da tela; 0 desliga. @default 0.01 */
  blur?: number;
  /** Teto do raio (fração da altura): segura o que está colado na câmera. @default 0.02 */
  maxBlur?: number;
}

/** Estado resolvido de cada efeito (sem opcionais). */
export interface ResolvedAO {
  intensity: number;
  radius: number;
  samples: number;
}

export interface ResolvedHeightFog {
  color: THREE.Color;
  density: number;
  baseHeight: number;
  falloff: number;
  scatterColor: THREE.Color;
  scatter: number;
  maxOpacity: number;
  source: THREE.Object3D | null;
}

export interface ResolvedHorizonFog {
  color: THREE.Color;
  /** graus, 0..90 */
  height: number;
}

export interface ResolvedSunShafts {
  source: THREE.Object3D;
  intensity: number;
  decay: number;
  weight: number;
  samples: number;
  color: THREE.Color;
  maxLuminance: number;
}

export interface ResolvedDepthOfField {
  focusDistance: number;
  focusRange: number;
  blur: number;
  maxBlur: number;
}

const AO_DEFAULTS = { intensity: 1, radius: 1, samples: 8 } as const;
const FOG_DEFAULT_COLOR = 0xb0b8c0;
const FOG_DEFAULTS = { density: 0.02, baseHeight: 0, falloff: 0.1, scatter: 0, maxOpacity: 1 } as const;
const SHAFT_DEFAULTS = { intensity: 1, decay: 0.95, weight: 0.4, samples: 32, maxLuminance: 0 } as const;
const DOF_DEFAULTS = { focusDistance: 10, focusRange: 0, blur: 0.01, maxBlur: 0.02 } as const;
/** Teto do raio: acima disto as amostras da espiral ficam espaçadas demais. */
export const DOF_MAX_BLUR = 0.05;
const HORIZON_DEFAULT_HEIGHT = 8;
/** Teto da altura da faixa: acima do zênite não há céu para cobrir. */
const HORIZON_MAX_HEIGHT = 90;
/** Teto do g do Henyey-Greenstein: em 1 o lóbulo vira um delta (divisão por zero). */
export const MAX_SCATTER_G = 0.95;

function clamp(v: number, lo: number, hi: number): number {
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;
}

/** Aplica `p` (parcial) sobre o AO resolvido `into`. */
export function applyAO(into: ResolvedAO, p: AOConfig): void {
  if (p.intensity !== undefined) into.intensity = clamp(p.intensity, 0, 1);
  if (p.radius !== undefined) into.radius = Math.max(0, p.radius);
  if (p.samples !== undefined) into.samples = Math.max(1, Math.round(p.samples));
}

/** Aplica `p` (parcial) sobre a neblina resolvida `into`. */
export function applyHeightFog(into: ResolvedHeightFog, p: HeightFogConfig): void {
  if (p.color !== undefined) into.color.set(p.color);
  if (p.density !== undefined) into.density = Math.max(0, p.density);
  if (p.baseHeight !== undefined) into.baseHeight = p.baseHeight;
  if (p.falloff !== undefined) into.falloff = Math.max(0, p.falloff);
  if (p.scatterColor !== undefined) into.scatterColor.set(p.scatterColor);
  if (p.scatter !== undefined) into.scatter = clamp(p.scatter, -MAX_SCATTER_G, MAX_SCATTER_G);
  if (p.maxOpacity !== undefined) into.maxOpacity = clamp(p.maxOpacity, 0, 1);
  if (p.source !== undefined) into.source = p.source;
}

/** Aplica `p` (parcial) sobre a névoa do horizonte resolvida `into`. */
export function applyHorizonFog(into: ResolvedHorizonFog, p: HorizonFogConfig): void {
  if (p.color !== undefined) into.color.set(p.color);
  if (p.height !== undefined) into.height = clamp(p.height, 0, HORIZON_MAX_HEIGHT);
}

/** Aplica `p` (parcial) sobre os raios resolvidos `into`. */
export function applySunShafts(into: ResolvedSunShafts, p: Partial<SunShaftsConfig>): void {
  if (p.source !== undefined) into.source = p.source;
  if (p.intensity !== undefined) into.intensity = Math.max(0, p.intensity);
  if (p.decay !== undefined) into.decay = clamp(p.decay, 0, 1);
  if (p.weight !== undefined) into.weight = clamp(p.weight, 0, 1);
  if (p.samples !== undefined) into.samples = Math.max(1, Math.round(p.samples));
  if (p.color !== undefined) into.color.set(p.color);
  if (p.maxLuminance !== undefined) into.maxLuminance = clamp(p.maxLuminance, 0, Infinity);
}

/** Aplica `p` (parcial) sobre o desfoque resolvido `into`. */
export function applyDepthOfField(into: ResolvedDepthOfField, p: DepthOfFieldConfig): void {
  if (p.focusDistance !== undefined) into.focusDistance = clamp(p.focusDistance, 0, Infinity);
  if (p.focusRange !== undefined) into.focusRange = clamp(p.focusRange, 0, Infinity);
  if (p.blur !== undefined) into.blur = clamp(p.blur, 0, Infinity);
  if (p.maxBlur !== undefined) into.maxBlur = clamp(p.maxBlur, 0, DOF_MAX_BLUR);
}

/** Opções dos efeitos, como chegam no `PostFXOptions`. */
export interface DepthEffectOptions {
  ao?: AOConfig;
  heightFog?: HeightFogConfig;
  horizonFog?: HorizonFogConfig;
  sunShafts?: SunShaftsConfig;
  depthOfField?: DepthOfFieldConfig;
  lensDrops?: boolean;
  rain?: RainConfig;
}

/**
 * Estado vivo dos efeitos de profundidade de um `PostFX`. Cada efeito é `null`
 * quando não veio na opção: aí ele não existe (e os `set*` não o criam — o grafo
 * do navegador é montado uma vez, no construtor).
 */
export class DepthEffects {
  readonly ao: ResolvedAO | null;
  readonly heightFog: ResolvedHeightFog | null;
  readonly horizonFog: ResolvedHorizonFog | null;
  readonly sunShafts: ResolvedSunShafts | null;
  readonly depthOfField: ResolvedDepthOfField | null;
  /** Não lê profundidade, mas viaja no mesmo canal (SPEC-0842). */
  readonly lensDrops: ResolvedLensDrops | null;
  readonly rain: ResolvedRain | null;

  constructor(options: DepthEffectOptions) {
    this.ao = options.ao ? { ...AO_DEFAULTS } : null;
    if (this.ao && options.ao) applyAO(this.ao, options.ao);
    if (options.heightFog) {
      const color = new THREE.Color(options.heightFog.color ?? FOG_DEFAULT_COLOR);
      this.heightFog = { ...FOG_DEFAULTS, color, scatterColor: color.clone(), source: null };
      applyHeightFog(this.heightFog, options.heightFog);
      // sem `scatterColor` explícito ela acompanha a `color` resolvida
      if (options.heightFog.scatterColor === undefined) this.heightFog.scatterColor.copy(this.heightFog.color);
    } else {
      this.heightFog = null;
    }
    if (options.horizonFog) {
      this.horizonFog = { color: new THREE.Color(FOG_DEFAULT_COLOR), height: HORIZON_DEFAULT_HEIGHT };
      applyHorizonFog(this.horizonFog, options.horizonFog);
    } else {
      this.horizonFog = null;
    }
    if (options.sunShafts) {
      this.sunShafts = { ...SHAFT_DEFAULTS, source: options.sunShafts.source, color: new THREE.Color(1, 1, 1) };
      applySunShafts(this.sunShafts, options.sunShafts);
    } else {
      this.sunShafts = null;
    }
    this.depthOfField = options.depthOfField ? { ...DOF_DEFAULTS } : null;
    if (this.depthOfField && options.depthOfField) applyDepthOfField(this.depthOfField, options.depthOfField);
    this.lensDrops = options.lensDrops ? createLensDrops() : null;
    this.rain = options.rain ? createRain(options.rain) : null;
  }

  /** Algum efeito foi pedido? Só então a RT HDR ganha profundidade e o host recebe `params`. */
  get any(): boolean {
    return (
      this.ao !== null || this.heightFog !== null || this.horizonFog !== null || this.sunShafts !== null ||
      this.depthOfField !== null || this.lensDrops !== null || this.rain !== null
    );
  }

  /** Luz que dá a direção do astro (raios primeiro, depois a da neblina), ou `null`. */
  get sunSource(): THREE.Object3D | null {
    return this.sunShafts?.source ?? this.heightFog?.source ?? null;
  }
}
