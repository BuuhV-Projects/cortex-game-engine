/**
 * Gotas na lente no grafo TSL do navegador (SPEC-0842): a mesma conta do host (`kLensDropsWgsl` do
 * `post_lens_shader.cpp`). A imagem pronta vai a um alvo e é relida com a UV entortada dentro de cada gota.
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { LENS_DROP_FLOATS, MAX_LENS_DROPS, type ResolvedLensDrops } from './lensDrops.js';
import { scaledTarget } from './scaledTarget.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Quanto da cena cabe numa gota, em alturas de tela. */
const SPREAD = 0.16;

export interface LensDropsUniforms {
  count: { value: number };
  drops: THREE.Vector4[];
  node: Node;
  /** Cauda de cada gota (raios). */
  tails: number[];
  tailNode: Node;
}

export function createLensDropsUniforms(): LensDropsUniforms {
  const drops = Array.from({ length: MAX_LENS_DROPS }, () => new THREE.Vector4());
  const tails = Array.from({ length: MAX_LENS_DROPS }, () => 1);
  const t = TSL as Node;
  return { count: t.uniform(0, 'int'), drops, node: t.uniformArray(drops), tails, tailNode: t.uniformArray(tails, 'float') };
}

export function writeLensDropsUniforms(u: LensDropsUniforms, state: ResolvedLensDrops): void {
  u.count.value = state.count;
  for (let i = 0; i < state.count; i++) {
    u.drops[i]!.fromArray(state.data, i * LENS_DROP_FLOATS);
    u.tails[i] = state.tails[i]!;
  }
}

/** `color` (HDR, com os outros efeitos) visto através das gotas. `target` precisa de `dispose`. */
export function lensDropsNode(color: Node, u: LensDropsUniforms): { color: Node; target: { dispose(): void } } {
  const t = TSL as Node;
  const image = scaledTarget(color, (width, height) => [width, height]);
  const seen: Node = t.Fn(() => {
    const aspect: Node = t.vec2(t.screenSize.x.div(t.screenSize.y), 1);
    // uv, sombra, brilho
    const out: Node = t.vec4(t.screenUV, 1, 0).toVar();
    t.Loop(u.count, ({ i }: { i: Node }) => {
      const drop: Node = u.node.element(i);
      const q: Node = t.screenUV.sub(drop.xy).mul(aspect).div(drop.z).toVar();
      // acima do centro a gota se estica até a cauda: afina e perde volume; embaixo fica cheia
      const tail: Node = u.tailNode.element(i);
      const sliding: Node = t.clamp(tail.sub(1).div(2), 0, 1);
      const back: Node = t.clamp(q.y.negate().div(tail), 0, 1).toVar();
      const thin: Node = t.smoothstep(0, 0.6, back).mul(sliding);
      const s: Node = t.vec2(q.x.div(t.mix(1, 0.2, thin)), t.select(q.y.lessThan(0), q.y.div(tail), q.y)).toVar();
      const around: Node = t.atan(s.y, s.x).toVar();
      const twist: Node = t.sin(around.mul(2).add(drop.w)).mul(0.07).add(t.sin(around.mul(3).add(drop.w.mul(1.7))).mul(0.05));
      const r: Node = t.length(s).div(twist.mul(t.float(1).sub(sliding)).add(1)).toVar();
      t.If(r.lessThan(1), () => {
        const volume: Node = t.float(1).sub(t.smoothstep(0.1, 0.9, back).mul(sliding).mul(0.8)).toVar();
        const bend: Node = s.mul(SPREAD).mul(r.mul(r).mul(0.65).add(0.35));
        const uv: Node = t.clamp(drop.xy.sub(bend.div(aspect)), 0, 1);
        const shade: Node = t.float(1).sub(t.smoothstep(0.55, 1, r).mul(0.3));
        const shine: Node = t.float(1).sub(t.smoothstep(0.04, 0.24, t.length(q.add(t.vec2(0.32, 0.4))))).mul(0.28);
        out.assign(t.mix(out, t.vec4(uv, shade, shine), t.float(1).sub(t.smoothstep(0.86, 1, r)).mul(volume)));
      });
    });
    const sampled: Node = image.sample(out.xy);
    return t.vec4(sampled.rgb.mul(out.z).add(out.w), sampled.a);
  })();
  return { color: seen, target: image };
}
