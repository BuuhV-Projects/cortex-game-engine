/**
 * Efeitos de profundidade no grafo TSL do `PostFX` do navegador (ADR-0789):
 * cena HDR × AO → neblina de altura → + raios, antes do bloom e do tone mapping
 * (a mesma ordem do composite do host).
 *
 * Só existe com algum efeito na opção do `PostFX`; os nós de cada efeito só
 * entram no grafo com o efeito pedido. Os uniforms são escritos por quadro
 * ({@link update}) a partir do estado vivo (`DepthEffects`).
 */

import * as THREE from 'three';
import type { DepthEffects } from './effects.js';
import { createHeightFogUniforms, heightFogNode, writeHeightFogUniforms, type HeightFogUniforms } from './heightFogNode.js';
import { sunDirection } from './sunProjection.js';

/** Nó TSL genérico (a cadeia muda de tipo a cada operação). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

/** O `pass(scene, camera)` do `PostFX`: dá a textura de profundidade. */
export interface DepthScenePass {
  getTextureNode(name?: string): Node;
}

export class BrowserDepthEffects {
  private readonly _fx: DepthEffects;
  private readonly _camera: THREE.Camera;
  private readonly _depth: Node;
  private readonly _fog: HeightFogUniforms | null;
  private readonly _sunDir = new THREE.Vector3();

  constructor(scenePass: DepthScenePass, camera: THREE.Camera, fx: DepthEffects) {
    this._fx = fx;
    this._camera = camera;
    this._depth = scenePass.getTextureNode('depth');
    this._fog = fx.heightFog ? createHeightFogUniforms(fx.heightFog) : null;
  }

  /** `color` (HDR) com os efeitos pedidos, na ordem AO → neblina → raios. */
  apply(color: Node): Node {
    let node = color;
    if (this._fog) node = heightFogNode(node, this._depth, this._camera, this._fog);
    return node;
  }

  /** Copia o estado vivo (`set*` do `PostFX`, direção do astro) para os uniforms. */
  update(): void {
    const source = this._fx.sunSource;
    const sun = source ? sunDirection(source, this._sunDir) : null;
    if (this._fog && this._fx.heightFog) writeHeightFogUniforms(this._fog, this._fx.heightFog, sun);
  }

  /** Libera os recursos GPU dos passes próprios (AO, raios). */
  dispose(): void {}
}
