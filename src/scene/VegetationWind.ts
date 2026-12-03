/**
 * Vento na {@link Vegetation} (SPEC-0795, ADR-0794): o material de cada sub-malha é CLONADO com um `positionNode` TSL
 * da fórmula única ({@link windScalar}) e marcado em `userData.cortexWind` — o efeito conhecido que o renderer nativo e
 * a sombra nativa reproduzem em WGSL. Sem vento, a sub-malha usa o material do GLB, intocado.
 */
import type { InstancedMesh, Material, Matrix4 } from 'three';
import { float, fract, max, positionGeometry, positionLocal, pow, sin, uniform, vec3 } from 'three/tsl';
import { shaderTime } from '../render/native/ShaderClock.js';
import {
  MAX_WIND_GUST, bumpWindVersion, trackWindMaterial, windDirection, windFrequency, windGust,
} from '../render/native/WindGlobals.js';
import { WIND_MATERIAL_KEY, windScalar, type WindOps } from '../render/native/windFormula.js';

/** Chave do `userData` que marca o material com vento e guarda os parâmetros dele ({@link WindMaterialParams}). */
export const WIND_KEY = WIND_MATERIAL_KEY;
/** Curvatura padrão: parábola (a copa balança, o pé fica). */
export const DEFAULT_WIND_FLEX = 2;
/** Altura usada quando o modelo não tem altura (bounds vazios ou abaixo do chão). */
const FALLBACK_MODEL_HEIGHT = 1;
/** Menor força aceita (o schema exige ≥ 0): negativa ou não finita vira esta. */
const MIN_WIND_STRENGTH = 0;
/** O vento é no plano XZ: o deslocamento em Y é nulo. */
const NO_VERTICAL_SWAY = 0;

/** Vento de um nó `vegetation`: amplitude (metros no topo do modelo) e curvatura. */
export interface VegetationWind {
  strength: number;
  flex?: number;
}

/**
 * O que o material com vento guarda em `userData.cortexWind` (lido pelo nativo): força, curvatura e a conversão do `y`
 * da geometria da sub-malha para a altura 0..1 do modelo (`y·yScale + yOffset`).
 */
export interface WindMaterialParams {
  strength: number;
  flex: number;
  yScale: number;
  yOffset: number;
}

// TSL não tem tipo comum útil entre `float()`, `uniform()` e os swizzles: o backend trata os nós como opacos.
/* eslint-disable @typescript-eslint/no-explicit-any */
type TslNode = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

const TSL_WIND_OPS: WindOps<TslNode> = {
  num: (v) => float(v),
  add: (a, b) => a.add(b),
  mul: (a, b) => a.mul(b),
  sin: (a) => sin(a),
  pow: (a, b) => pow(a, b),
  max: (a, b) => max(a, b),
  fract: (a) => fract(a),
};

interface WindUniforms {
  strength: TslNode;
  flex: TslNode;
  yScale: TslNode;
  yOffset: TslNode;
}

/** Os uniforms de cada clone com vento (trocar a força não recompila) e o material original dele. */
const windState = new WeakMap<Material, { uniforms: WindUniforms; original: Material }>();

/**
 * Valida como o schema: força ≥ 0 e `flex` > 0 (fora disso, {@link DEFAULT_WIND_FLEX}). `flex` 0 daria `pow(0, 0)` no
 * shader, indefinido, e a vegetação podia sumir em NaN.
 */
export function sanitizeWind(wind: VegetationWind): VegetationWind {
  const strength = Number.isFinite(wind.strength) ? Math.max(MIN_WIND_STRENGTH, wind.strength) : MIN_WIND_STRENGTH;
  const flex = wind.flex !== undefined && Number.isFinite(wind.flex) && wind.flex > 0 ? wind.flex : DEFAULT_WIND_FLEX;
  return { strength, flex };
}

/** Parâmetros de uma sub-malha: `local` = transform dela no modelo; `modelHeight` = topo do modelo. */
export function windParams(wind: VegetationWind, local: { elements: ArrayLike<number> }, modelHeight: number): WindMaterialParams {
  const height = modelHeight > 0 ? modelHeight : FALLBACK_MODEL_HEIGHT;
  const e = local.elements;
  // ponytail: só a escala/translação em Y do `local` (ignora inclinação da sub-malha); basta para modelos em pé.
  return { strength: wind.strength, flex: wind.flex ?? DEFAULT_WIND_FLEX, yScale: e[5]! / height, yOffset: e[13]! / height };
}

/** Clone de `original` com o vento (positionNode TSL + `userData.cortexWind`). */
export function windMaterial(original: Material, params: WindMaterialParams): Material {
  const material = original.clone();
  const uniforms: WindUniforms = {
    strength: uniform(params.strength),
    flex: uniform(params.flex),
    yScale: uniform(params.yScale),
    yOffset: uniform(params.yOffset),
  };
  const scalar = windScalar(TSL_WIND_OPS, {
    y: positionGeometry.y,
    yScale: uniforms.yScale,
    yOffset: uniforms.yOffset,
    flex: uniforms.flex,
    // no positionNode a instância já está aplicada: a fase sai da posição no mundo da malha (ADR-0813)
    x: positionLocal.x,
    z: positionLocal.z,
    timeFrequency: shaderTime.mul(windFrequency),
    gust: windGust,
  });
  const amount: TslNode = uniforms.strength.mul(scalar);
  const direction: TslNode = windDirection;
  (material as Material & { positionNode: unknown }).positionNode = positionLocal.add(
    vec3(direction.x.mul(amount), float(NO_VERTICAL_SWAY), direction.y.mul(amount)),
  );
  material.userData[WIND_KEY] = { ...params };
  windState.set(material, { uniforms, original });
  trackWindMaterial(1);
  return material;
}

/** Folga da esfera de culling de cada instância: o deslocamento máximo (`força · (1 + rajada máxima)`). */
export function windMargin(wind: VegetationWind | null): number {
  return wind ? Math.abs(wind.strength) * (1 + MAX_WIND_GUST) : 0;
}

/**
 * Liga (ou atualiza) o vento em todas as sub-malhas: a 1ª vez troca o material pelo clone; depois só os uniforms e o
 * `userData` mudam (sem recompilar).
 */
export function applyWind(subs: readonly { mesh: InstancedMesh; local: Matrix4 }[], wind: VegetationWind, modelHeight: number): void {
  for (const { mesh, local } of subs) {
    const params = windParams(wind, local, modelHeight);
    const current = mesh.material as Material;
    const state = windState.get(current);
    if (!state) {
      mesh.material = windMaterial(current, params);
      continue;
    }
    state.uniforms.strength.value = params.strength;
    state.uniforms.flex.value = params.flex;
    state.uniforms.yScale.value = params.yScale;
    state.uniforms.yOffset.value = params.yOffset;
    current.userData[WIND_KEY] = { ...params };
  }
  bumpWindVersion();
}

/** Desliga o vento: devolve o material original de cada sub-malha e libera os clones. */
export function releaseWind(subs: readonly { mesh: InstancedMesh }[]): void {
  for (const { mesh } of subs) {
    const current = mesh.material as Material;
    const state = windState.get(current);
    if (!state) continue;
    mesh.material = state.original;
    windState.delete(current);
    trackWindMaterial(-1);
    current.dispose();
  }
  bumpWindVersion();
}
