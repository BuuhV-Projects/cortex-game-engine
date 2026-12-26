/**
 * Alvo intermediário em tamanho próprio no grafo TSL (SPEC-0826/0828): o `rtt` do three
 * só acompanha a tela em tamanho cheio.
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Tamanho do alvo a partir do tamanho da tela em pixels. */
export type TargetSize = (width: number, height: number) => readonly [width: number, height: number];

const _size = new THREE.Vector2();

/** Alvo RGBA16F com o resultado de `node`, redimensionado por `sizeOf` a cada mudança da tela. */
export function scaledTarget(node: Node, sizeOf: TargetSize): Node {
  const target: Node = (TSL as Node).rtt(node, 1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const render = target.updateBefore;
  target.updateBefore = function (frame: { renderer: { getDrawingBufferSize(v: THREE.Vector2): THREE.Vector2 } }) {
    const screen = frame.renderer.getDrawingBufferSize(_size);
    const [width, height] = sizeOf(screen.x, screen.y);
    if (width !== this.width || height !== this.height) this.setSize(width, height);
    return render.call(this, frame);
  };
  return target;
}
