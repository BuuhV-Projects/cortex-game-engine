/**
 * Layout dos `params` por quadro do `__cortexSceneHdr(cor, profundidade, params)`
 * (SPEC-0790). É o contrato com o C++: casa float a float com
 * `native/src/webgpu/post_params.h` (`PostParamsUniform`) e com o `struct Post`
 * do WGSL do composite. Blocos de 4 floats (vec4 do WGSL).
 *
 * Efeito desligado = bloco zerado (intensidade/densidade 0): o host pula o pass.
 */

import * as THREE from 'three';
import type { DepthEffects } from './effects.js';
import { horizonFogSinHeight } from './horizonFogMath.js';
import { projectSun, sunDirection, type SunScreen } from './sunProjection.js';

/** Índice (em floats) de cada bloco. Mudar aqui exige mudar o post_params.h e o WGSL. */
export const POST_PARAMS = {
  /** mat4 (coluna) — projeção inversa da câmera. */
  INV_PROJECTION: 0,
  /** mat4 (coluna) — `camera.matrixWorld` (vista → mundo). */
  CAMERA_WORLD: 16,
  /** near, far, fator do astro na tela (0..1), reservado. */
  CAMERA: 32,
  /** direção para o astro no mundo (xyz), reservado. */
  SUN_DIR: 36,
  /** UV de tela do astro (u, v), reservado ×2. */
  SUN_UV: 40,
  /** AO: intensidade, raio (m), amostras, reservado. */
  AO: 44,
  /** neblina: cor rgb, densidade. */
  FOG_COLOR: 48,
  /** neblina: altura-base, queda, g, opacidade máxima. */
  FOG: 52,
  /** neblina: cor da dispersão rgb, reservado. */
  FOG_SCATTER: 56,
  /** raios: intensidade, decaimento, peso, amostras. */
  SHAFTS: 60,
  /** raios: cor rgb, teto da luminância na máscara (0 = sem teto, SPEC-0803). */
  SHAFTS_COLOR: 64,
  /** mat4 (coluna) — projeção da câmera (o AO projeta as amostras de volta na tela). */
  PROJECTION: 68,
  /** névoa do horizonte (SPEC-0815): cor rgb, seno da altura da faixa (0 = desligada). */
  HORIZON_FOG: 84,
  /** desfoque (SPEC-0826): foco (m), faixa nítida (m), raio no infinito (0 = desligado), teto do raio. */
  DOF: 88,
  /** gotas na lente (SPEC-0842): quantas, reservado ×3. */
  LENS_COUNT: 92,
  /** 16 gotas: centro na tela (u, v), raio (fração da altura), semente. */
  LENS: 96,
  /** cauda de cada gota (raios). */
  LENS_TAIL: 160,
  /** chuva (SPEC-0844): 5 blocos e 16 zonas, na ordem de `RAIN_DATA`. */
  RAIN: 176,
  /** Total de floats (1040 B). */
  COUNT: 260,
} as const;

const _dir = new THREE.Vector3();
const _sun: SunScreen = { u: 0, v: 0, fade: 0 };

/** Escreve até 4 floats a partir de `i`, sem alocar (roda todo quadro). */
function put(out: Float32Array, i: number, a: number, b: number, c: number, d = 0): void {
  out[i] = a;
  out[i + 1] = b;
  out[i + 2] = c;
  out[i + 3] = d;
}

/** Novo buffer de params, zerado (todos os efeitos desligados). */
export function createPostParams(): Float32Array {
  return new Float32Array(POST_PARAMS.COUNT);
}

/**
 * Escreve em `out` os params do quadro: matrizes e planos da câmera, o astro (se
 * houver luz) e os blocos de cada efeito. A câmera precisa das matrizes do quadro
 * (o `render` do three já as atualizou).
 */
export function packPostParams(out: Float32Array, camera: THREE.Camera, fx: DepthEffects): Float32Array {
  out.fill(0);
  out.set(camera.projectionMatrixInverse.elements, POST_PARAMS.INV_PROJECTION);
  out.set(camera.matrixWorld.elements, POST_PARAMS.CAMERA_WORLD);
  out.set(camera.projectionMatrix.elements, POST_PARAMS.PROJECTION);
  const planes = camera as { near?: number; far?: number };
  out[POST_PARAMS.CAMERA] = planes.near ?? 0;
  out[POST_PARAMS.CAMERA + 1] = planes.far ?? 0;

  const source = fx.sunSource;
  if (source) {
    sunDirection(source, _dir);
    projectSun(_dir, camera, _sun);
    out[POST_PARAMS.CAMERA + 2] = _sun.fade;
    put(out, POST_PARAMS.SUN_DIR, _dir.x, _dir.y, _dir.z);
    out[POST_PARAMS.SUN_UV] = _sun.u;
    out[POST_PARAMS.SUN_UV + 1] = _sun.v;
  }
  if (fx.ao) put(out, POST_PARAMS.AO, fx.ao.intensity, fx.ao.radius, fx.ao.samples);
  const fog = fx.heightFog;
  if (fog) {
    put(out, POST_PARAMS.FOG_COLOR, fog.color.r, fog.color.g, fog.color.b, fog.density);
    put(out, POST_PARAMS.FOG, fog.baseHeight, fog.falloff, fog.scatter, fog.maxOpacity);
    put(out, POST_PARAMS.FOG_SCATTER, fog.scatterColor.r, fog.scatterColor.g, fog.scatterColor.b);
  }
  const horizon = fx.horizonFog;
  if (horizon) {
    put(out, POST_PARAMS.HORIZON_FOG, horizon.color.r, horizon.color.g, horizon.color.b, horizonFogSinHeight(horizon.height));
  }
  const shafts = fx.sunShafts;
  if (shafts) {
    put(out, POST_PARAMS.SHAFTS, shafts.intensity, shafts.decay, shafts.weight, shafts.samples);
    put(out, POST_PARAMS.SHAFTS_COLOR, shafts.color.r, shafts.color.g, shafts.color.b, shafts.maxLuminance);
  }
  const dof = fx.depthOfField;
  if (dof) put(out, POST_PARAMS.DOF, dof.focusDistance, dof.focusRange, dof.blur, dof.maxBlur);
  const lens = fx.lensDrops;
  if (lens) {
    out[POST_PARAMS.LENS_COUNT] = lens.count;
    out.set(lens.data, POST_PARAMS.LENS);
    out.set(lens.tails, POST_PARAMS.LENS_TAIL);
  }
  if (fx.rain) out.set(fx.rain.data, POST_PARAMS.RAIN);
  return out;
}
