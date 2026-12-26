/**
 * Suavização do AO do navegador (SPEC-0828): 5×5 em meia resolução, com peso pela
 * profundidade — a conta do `fsBlur` do host. O ruído do `GTAONode` se repete a cada 5
 * pixels, então esta janela o apaga por inteiro sem borrar a borda dos objetos.
 */

import type * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { scaledTarget } from './scaledTarget.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Lado da janela (px do passe de AO). */
const BLUR_SIDE = 5;
/** Nitidez do peso pela profundidade = kAoBlurSharpness do host. */
export const AO_BLUR_SHARPNESS = 40;
const SKY_DEPTH = 1;
const EPS = 1e-4;

/** AO suavizado (em `r`), no tamanho do passe de AO. Quem monta o grafo chama o `dispose`. */
export function aoBlurNode(aoTexture: Node, depthNode: Node, camera: THREE.Camera, resolutionScale: number): Node {
  const t = TSL as Node;
  const invProjection: Node = t.uniform(camera.projectionMatrixInverse);
  const blurred = t.Fn(() => {
    // `screenSize` é o tamanho do ALVO do passe (aqui, o do AO), não o da tela: isto já é 1 pixel de AO
    const texel: Node = t.vec2(1).div(t.screenSize).toVar();
    // um quarto de pixel para trás: o centro cai no canto de 4 texels da profundidade (SPEC-0802)
    const depthAt = (uv: Node): Node => depthNode.sample(uv.sub(texel.mul(0.25))).r;
    const zAt = (uv: Node, depth: Node): Node => t.getViewPosition(uv, depth, invProjection).z;
    const depth: Node = depthAt(t.screenUV).toVar();
    const result: Node = t.float(1).toVar();
    t.If(depth.lessThan(SKY_DEPTH), () => {
      const z: Node = zAt(t.screenUV, depth).toVar();
      const sum: Node = t.vec2(0).toVar();
      t.Loop(BLUR_SIDE, BLUR_SIDE, ({ i, j }: { i: Node; j: Node }) => {
        const offset: Node = t.vec2(t.float(i), t.float(j)).sub((BLUR_SIDE - 1) / 2);
        const uv: Node = t.screenUV.add(offset.mul(texel)).toVar();
        const w: Node = t.exp(t.abs(z.sub(zAt(uv, depthAt(uv)))).mul(-AO_BLUR_SHARPNESS).div(t.max(t.abs(z), EPS))).toVar();
        sum.addAssign(t.vec2(aoTexture.sample(uv).r.mul(w), w));
      });
      result.assign(sum.x.div(t.max(sum.y, EPS)));
    });
    return t.vec4(t.vec3(result), 1);
  })();
  return scaledTarget(blurred, (width, height) => [
    Math.max(1, Math.round(width * resolutionScale)),
    Math.max(1, Math.round(height * resolutionScale)),
  ]);
}
