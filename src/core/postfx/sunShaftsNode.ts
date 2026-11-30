/**
 * Raios de sol/lua no grafo TSL do navegador (SPEC-0793): a mesma máscara do host
 * (céu × disco do astro + luminância HDR acima do limiar no halo dele, SPEC-0801, com teto opcional, SPEC-0803)
 * numa textura, e o
 * `radialBlur` do three em direção ao astro projetado (`sunProjection.ts`). As
 * constantes são as do host (`post_math.h`), para a paridade.
 *
 * Diferenças aceitas (ADR-0789): a máscara roda em resolução cheia (o
 * `convertToTexture` do three segue o tamanho do renderer) e o `radialBlur` tem
 * ruído de amostragem contra o banding.
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { radialBlur } from 'three/examples/jsm/tsl/display/radialBlur.js';
import type { ResolvedSunShafts } from './effects.js';
import type { SunScreen } from './sunProjection.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Disco do astro na máscara (UV corrigida pelo aspecto) = kSunDiscInner/Outer do host. */
export const SUN_DISC_INNER = 0.02;
export const SUN_DISC_OUTER = 0.08;
/** Luminância HDR do céu acima da qual ele entra na máscara = kShaftLumThreshold. */
export const SHAFT_LUM_THRESHOLD = 1;
/**
 * Halo do céu claro (SPEC-0801) = kShaftHaloInner/Outer: a luminância vale cheia até o interno e some no externo.
 * Sem ele, luzes de cidade longe do astro viravam traços pontilhados.
 */
export const SHAFT_HALO_INNER = 0.15;
export const SHAFT_HALO_OUTER = 0.35;
/** Exposição do desfoque radial = kShaftExposure (o padrão do `radialBlur`). */
export const SHAFT_EXPOSURE = 5;
/** Profundidade do céu (plano far). */
const SKY_DEPTH = 1;
/** Centro da tela em UV (posição inicial do astro antes do primeiro quadro). */
const SCREEN_CENTER = 0.5;

/** Uniforms dos raios, escritos por quadro. */
export interface SunShaftsUniforms {
  center: { value: THREE.Vector2 };
  /** intensidade × fator do astro na tela */
  intensity: { value: number };
  decay: { value: number };
  weight: { value: number };
  count: { value: number };
  color: { value: THREE.Color };
  /** teto do termo da luminância na máscara; 0 = sem teto (SPEC-0803) */
  maxLuminance: { value: number };
}

export function createSunShaftsUniforms(): SunShaftsUniforms {
  const u = TSL.uniform as unknown as (v: unknown) => { value: unknown };
  return {
    center: u(new THREE.Vector2(SCREEN_CENTER, SCREEN_CENTER)),
    intensity: u(0),
    decay: u(0),
    weight: u(0),
    count: u(1),
    color: u(new THREE.Color(1, 1, 1)),
    maxLuminance: u(0),
  } as unknown as SunShaftsUniforms;
}

/** Estado vivo + astro projetado → uniforms. Astro fora da tela: intensidade 0. */
export function writeSunShaftsUniforms(u: SunShaftsUniforms, s: ResolvedSunShafts, sun: SunScreen): void {
  u.center.value.set(sun.u, sun.v);
  u.intensity.value = s.intensity * sun.fade;
  u.decay.value = s.decay;
  u.weight.value = s.weight;
  u.count.value = s.samples;
  u.color.value.copy(s.color);
  u.maxLuminance.value = s.maxLuminance;
}

/** Nós dos raios: a textura da máscara (para o `dispose`) e o valor somável na cor HDR. */
export interface SunShaftsNodes {
  mask: Node;
  shafts: Node;
}

/** Máscara a partir da cor HDR da cena (`sceneColor`) e da profundidade, e o desfoque radial dela. */
export function sunShaftsNode(sceneColor: Node, depthNode: Node, u: SunShaftsUniforms): SunShaftsNodes {
  const t = TSL as Node;
  const n = u as unknown as Record<keyof SunShaftsUniforms, Node>;
  const depth: Node = depthNode.sample(t.screenUV).r;
  const aspect: Node = t.screenSize.x.div(t.screenSize.y);
  const toSun: Node = t.screenUV.sub(n.center).mul(t.vec2(aspect, 1));
  const disc: Node = t.float(1).sub(t.smoothstep(SUN_DISC_INNER, SUN_DISC_OUTER, t.length(toSun)));
  const halo: Node = t.float(1).sub(t.smoothstep(SHAFT_HALO_INNER, SHAFT_HALO_OUTER, t.length(toSun)));
  const over: Node = t.max(t.luminance(sceneColor.rgb).sub(SHAFT_LUM_THRESHOLD), 0);
  const capped: Node = t.select(n.maxLuminance.greaterThan(0), t.min(over, n.maxLuminance), over);
  const bright: Node = capped.mul(halo);
  const value: Node = t.select(depth.greaterThanEqual(SKY_DEPTH), disc.add(bright), t.float(0));
  const mask: Node = t.convertToTexture(t.vec4(t.vec3(value), 1));
  const blurred: Node = radialBlur(mask, {
    center: n.center,
    weight: n.weight,
    decay: n.decay,
    count: n.count,
    exposure: t.float(SHAFT_EXPOSURE),
  });
  return { mask, shafts: blurred.r.mul(n.color).mul(n.intensity) };
}
