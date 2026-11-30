/**
 * Sol/lua na tela (SPEC-0793): direção do astro no mundo, projeção em UV de tela
 * e o fator que apaga os raios quando ele sai da tela ou fica atrás da câmera.
 *
 * JS puro (só `three` de matemática), testado sem GPU. Os dois alvos usam o mesmo
 * resultado: o navegador nos uniforms do `radialBlur`, o host nos `params`.
 */

import * as THREE from 'three';

/** Quanto além da borda (em NDC) o astro ainda dá raios, apagando até zero. */
export const SUN_EDGE_FADE_NDC = 0.5;
/** Cosseno com o eixo da câmera abaixo do qual os raios apagam (astro quase de lado). */
export const SUN_FORWARD_FADE_COS = 0.1;

/** Astro projetado: UV de tela (y para baixo, como as texturas) e o fator de apagamento [0..1]. */
export interface SunScreen {
  u: number;
  v: number;
  fade: number;
}

/** NDC [-1, 1] → UV [0, 1]: metade da escala, centro em 0,5. */
const NDC_TO_UV = 0.5;

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _clip = new THREE.Vector4();

/**
 * Direção (unitária, mundo) que aponta PARA o astro: posição da luz menos a do
 * alvo dela (`DirectionalLight.target`), ou a posição em relação à origem.
 */
export function sunDirection(source: THREE.Object3D, out: THREE.Vector3): THREE.Vector3 {
  source.getWorldPosition(out);
  const target = (source as { target?: THREE.Object3D }).target;
  if (target) out.sub(target.getWorldPosition(_a));
  return out.lengthSq() > 0 ? out.normalize() : out.set(0, 1, 0);
}

/**
 * Projeta a direção `dir` (para o astro, mundo) na tela de `camera`. Atrás da
 * câmera o fator é 0; fora da tela ele cai linearmente até zero em
 * {@link SUN_EDGE_FADE_NDC} além da borda.
 */
export function projectSun(dir: THREE.Vector3, camera: THREE.Camera, out: SunScreen): SunScreen {
  // direção no espaço de vista (w = 0: astro no infinito, a translação da câmera não conta)
  const view = _b.copy(dir).transformDirection(camera.matrixWorldInverse);
  const forward = -view.z;
  _clip.set(view.x, view.y, view.z, 0).applyMatrix4(camera.projectionMatrix);
  if (forward <= 0 || _clip.w <= 0) {
    out.u = NDC_TO_UV;
    out.v = NDC_TO_UV;
    out.fade = 0;
    return out;
  }
  const nx = _clip.x / _clip.w;
  const ny = _clip.y / _clip.w;
  out.u = nx * NDC_TO_UV + NDC_TO_UV;
  out.v = NDC_TO_UV - ny * NDC_TO_UV;
  const outside = Math.max(Math.abs(nx), Math.abs(ny)) - 1;
  const edge = THREE.MathUtils.clamp(1 - outside / SUN_EDGE_FADE_NDC, 0, 1);
  const side = THREE.MathUtils.clamp(forward / SUN_FORWARD_FADE_COS, 0, 1);
  out.fade = edge * side;
  return out;
}
