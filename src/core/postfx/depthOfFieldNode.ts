/**
 * Desfoque de profundidade no grafo TSL do navegador (SPEC-0826, ADR-0825): as mesmas
 * contas do host (`kDofWgsl` do `post_dof_shader.cpp`), em passes de meia resolução (até 540 linhas):
 * preparo (cor + raio com sinal no alfa), blocos (maior raio da frente), fundo e frente. A mistura final é em
 * resolução cheia, com o raio do próprio pixel.
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { DOF_MIN_DISTANCE } from './dofMath.js';
import type { ResolvedDepthOfField } from './effects.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** Amostras do disco do próprio pixel = DOF_SAMPLES do host. */
export const DOF_SAMPLES = 48;
/** Amostras da busca pela frente = DOF_NEAR_SAMPLES do host. */
export const DOF_NEAR_SAMPLES = 32;
/**
 * Lado do bloco (px dos passes) que guarda o maior raio da frente = DOF_TILE do host. A busca olha os 3×3
 * vizinhos, então este é também o maior raio que ela alcança.
 */
export const DOF_TILE = 32;
/** Lado do passo intermediário dos blocos = DOF_TILE_FINE do host. */
export const DOF_TILE_FINE = 8;
/** Teto de linhas dos passes = kDofMaxHeight do host: desfoque não precisa de detalhe, e o custo não cresce com a tela. */
export const DOF_MAX_HEIGHT = 540;
/** Raio (px dos passes) em que o desfoque começa e em que substitui a cena = DOF_FADE_* do host. */
export const DOF_FADE_START = 0.5;
export const DOF_FADE_END = 1.5;
/** Cosseno e seno do ângulo áureo: cada amostra da espiral gira isto. */
export const GOLDEN_COS = -0.7373688;
export const GOLDEN_SIN = 0.6754903;
/** Alfa do fundo acima do qual ele vale inteiro na mistura (1/4). */
const FAR_ALPHA_GAIN = 4;
const EPS = 1e-4;

/** Uniforms do efeito, escritos por quadro. */
export interface DepthOfFieldUniforms {
  /** foco (m), faixa nítida (m), raio no infinito, teto do raio */
  params: { value: THREE.Vector4 };
}

export function createDepthOfFieldUniforms(dof: ResolvedDepthOfField): DepthOfFieldUniforms {
  const uniforms = { params: TSL.uniform(new THREE.Vector4()) } as unknown as DepthOfFieldUniforms;
  writeDepthOfFieldUniforms(uniforms, dof);
  return uniforms;
}

export function writeDepthOfFieldUniforms(u: DepthOfFieldUniforms, dof: ResolvedDepthOfField): void {
  u.params.value.set(dof.focusDistance, dof.focusRange, dof.blur, dof.maxBlur);
}

/** A cor desfocada e os alvos intermediários (para o `dispose`). */
export interface DepthOfFieldNodes {
  color: Node;
  targets: { dispose(): void }[];
}

const _size = new THREE.Vector2();

/** Alvo com o resultado de `node`, no tamanho dos passes (meia tela, até {@link DOF_MAX_HEIGHT}) dividido por `divisor`: o `rtt` do three só acompanha a tela em tamanho cheio. */
function scaledTarget(node: Node, divisor: number): Node {
  const target: Node = (TSL as Node).rtt(node, 1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const render = target.updateBefore;
  target.updateBefore = function (frame: { renderer: { getDrawingBufferSize(v: THREE.Vector2): THREE.Vector2 } }) {
    const size = frame.renderer.getDrawingBufferSize(_size);
    const rows = Math.min(Math.floor(size.y / 2), DOF_MAX_HEIGHT);
    const height = Math.max(1, Math.ceil(rows / divisor));
    const width = Math.max(1, Math.ceil(Math.floor((size.x * rows) / size.y) / divisor));
    if (width !== this.width || height !== this.height) this.setSize(width, height);
    return render.call(this, frame);
  };
  return target;
}

/** Quanto o raio (px dos passes) já é desfoque: 0 nítido, 1 desfocado. */
function blurAmount(radiusPx: Node): Node {
  return (TSL as Node).smoothstep(DOF_FADE_START, DOF_FADE_END, radiusPx);
}

/** Percorre a espiral: `visit(amostra, distância ao centro em px)`. `radius` em px dos passes. */
function spiral(source: Node, count: number, radius: Node, texel: Node, visit: (tap: Node, r: Node) => void): void {
  const t = TSL as Node;
  const dir: Node = t.vec2(1, 0).toVar();
  t.Loop(count, ({ i }: { i: Node }) => {
    const r: Node = t.sqrt(t.float(i).add(0.5).div(count)).mul(radius).toVar();
    visit(source.sample(t.screenUV.add(dir.mul(r).mul(texel))).toVar(), r);
    dir.assign(t.vec2(dir.x.mul(GOLDEN_COS).sub(dir.y.mul(GOLDEN_SIN)), dir.x.mul(GOLDEN_SIN).add(dir.y.mul(GOLDEN_COS))));
  });
}

/** `color` (HDR, já com AO e neblina) com o desfoque pela profundidade. */
export function depthOfFieldNode(color: Node, depthNode: Node, camera: THREE.Camera, u: DepthOfFieldUniforms): DepthOfFieldNodes {
  const t = TSL as Node;
  const params = u.params as Node;
  const invProjection: Node = t.uniform(camera.projectionMatrixInverse);

  const radiusAt = (uv: Node): Node => {
    const view: Node = t.getViewPosition(uv, depthNode.sample(uv).r, invProjection);
    const d: Node = t.max(view.z.negate(), DOF_MIN_DISTANCE);
    const off: Node = d.sub(params.x);
    const radius: Node = t.min(params.z.mul(t.max(t.abs(off).sub(params.y.mul(0.5)), 0)).div(d), params.w);
    return t.select(off.lessThan(0), radius.negate(), radius);
  };

  // O raio de um pixel de meia resolução é o menor, COM sinal, dos 4 texels dele: a frente (negativa) vence, e entre
  // nítido e fundo vence o nítido. Na silhueta a cor é uma mistura, e com o raio do fundo ela vazaria como um halo.
  const prepared = scaledTarget(
    t.Fn(() => {
      const quarter: Node = t.vec2(0.25).div(t.screenSize);
      const at = (x: number, y: number): Node => radiusAt(t.screenUV.add(quarter.mul(t.vec2(x, y)))).toVar();
      return t.vec4(color.rgb, t.min(t.min(at(-1, -1), at(1, -1)), t.min(at(-1, 1), at(1, 1))));
    })(),
    1,
  );
  const texel: Node = t.vec2(1).div(t.screenSize);
  const toPx = (radius: Node): Node => radius.mul(t.screenSize.y);

  // maior raio da frente em cada bloco, em fração da altura (0 = nada na frente), em dois passos: num só eram 1024
  // leituras em fila por bloco
  const tileMax = (source: Node, side: number, radiusOf: (sample: Node) => Node, divisor: number): Node =>
    scaledTarget(
      t.Fn(() => {
        const origin: Node = t.ivec2(t.screenCoordinate.xy).mul(side).toVar();
        const last: Node = t.ivec2(t.textureSize(source, 0)).sub(1).toVar();
        const most: Node = t.float(0).toVar();
        t.Loop(side, side, ({ i, j }: { i: Node; j: Node }) => {
          most.assign(t.max(most, radiusOf(source.load(t.min(origin.add(t.ivec2(i, j)), last)))));
        });
        return t.vec4(t.vec3(most), 1);
      })(),
      divisor,
    );
  const tilesFine = tileMax(prepared, DOF_TILE_FINE, (sample) => sample.a.negate(), DOF_TILE_FINE);
  const tiles = tileMax(tilesFine, DOF_TILE / DOF_TILE_FINE, (sample) => sample.r, DOF_TILE);

  const far = scaledTarget(
    t.Fn(() => {
      const center: Node = prepared.sample(t.screenUV).toVar();
      const own: Node = toPx(center.a).toVar();
      const isNear: Node = own.lessThan(0);
      const radius: Node = t.abs(own).toVar();
      const result: Node = t.vec4(0).toVar();
      // em foco a mistura não lê este alvo: nem percorre o disco
      t.If(radius.greaterThan(DOF_FADE_START), () => {
        // rgb somado e peso; na frente começa vazio: só o que há ATRÁS preenche a borda dela
        const sum: Node = t.select(isNear, t.vec4(0), t.vec4(center.rgb, 1)).toVar();
        spiral(prepared, DOF_SAMPLES, radius, texel, (tap, r) => {
          const px: Node = toPx(tap.a);
          const reaches: Node = t.clamp(px.sub(r).add(1), 0, 1);
          const behind: Node = t.select(px.greaterThan(-DOF_FADE_START), t.float(1), t.float(0));
          const w: Node = t.select(isNear, behind, reaches);
          sum.addAssign(t.vec4(tap.rgb.mul(w), w));
        });
        const alpha: Node = blurAmount(radius).mul(t.min(sum.a, 1));
        result.assign(t.vec4(sum.rgb.div(t.max(sum.a, EPS)).mul(alpha), alpha));
      });
      return result;
    })(),
    1,
  );

  const near = scaledTarget(
    t.Fn(() => {
      const center: Node = prepared.sample(t.screenUV).toVar();
      const own: Node = t.max(toPx(center.a).negate(), 0).toVar();
      // o maior raio da frente nos blocos vizinhos: é até onde vale procurar (0 = não há o que procurar)
      const tile: Node = t.ivec2(t.screenCoordinate.xy).div(DOF_TILE).toVar();
      const lastTile: Node = t.ivec2(t.textureSize(tiles, 0)).sub(1).toVar();
      const nearest: Node = t.float(0).toVar();
      t.Loop(3, 3, ({ i, j }: { i: Node; j: Node }) => {
        nearest.assign(t.max(nearest, tiles.load(t.clamp(tile.add(t.ivec2(i, j)).sub(1), t.ivec2(0), lastTile)).r));
      });
      const reach: Node = t.min(toPx(nearest), DOF_TILE).toVar();
      // o que está mais à frente que o pixel e o alcança: cobertura por área do disco de cada amostra
      const front: Node = t.vec4(0).toVar();
      t.If(reach.greaterThan(own.add(DOF_FADE_START)), () => {
        spiral(prepared, DOF_NEAR_SAMPLES, reach, texel, (tap, r) => {
          const px: Node = toPx(tap.a).negate().toVar();
          const grow: Node = reach.div(t.max(px, 1));
          const closer: Node = t.clamp(px.sub(own).sub(DOF_FADE_START), 0, 1);
          const w: Node = t.clamp(px.sub(r).add(1), 0, 1).mul(closer).mul(grow).mul(grow).toVar();
          front.addAssign(t.vec4(tap.rgb.mul(w), w));
        });
      });
      const frontCover: Node = t.min(front.a.div(DOF_NEAR_SAMPLES), 1).toVar();
      const result: Node = t.vec4(front.rgb.div(t.max(front.a, EPS)).mul(frontCover), frontCover).toVar();
      // o próprio pixel, se é da frente: na silhueta só parte do disco dele é objeto
      t.If(own.greaterThan(DOF_FADE_START), () => {
        const sum: Node = t.vec4(center.rgb, 1).toVar();
        spiral(prepared, DOF_NEAR_SAMPLES, own, texel, (tap) => {
          const w: Node = t.select(toPx(tap.a).lessThan(-DOF_FADE_START), t.float(1), t.float(0));
          sum.addAssign(t.vec4(tap.rgb.mul(w), w));
        });
        const cover: Node = sum.a.div(DOF_NEAR_SAMPLES + 1).mul(blurAmount(own)).toVar();
        result.addAssign(t.vec4(sum.rgb.div(sum.a).mul(cover), cover).mul(t.float(1).sub(frontCover)));
      });
      return result;
    })(),
    1,
  );

  const composite: Node = t.Fn(() => {
    // Raio do pixel em resolução cheia, na unidade dos passes (px dos passes). O vizinho de um pixel da frente
    // conta como frente: a suavização de bordas já misturou a cor dele, e ela viraria uma linha dura na silhueta.
    const step: Node = t.vec2(1).div(t.screenSize);
    const at = (x: number, y: number): Node => radiusAt(t.screenUV.add(step.mul(t.vec2(x, y))));
    const self: Node = radiusAt(t.screenUV).toVar();
    const front4: Node = t.min(t.min(at(1, 0), at(-1, 0)), t.min(at(0, 1), at(0, -1))).toVar();
    const own: Node = t.max(t.abs(self), front4.negate()).mul(t.textureSize(far, 0).y);
    const back: Node = far.sample(t.screenUV).toVar();
    const front: Node = near.sample(t.screenUV).toVar();
    const amount: Node = blurAmount(own).mul(t.clamp(back.a.mul(FAR_ALPHA_GAIN), 0, 1));
    const base: Node = t.mix(color.rgb, back.rgb.div(t.max(back.a, EPS)), amount);
    return t.vec4(base.mul(t.float(1).sub(front.a)).add(front.rgb), color.a);
  })();
  return { color: composite, targets: [prepared, tilesFine, tiles, far, near] };
}
