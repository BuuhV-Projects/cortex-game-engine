/**
 * Cópia de cor e profundidade da cena para a água de tela (ADR-0811, SPEC-0812 §Cópia da cena): tirada no máximo uma
 * vez por render, logo antes da primeira água que a pede, quando os opacos já estão desenhados. Quem copia é o
 * `copyFramebufferToTexture` do three (fecha o passe, copia e reabre com `load`), nas duas rotas:
 * - navegador: o nó {@link sceneCopyTexture} chama {@link SceneCopy.capture} no `updateBefore`, quando o three vai
 *   desenhar a água;
 * - export: o RenderServer despeja o lote e chama a captura antes da entrada nativa marcada com `sceneCopy`.
 *
 * Só há cópia com um alvo de render cuja profundidade é Depth32Float (o `depth24plus` não pode ser copiado no WebGPU).
 * Sem ele, nada é copiado e `depthValid` = 0: o shader desenha como sem a opção.
 */
import { DepthTexture, FloatType, FramebufferTexture, type Texture } from 'three';
import { NodeUpdateType, TextureNode } from 'three/webgpu';
import { uniform } from 'three/tsl';

/** O que a cópia usa do renderer do three. */
export interface SceneCopyRenderer {
  info: { frame: number };
  getRenderTarget(): { width: number; height: number; depthTexture: { type: number } | null } | null;
  copyFramebufferToTexture(texture: Texture): void;
  /** O formato de uma `FramebufferTexture` vem do `renderTarget` passado; sem ele, é o do canvas (`bgra8unorm`). */
  _textures: { updateTexture(texture: Texture, options?: { renderTarget?: unknown }): void };
}

export class SceneCopy {
  /** Cor dos opacos (o tipo segue o do alvo: HalfFloat na cena HDR). */
  readonly color = new FramebufferTexture(1, 1);
  /** Profundidade dos opacos, Depth32Float (herda o MSAA do alvo, como a do three). */
  readonly depth = new DepthTexture(1, 1, FloatType);
  private _valid: { value: number } | null = null;
  private _requested = false;
  private _frame = -1;

  /**
   * 1 = a última captura copiou cor e profundidade (vai ao shader em `screen.z`). Criado no primeiro uso: o PostFX
   * importa este módulo, e os testes dele simulam `three/tsl` sem `uniform`.
   */
  get depthValid(): { value: number } {
    return (this._valid ??= uniform(0));
  }

  /** Alguma água pediu a cópia? Vira `true` no primeiro material de tela e não volta (o PostFX lê). */
  get requested(): boolean {
    return this._requested;
  }

  /** Chamado ao nascer um material de tela. */
  request(): void {
    this._requested = true;
  }

  /**
   * Dimensiona e aloca as texturas no tamanho do alvo corrente, FORA do passe: o export chama no `beginFrame`, antes de
   * o material gravar o bind group (a captura, no meio do passe, não pode recriar a textura da GPU).
   */
  prepare(renderer: SceneCopyRenderer): void {
    const target = renderer.getRenderTarget();
    if (!target || !this._copyable(target)) return;
    this._fit(target.width, target.height);
    // com o alvo, como o `copyFramebufferToTexture`: pelo `initTexture` a cor nascia no formato do canvas (SPEC-0812)
    renderer._textures.updateTexture(this.color, { renderTarget: target });
    renderer._textures.updateTexture(this.depth, { renderTarget: target });
  }

  /** Copia cor e profundidade do alvo corrente, no máximo uma vez por render. */
  capture(renderer: SceneCopyRenderer): void {
    if (renderer.info.frame === this._frame) return;
    this._frame = renderer.info.frame;
    const target = renderer.getRenderTarget();
    if (!target || !this._copyable(target)) {
      this.depthValid.value = 0;
      return;
    }
    this._fit(target.width, target.height);
    renderer.copyFramebufferToTexture(this.color);
    renderer.copyFramebufferToTexture(this.depth);
    this.depthValid.value = 1;
  }

  private _copyable(target: { depthTexture: { type: number } | null }): boolean {
    return target.depthTexture?.type === FloatType;
  }

  private _fit(width: number, height: number): void {
    for (const t of [this.color, this.depth]) {
      const image = t.image as { width: number; height: number };
      if (image.width === width && image.height === height) continue;
      image.width = width;
      image.height = height;
      t.needsUpdate = true;
    }
  }
}

/** A cópia da cena (uma por processo: o jogo tem um renderer). */
export const sceneCopy = new SceneCopy();

/** Nó TSL de uma textura da cópia que dispara a captura quando o three vai desenhar quem a lê (navegador). */
type SceneCopyNodeClass = new (texture: Texture) => TextureNode;
let nodeClass: SceneCopyNodeClass | null = null;

/**
 * Nó TSL de uma textura da cópia (`sceneCopy.color` ou `sceneCopy.depth`), para passar ao `wgslFn` da água. A classe
 * nasce na primeira chamada: quem só importa o módulo (PostFX, renderer) não toca no `TextureNode`.
 */
export function sceneCopyTexture(texture: Texture): TextureNode {
  nodeClass ??= class SceneCopyTextureNode extends TextureNode {
    constructor(value: Texture) {
      super(value);
      this.updateBeforeType = NodeUpdateType.RENDER;
    }

    override updateBefore(frame: { renderer: unknown }): boolean {
      sceneCopy.capture(frame.renderer as SceneCopyRenderer);
      return true;
    }
  };
  return new nodeClass(texture);
}
