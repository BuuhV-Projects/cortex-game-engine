/**
 * Normal de vista reconstruída da profundidade, para o `GTAONode` do three (SPEC-0828).
 * O cálculo do próprio three não compila com a profundidade multisampled do antialias;
 * este só usa `depthNode.sample(uv)`, que funciona nos dois casos. É a conta do `fsAo` do host.
 */

import type * as THREE from 'three';
import { TSL } from 'three/webgpu';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/**
 * @param depthNode Profundidade da cena, em resolução cheia.
 * @param resolutionScale Escala do passe de AO: dá o tamanho do texel da profundidade.
 */
export function aoNormalNode(depthNode: Node, camera: THREE.Camera, resolutionScale: number): Node {
  const t = TSL as Node;
  const invProjection: Node = t.uniform(camera.projectionMatrixInverse);
  const normalAt = t.Fn(([uv]: [Node]) => {
    // `screenSize` é o tamanho do alvo do AO: vezes a escala, dá 1 texel da profundidade, que é de resolução cheia
    const texel: Node = t.vec2(resolutionScale).div(t.screenSize).toVar();
    // o centro do pixel de meia resolução cai no canto de 4 texels: meio texel para trás fixa sempre o mesmo (SPEC-0802)
    const center: Node = uv.sub(texel.mul(0.5)).toVar();
    const at = (x: number, y: number): Node => {
      const p: Node = center.add(texel.mul(t.vec2(x, y))).toVar();
      return t.getViewPosition(p, depthNode.sample(p).r, invProjection).toVar();
    };
    const p: Node = at(0, 0);
    // o vizinho de menor diferença de profundidade não atravessa a borda do objeto
    const nearest = (plus: Node, minus: Node): Node =>
      t.select(t.abs(plus.z.sub(p.z)).lessThan(t.abs(p.z.sub(minus.z))), plus.sub(p), p.sub(minus));
    const n: Node = t.normalize(t.cross(nearest(at(1, 0), at(-1, 0)), nearest(at(0, 1), at(0, -1)))).toVar();
    return t.select(t.dot(n, p).greaterThan(0), n.negate(), n);
  });
  return t.sample((uv: Node) => normalAt(uv));
}
