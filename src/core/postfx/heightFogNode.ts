/**
 * Neblina de altura com dispersão no grafo TSL do navegador (SPEC-0792): a mesma
 * fórmula de `heightFogMath.ts` (e do composite do host), sobre a profundidade do
 * `pass` da cena.
 *
 * As matrizes vêm de uniforms da CÂMERA DA CENA (não dos nós `camera*` do TSL,
 * que no quad do pós seriam os da câmera ortográfica do quad).
 *
 * Usa o namespace `TSL` do `three/webgpu` só dentro das funções (mesmo motivo do
 * `UnderwaterPass`: quem mocka o `three/webgpu` em Node continua funcionando).
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { FOG_EPSILON, FOG_MAX_EXPONENT } from './heightFogMath.js';
import type { ResolvedHeightFog } from './effects.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Expoente do lóbulo Henyey-Greenstein. */
const HG_EXPONENT = 1.5;

/** Uniforms da neblina, escritos por quadro a partir do estado vivo. */
export interface HeightFogUniforms {
  color: { value: THREE.Color };
  scatterColor: { value: THREE.Color };
  /** density, baseHeight, falloff, maxOpacity */
  params: { value: THREE.Vector4 };
  /** g do lóbulo */
  scatter: { value: number };
  /** direção para o astro (zero sem fonte) */
  sunDir: { value: THREE.Vector3 };
}

/** Cria os uniforms (valores do estado atual). */
export function createHeightFogUniforms(fog: ResolvedHeightFog): HeightFogUniforms {
  const u = TSL.uniform as unknown as (v: unknown) => { value: unknown };
  const uniforms = {
    color: u(new THREE.Color()),
    scatterColor: u(new THREE.Color()),
    params: u(new THREE.Vector4()),
    scatter: u(0),
    sunDir: u(new THREE.Vector3()),
  } as unknown as HeightFogUniforms;
  writeHeightFogUniforms(uniforms, fog, null);
  return uniforms;
}

/** Copia o estado vivo para os uniforms; `sunDir` nulo = sem dispersão direcional. */
export function writeHeightFogUniforms(u: HeightFogUniforms, fog: ResolvedHeightFog, sunDir: THREE.Vector3 | null): void {
  u.color.value.copy(fog.color);
  u.scatterColor.value.copy(fog.scatterColor);
  u.params.value.set(fog.density, fog.baseHeight, fog.falloff, fog.maxOpacity);
  u.scatter.value = fog.scatter;
  if (sunDir) u.sunDir.value.copy(sunDir);
  else u.sunDir.value.set(0, 0, 0);
}

/**
 * `color` (HDR linear) com a neblina: reconstrói a posição de mundo pela
 * profundidade (`depthNode`) e aplica {@link heightFogAtNode}.
 */
export function heightFogNode(color: Node, depthNode: Node, camera: THREE.Camera, u: HeightFogUniforms): Node {
  const t = TSL as Node;
  const invProjection: Node = t.uniform(camera.projectionMatrixInverse);
  const cameraWorld: Node = t.uniform(camera.matrixWorld);
  const depth: Node = depthNode.sample(t.screenUV).r;
  const view: Node = t.getViewPosition(t.screenUV, depth, invProjection);
  const world: Node = cameraWorld.mul(t.vec4(view, 1)).xyz;
  return t.vec4(heightFogAtNode(color.rgb, world, camera, u), color.a);
}

/**
 * Cor rgb `color` com a neblina no ponto de mundo `world`: integra a densidade no
 * raio câmera → ponto e mistura a cor da neblina, puxada para `scatterColor` pelo
 * lóbulo na direção do astro. A névoa do horizonte (SPEC-0815) usa com um ponto virtual.
 */
export function heightFogAtNode(color: Node, world: Node, camera: THREE.Camera, u: HeightFogUniforms): Node {
  const t = TSL as Node;
  const n = u as unknown as Record<keyof HeightFogUniforms, Node>;
  const cameraWorld: Node = t.uniform(camera.matrixWorld);
  const cam: Node = cameraWorld.mul(t.vec4(0, 0, 0, 1)).xyz;
  const ray: Node = world.sub(cam);
  const dist: Node = t.length(ray);
  const density: Node = n.params.x;
  const base: Node = n.params.y;
  const falloff: Node = n.params.z;
  const k: Node = t.clamp(falloff.mul(world.y.sub(cam.y)), -FOG_MAX_EXPONENT, FOG_MAX_EXPONENT);
  const start: Node = density.mul(t.exp(t.clamp(falloff.negate().mul(cam.y.sub(base)), -FOG_MAX_EXPONENT, FOG_MAX_EXPONENT)));
  const shape: Node = t.select(t.abs(k).greaterThan(FOG_EPSILON), t.float(1).sub(t.exp(k.negate())).div(k), t.float(1));
  const opacity: Node = t.min(t.float(1).sub(t.exp(start.mul(dist).mul(shape).negate())), n.params.w);
  // lóbulo Henyey-Greenstein normalizado pelo pico (igual a `scatterLobe`)
  const g: Node = n.scatter;
  const cosTheta: Node = t.dot(ray.div(t.max(dist, FOG_EPSILON)), n.sunDir);
  const den: Node = t.max(t.float(1).add(g.mul(g)).sub(g.mul(2).mul(cosTheta)), FOG_EPSILON);
  const lobe: Node = t.clamp(t.pow(t.float(1).sub(g).mul(t.float(1).sub(g)).div(den), HG_EXPONENT), 0, 1);
  const hasSun: Node = t.dot(n.sunDir, n.sunDir).greaterThan(0);
  const fogColor: Node = t.mix(n.color, n.scatterColor, t.select(hasSun, lobe, t.float(0)));
  return t.mix(color, fogColor, opacity);
}
