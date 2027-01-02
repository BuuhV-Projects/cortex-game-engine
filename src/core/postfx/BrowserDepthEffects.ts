/**
 * Efeitos de profundidade no grafo TSL do `PostFX` do navegador (ADR-0789):
 * cena HDR × AO → neblina de altura → névoa do horizonte (SPEC-0815) → desfoque (SPEC-0826) → + raios, antes do bloom e do tone mapping
 * (a mesma ordem do composite do host).
 *
 * Só existe com algum efeito na opção do `PostFX`; os nós de cada efeito só
 * entram no grafo com o efeito pedido. Os uniforms são escritos por quadro
 * ({@link update}) a partir do estado vivo (`DepthEffects`).
 */

import * as THREE from 'three';
import { TSL } from 'three/webgpu';
import { ao } from 'three/examples/jsm/tsl/display/GTAONode.js';
import { aoBlurNode } from './aoBlurNode.js';
import { aoNormalNode } from './aoNormalNode.js';
import {
  createDepthOfFieldUniforms,
  depthOfFieldNode,
  writeDepthOfFieldUniforms,
  type DepthOfFieldUniforms,
} from './depthOfFieldNode.js';
import type { DepthEffects } from './effects.js';
import { createHeightFogUniforms, heightFogNode, writeHeightFogUniforms, type HeightFogUniforms } from './heightFogNode.js';
import {
  createHorizonFogUniforms,
  horizonFogNode,
  writeHorizonFogUniforms,
  type HorizonFogUniforms,
} from './horizonFogNode.js';
import { createLensDropsUniforms, lensDropsNode, writeLensDropsUniforms, type LensDropsUniforms } from './lensDropsNode.js';
import { createRainUniforms, rainNode, writeRainUniforms, type RainUniforms } from './rainNode.js';
import { projectSun, sunDirection, type SunScreen } from './sunProjection.js';
import {
  createSunShaftsUniforms,
  sunShaftsNode,
  writeSunShaftsUniforms,
  type SunShaftsNodes,
  type SunShaftsUniforms,
} from './sunShaftsNode.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** AO do navegador em meia resolução (SPEC-0791), como o host. */
export const AO_RESOLUTION_SCALE = 0.5;

/** `GTAONode` do three: só o que este módulo usa. */
interface AoPass {
  resolutionScale: number;
  radius: { value: number };
  samples: { value: number };
  getTextureNode(): Node;
  dispose(): void;
}

/** O `pass(scene, camera)` do `PostFX`: dá a textura de profundidade. */
export interface DepthScenePass {
  getTextureNode(name?: string): Node;
}

export class BrowserDepthEffects {
  private readonly _fx: DepthEffects;
  private readonly _camera: THREE.Camera;
  private readonly _depth: Node;
  private readonly _fog: HeightFogUniforms | null;
  private readonly _horizon: HorizonFogUniforms | null;
  private readonly _ao: AoPass | null = null;
  private readonly _aoIntensity: { value: number } | null = null;
  /** AO suavizado (SPEC-0828); os grafos com e sem água o dividem. */
  private readonly _aoBlur: Node = null;
  private readonly _sunDir = new THREE.Vector3();
  private readonly _sun: SunScreen = { u: 0, v: 0, fade: 0 };
  private readonly _shaftUniforms: SunShaftsUniforms | null;
  /** Nós dos raios, montados no primeiro `apply` (os grafos com e sem água dividem a máscara). */
  private _shafts: SunShaftsNodes | null = null;
  private readonly _dof: DepthOfFieldUniforms | null;
  private readonly _rain: RainUniforms | null;
  private readonly _lens: LensDropsUniforms | null;
  /** Alvos do desfoque e das gotas de cada grafo montado (com e sem água). */
  private readonly _targets: { dispose(): void }[] = [];

  constructor(scenePass: DepthScenePass, camera: THREE.Camera, fx: DepthEffects) {
    this._fx = fx;
    this._camera = camera;
    this._depth = scenePass.getTextureNode('depth');
    this._fog = fx.heightFog ? createHeightFogUniforms(fx.heightFog) : null;
    this._horizon = fx.horizonFog ? createHorizonFogUniforms(fx.horizonFog, camera) : null;
    if (fx.ao) {
      // GTAO do three só pela profundidade (sem MRT de normais), paridade aproximada com o host. A normal é nossa: a do
      // three não compila com antialias (SPEC-0828)
      this._ao = ao(this._depth, aoNormalNode(this._depth, camera, AO_RESOLUTION_SCALE), camera) as unknown as AoPass;
      this._ao.resolutionScale = AO_RESOLUTION_SCALE;
      this._aoBlur = aoBlurNode(this._ao.getTextureNode(), this._depth, camera, AO_RESOLUTION_SCALE);
      this._aoIntensity = TSL.uniform(fx.ao.intensity) as unknown as { value: number };
    }
    this._dof = fx.depthOfField ? createDepthOfFieldUniforms(fx.depthOfField) : null;
    this._rain = fx.rain ? createRainUniforms() : null;
    this._lens = fx.lensDrops ? createLensDropsUniforms() : null;
    this._shaftUniforms = fx.sunShafts ? createSunShaftsUniforms() : null;
    this.update();
  }

  /** `color` (HDR) com os efeitos pedidos, na ordem AO → neblina → desfoque → raios → chuva → gotas na lente. */
  apply(color: Node): Node {
    const t = TSL as Node;
    let node = color;
    if (this._ao) {
      const occlusion: Node = this._aoBlur.sample(t.screenUV).r;
      node = t.vec4(node.rgb.mul(t.mix(t.float(1), occlusion, this._aoIntensity)), node.a);
    }
    if (this._fog) node = heightFogNode(node, this._depth, this._camera, this._fog);
    if (this._horizon) node = horizonFogNode(node, this._depth, this._camera, this._horizon, this._fog);
    if (this._dof) {
      const dof = depthOfFieldNode(node, this._depth, this._camera, this._dof);
      this._targets.push(...dof.targets);
      node = dof.color;
    }
    if (this._shaftUniforms) {
      this._shafts ??= sunShaftsNode(color, this._depth, this._shaftUniforms);
      node = t.vec4(node.rgb.add(this._shafts.shafts), node.a);
    }
    if (this._rain) node = rainNode(node, this._depth, this._camera, this._rain);
    if (this._lens) {
      const lens = lensDropsNode(node, this._lens);
      this._targets.push(lens.target);
      node = lens.color;
    }
    return node;
  }

  /** Copia o estado vivo (`set*` do `PostFX`, direção do astro) para os uniforms. */
  update(): void {
    const source = this._fx.sunSource;
    const sun = source ? sunDirection(source, this._sunDir) : null;
    if (this._fog && this._fx.heightFog) writeHeightFogUniforms(this._fog, this._fx.heightFog, sun);
    if (this._horizon && this._fx.horizonFog) writeHorizonFogUniforms(this._horizon, this._fx.horizonFog, this._camera);
    if (this._dof && this._fx.depthOfField) writeDepthOfFieldUniforms(this._dof, this._fx.depthOfField);
    if (this._rain && this._fx.rain) writeRainUniforms(this._rain, this._fx.rain);
    if (this._lens && this._fx.lensDrops) writeLensDropsUniforms(this._lens, this._fx.lensDrops);
    const shafts = this._fx.sunShafts;
    if (this._shaftUniforms && shafts && sun) {
      writeSunShaftsUniforms(this._shaftUniforms, shafts, projectSun(sun, this._camera, this._sun));
    }
    const aoState = this._fx.ao;
    if (this._ao && this._aoIntensity && aoState) {
      this._aoIntensity.value = aoState.intensity;
      this._ao.radius.value = aoState.radius;
      this._ao.samples.value = aoState.samples;
    }
  }

  /** Libera os recursos GPU dos passes próprios (AO, desfoque, raios, gotas). */
  dispose(): void {
    this._ao?.dispose();
    this._aoBlur?.dispose();
    for (const target of this._targets) target.dispose();
    (this._shafts?.mask as { dispose?: () => void } | undefined)?.dispose?.();
  }
}
