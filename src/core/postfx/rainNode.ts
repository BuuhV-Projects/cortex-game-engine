/** Chuva no grafo TSL do navegador (SPEC-0844): o WGSL de `rainWgsl.ts`, o mesmo do host. */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { RAIN_DATA, type ResolvedRain } from './rain.js';
import { RAIN_AMOUNT_WGSL, RAIN_COVERAGE_WGSL, RAIN_HASH_WGSL } from './rainWgsl.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

const MATRIX_FLOATS = 16;

export interface RainUniforms {
  blocks: { value: THREE.Vector4 }[];
  zones: { value: THREE.Matrix4 }[];
}

export function createRainUniforms(): RainUniforms {
  const t = TSL as Node;
  return {
    blocks: Array.from({ length: RAIN_DATA.ZONES / 4 }, () => t.uniform(new THREE.Vector4())),
    zones: Array.from({ length: (RAIN_DATA.COUNT - RAIN_DATA.ZONES) / MATRIX_FLOATS }, () => t.uniform(new THREE.Matrix4())),
  };
}

export function writeRainUniforms(u: RainUniforms, { data }: ResolvedRain): void {
  u.blocks.forEach((block, i) => block.value.fromArray(data, i * 4));
  u.zones.forEach((zone, i) => zone.value.fromArray(data, RAIN_DATA.ZONES + i * MATRIX_FLOATS));
}

/** `color` (HDR, já com o desfoque) com a chuva na frente. */
export function rainNode(color: Node, depthNode: Node, camera: THREE.Camera, u: RainUniforms): Node {
  const t = TSL as Node;
  const invProjection: Node = t.uniform(camera.projectionMatrixInverse);
  const cameraWorld: Node = t.uniform(camera.matrixWorld);
  const view: Node = t.getViewPosition(t.screenUV, depthNode.sample(t.screenUV).r, invProjection).toVar();
  const ray: Node = t.vec4(view.div(view.z.negate()), 0);
  const tall: Node = invProjection.element(1).y.mul(2);
  const hash: Node = t.wgslFn(RAIN_HASH_WGSL);
  const coverage: Node = t.wgslFn(RAIN_COVERAGE_WGSL, [hash, t.wgslFn(RAIN_AMOUNT_WGSL)]);
  const [a, b, c, d, tint] = u.blocks as Node[];
  const [za, zb, zc, zd] = u.zones as Node[];
  const amount: Node = coverage({
    eye: cameraWorld.mul(t.vec4(0, 0, 0, 1)).xyz,
    dir: cameraWorld.mul(ray).xyz,
    side: cameraWorld.mul(t.vec4(1, 0, 0, 0)).xyz,
    reach: view.z.negate(),
    pixel: tall.div(t.screenSize.y),
    tall, a, b, c, d, za, zb, zc, zd,
  });
  return t.vec4(t.mix(color.rgb, tint.rgb, amount), color.a);
}
