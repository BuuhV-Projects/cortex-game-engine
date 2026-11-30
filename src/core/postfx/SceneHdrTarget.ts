/**
 * RenderTarget HDR da CENA para o pós do host nativo (ADR-0147/0149, SPEC-0790).
 *
 * O jogo é desenhado aqui em **linear HDR** (`HalfFloatType`, sem tone mapping) e
 * a textura vai para o host, que faz bloom + ACES no composite dele. A RT tem
 * depth buffer (cena 3D); a **textura de profundidade amostrável** (Depth32Float)
 * só existe quando algum efeito que precisa dela está ligado (AO, neblina de
 * altura, raios de sol): sem eles a RT é exatamente a de antes.
 *
 * Saiu do `Renderer.ts` (SPEC-0790) para caber no limite de linhas.
 */

import * as THREE from 'three';
import type { WebGPURenderer } from 'three/webgpu';

/** Texturas do backend de um quadro desenhado na RT HDR. */
export interface SceneHdrFrame {
  /** `GPUTexture` da cor HDR. */
  color: unknown;
  /** `GPUTexture` da profundidade, ou `null` quando a RT foi pedida sem ela. */
  depth: unknown;
}

/** Acesso ao backend do three (não tipado na API pública). */
interface BackendLike {
  get(t: unknown): { texture?: unknown } | undefined;
}

export class SceneHdrTarget {
  private _target: THREE.RenderTarget | null = null;
  /** Reaproveitado a cada quadro para ler o tamanho do backing store. */
  private readonly _size = new THREE.Vector2();

  /**
   * Desenha `scene` na RT HDR (criada ou recriada no tamanho do backing store) e
   * devolve as texturas do backend. `withDepth` pede a profundidade amostrável.
   * Devolve `null` se o backend não entregou a cor.
   */
  render(renderer: WebGPURenderer, scene: THREE.Scene, camera: THREE.Camera, withDepth: boolean): SceneHdrFrame | null {
    // Tamanho do BACKING STORE (nativo × renderScale/dpr): a RT tem de casar com o
    // supersample, senão o host amostra numa resolução torta. `getDrawingBufferSize`
    // já multiplica pelo pixelRatio que o host setou (= renderScale).
    const size = renderer.getDrawingBufferSize(this._size);
    const width = Math.max(1, Math.round(size.x));
    const height = Math.max(1, Math.round(size.y));
    const target = this._ensure(width, height, withDepth);
    // Tone mapping OFF: o host aplica ACES no composite, depois do bloom. Salva e
    // restaura pra não vazar pro resto do frame (UI, telas alternativas).
    const prevToneMapping = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(target);
    const backend = (renderer as unknown as { backend?: BackendLike }).backend;
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.toneMapping = prevToneMapping;
    const color = backend?.get(target.texture)?.texture ?? null;
    if (!color) return null;
    const depth = withDepth && target.depthTexture ? (backend?.get(target.depthTexture)?.texture ?? null) : null;
    return { color, depth };
  }

  /** A RT atual (para teste e diagnóstico), ou `null` antes do primeiro quadro. */
  get target(): THREE.RenderTarget | null {
    return this._target;
  }

  /** Libera a RT (e a profundidade, se houver). */
  dispose(): void {
    this._target?.depthTexture?.dispose();
    this._target?.dispose();
    this._target = null;
  }

  private _ensure(width: number, height: number, withDepth: boolean): THREE.RenderTarget {
    const t = this._target;
    if (t && t.width === width && t.height === height && (t.depthTexture !== null) === withDepth) return t;
    this.dispose();
    const options: THREE.RenderTargetOptions = {
      type: THREE.HalfFloatType, // HDR: guarda valores acima de 1.0 pro bloom morder
      format: THREE.RGBAFormat,
      depthBuffer: true, // cena 3D precisa de depth test (a UI não precisava)
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    };
    // Depth32Float amostrável só com efeito de profundidade (SPEC-0790): sem ele, a RT de antes.
    if (withDepth) options.depthTexture = new THREE.DepthTexture(width, height, THREE.FloatType);
    this._target = new THREE.RenderTarget(width, height, options);
    return this._target;
  }
}
