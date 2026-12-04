/**
 * Névoa no pé do céu no grafo TSL do navegador (SPEC-0815): a fórmula de `horizonFogMath.ts` (e do composite do
 * host), só nos pixels de céu do `pass` da cena (profundidade 1).
 *
 * Usa o namespace `TSL` do `three/webgpu` só dentro das funções (mesmo motivo do `heightFogNode`).
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import type { ResolvedHorizonFog } from './effects.js';
import { heightFogAtNode, type HeightFogUniforms } from './heightFogNode.js';
import { horizonFogSinHeight } from './horizonFogMath.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Profundidade do fundo limpo (o céu). */
const SKY_DEPTH = 1;
/** Piso da borda do `smoothstep` (bordas iguais são indefinidas no WGSL). */
const MIN_SIN_HEIGHT = 1e-6;

/** Uniforms da névoa do horizonte: cor rgb e seno da altura da faixa; `far` da câmera, escrito por quadro. */
export interface HorizonFogUniforms {
  params: { value: THREE.Vector4 };
  far: { value: number };
}

/** Cria os uniforms (valores do estado atual). */
export function createHorizonFogUniforms(fog: ResolvedHorizonFog, camera: THREE.Camera): HorizonFogUniforms {
  const u = TSL.uniform as unknown as (v: unknown) => { value: unknown };
  const uniforms = { params: u(new THREE.Vector4()), far: u(0) } as unknown as HorizonFogUniforms;
  writeHorizonFogUniforms(uniforms, fog, camera);
  return uniforms;
}

/** Copia o estado vivo e o `far` atual da câmera para os uniforms (o host lê o `far` dos params a cada quadro). */
export function writeHorizonFogUniforms(u: HorizonFogUniforms, fog: ResolvedHorizonFog, camera: THREE.Camera): void {
  u.params.value.set(fog.color.r, fog.color.g, fog.color.b, horizonFogSinHeight(fog.height));
  u.far.value = (camera as { far?: number }).far ?? 0;
}

/**
 * `color` (HDR linear) com o céu perto do horizonte puxado para a cor do chão enevoado: a cor da faixa passa pela
 * neblina de altura (`fog`, se ligada) num ponto virtual na base dela, a `far` metros na direção horizontal do pixel.
 */
export function horizonFogNode(
  color: Node,
  depthNode: Node,
  camera: THREE.Camera,
  u: HorizonFogUniforms,
  fog: HeightFogUniforms | null,
): Node {
  const t = TSL as Node;
  const params: Node = u.params as unknown as Node;
  const invProjection: Node = t.uniform(camera.projectionMatrixInverse);
  const cameraWorld: Node = t.uniform(camera.matrixWorld);
  const depth: Node = depthNode.sample(t.screenUV).r;
  const view: Node = t.getViewPosition(t.screenUV, depth, invProjection);
  const world: Node = cameraWorld.mul(t.vec4(view, 1)).xyz;
  const cam: Node = cameraWorld.mul(t.vec4(0, 0, 0, 1)).xyz;
  const dir: Node = t.normalize(world.sub(cam));
  const band: Node = t.float(1).sub(t.smoothstep(0, t.max(params.w, MIN_SIN_HEIGHT), dir.y));
  const amount: Node = t.select(depth.greaterThanEqual(SKY_DEPTH).and(params.w.greaterThan(0)), band, t.float(0));
  let ground: Node = params.xyz;
  if (fog) {
    const far: Node = u.far as unknown as Node;
    const flat: Node = dir.xz.div(t.max(t.length(dir.xz), MIN_SIN_HEIGHT));
    const base: Node = (fog.params as unknown as Node).y;
    const point: Node = t.vec3(cam.x.add(flat.x.mul(far)), base, cam.z.add(flat.y.mul(far)));
    ground = heightFogAtNode(ground, point, camera, fog);
  }
  return t.vec4(t.mix(color.rgb, ground, amount), color.a);
}
