/**
 * Backend DOM da UI de runtime (ADR-0102) — Studio/browser/preview: cada
 * widget vira uma div absoluta. Usa a MESMA matemática de layout do backend
 * renderer ({@link resolveRect}), então o que você vê no Studio é o que sai
 * no console.
 */
import type { UiBackend } from './UiBackend.js';
import type { UiViewport } from './layout.js';
import { resolveRect } from './layout.js';
import { installUiFont, uiFontShorthand } from './uiFont.js';
import { UiButton, UiCanvas, UiLabel, UiPanel, type UiAffine, type UiWidget } from './widgets.js';

export class DomUiBackend implements UiBackend {
  private readonly _root: HTMLElement;
  private readonly _nodes = new Map<number, HTMLElement>();
  private _lastViewport: UiViewport = { width: 0, height: 0 };
  private _lastScale = 1;

  constructor(container?: HTMLElement) {
    installUiFont();
    this._root = document.createElement('div');
    this._root.style.cssText =
      'position:fixed;inset:0;pointer-events:none;z-index:40;transform-origin:0 0;font:' +
      uiFontShorthand(16);
    (container ?? document.body).appendChild(this._root);
  }

  sync(widgets: ReadonlyArray<UiWidget>, viewport: UiViewport, scale = 1): void {
    // A UI é posicionada no espaço de DESIGN (`viewport`) e a raiz inteira é
    // esticada pro real por uma `transform: scale` — posições, tamanhos, fontes,
    // bordas e sombras crescem juntos (vetorial, nítido em 4K). SPEC-0129.
    if (scale !== this._lastScale) {
      this._lastScale = scale;
      this._root.style.transform = scale === 1 ? '' : `scale(${scale})`;
    }
    const viewportChanged =
      viewport.width !== this._lastViewport.width ||
      viewport.height !== this._lastViewport.height;
    this._lastViewport = viewport;

    const alive = new Set<number>();
    for (const widget of widgets) {
      alive.add(widget.id);
      let node = this._nodes.get(widget.id);
      // Canvas que ganhou ou perdeu o `contentTransform` troca de nó (SPEC-0820).
      if (node && widget instanceof UiCanvas && (node !== widget.canvas) !== (widget.contentTransform !== null)) {
        if (widget.canvas.parentNode === node) widget.canvas.remove();
        widget.canvas.style.transform = '';
        node.remove();
        node = undefined;
      }
      if (!node) {
        // `<canvas>` (ADR-0315): o nó É o canvas do jogo — o browser pinta. Com `contentTransform`, uma div
        // cortada com o canvas dentro, girado pelo CSS (SPEC-0820).
        node = widget instanceof UiCanvas ? canvasNode(widget) : document.createElement('div');
        node.style.position = 'absolute';
        node.style.whiteSpace = 'nowrap';
        this._root.appendChild(node);
        this._nodes.set(widget.id, node);
        widget.dirty = true;
      }
      // Canvas sem tamanho exibido acompanha o bitmap (o jogo pode redimensionar).
      const bitmapResized =
        widget instanceof UiCanvas &&
        ((!widget.width && widget.measuredWidth !== widget.canvas.width) ||
          (!widget.height && widget.measuredHeight !== widget.canvas.height));
      if (widget.dirty || viewportChanged || bitmapResized) this._apply(widget, node, viewport);
    }
    for (const [id, node] of this._nodes) {
      if (!alive.has(id)) {
        node.remove();
        this._nodes.delete(id);
      }
    }
  }

  render(): void {
    // DOM: o browser pinta sozinho.
  }

  dispose(): void {
    this._root.remove();
    this._nodes.clear();
  }

  private _apply(widget: UiWidget, node: HTMLElement, viewport: UiViewport): void {
    node.style.opacity = String(widget.opacity);

    if (widget instanceof UiButton) {
      node.style.display = widget.visible ? 'flex' : 'none';
      node.textContent = widget.text;
      node.style.font = uiFontShorthand(widget.fontSize, widget.fontFamily);
      node.style.color = widget.color;
      // Alinhamento IGUAL ao backend renderer do export (WYSIWYG): centro por
      // default; `left` encosta no paddingX (botões com ícone à esquerda).
      node.style.alignItems = 'center';
      node.style.justifyContent =
        widget.textAlign === 'left'
          ? 'flex-start'
          : widget.textAlign === 'right'
            ? 'flex-end'
            : 'center';
      node.style.textAlign = widget.textAlign;
      node.style.whiteSpace = 'nowrap';
      // Cor ou `linear-gradient(...)` — o CSS entende os dois direto.
      node.style.background = widget.focused ? widget.focusBackground : widget.background;
      node.style.padding = `${widget.paddingY}px ${widget.paddingX}px`;
      node.style.borderRadius = `${widget.cornerRadius}px`;
      // Borda de foco vence a constante; sem nenhuma, reserva a folga da borda
      // de foco (senão o botão "pula" ao focar).
      node.style.border =
        widget.focused && widget.focusBorderWidth > 0
          ? `${widget.focusBorderWidth}px solid ${widget.focusBorderColor}`
          : widget.borderWidth > 0
            ? `${widget.borderWidth}px solid ${widget.borderColor}`
            : `${widget.focusBorderWidth > 0 ? widget.focusBorderWidth : 0}px solid transparent`;
      node.style.boxShadow = widget.boxShadow;
      node.style.boxSizing = 'border-box';
      // `pointer-events:auto` só pro cursor de mãozinha; o CLIQUE é tratado no
      // UiLayer (hit-test único, vale pros dois backends — SPEC-0133). Ligar um
      // `onclick` aqui também dispararia onPress em DOBRO.
      node.style.pointerEvents = 'auto';
      node.style.cursor = 'pointer';
    } else if (widget instanceof UiLabel) {
      node.style.display = widget.visible ? 'block' : 'none';
      node.textContent = widget.text;
      node.style.font = uiFontShorthand(widget.fontSize, widget.fontFamily);
      node.style.color = widget.color;
      node.style.background = 'transparent';
      node.style.whiteSpace = 'nowrap';
    } else if (widget instanceof UiPanel) {
      if (widget instanceof UiCanvas) node.style.pointerEvents = widget.pointerEvents;
      node.style.display = widget.visible ? 'block' : 'none';
      // `background` já é CSS (cor ou linear-gradient); `backgroundTo` legado
      // vira gradiente vertical aqui.
      const fill =
        !widget.background.startsWith('linear-gradient(') && widget.backgroundTo
          ? `linear-gradient(180deg, ${widget.background}, ${widget.backgroundTo})`
          : widget.background;
      // Imagem "cover" por cima da cor/gradiente (fallback enquanto carrega).
      node.style.background = widget.backgroundImage
        ? `url("${widget.backgroundImage}") center / cover no-repeat, ${fill}`
        : fill;
      node.style.borderRadius = `${widget.cornerRadius}px`;
      node.style.border =
        widget.borderWidth > 0 ? `${widget.borderWidth}px solid ${widget.borderColor}` : 'none';
      node.style.boxShadow = widget.boxShadow;
      node.style.boxSizing = 'border-box';
      // Imagem clipada pelo raio (mesmo comportamento do backend renderer).
      node.style.overflow = 'hidden';
    }

    // Mede (DOM sabe o tamanho do texto) e posiciona com a MESMA matemática
    // do backend renderer.
    // Canvas sem tamanho exibido = o do bitmap (HTML5); o resto mede o nó.
    const width = widget.width || (widget instanceof UiCanvas ? widget.canvas.width : node.offsetWidth);
    const height = widget.height || (widget instanceof UiCanvas ? widget.canvas.height : node.offsetHeight);
    widget.measuredWidth = width;
    widget.measuredHeight = height;
    if (widget instanceof UiCanvas && widget.contentTransform !== null) placeCanvas(widget, widget.contentTransform);
    if (widget.width || widget instanceof UiCanvas) node.style.width = `${width}px`;
    if (widget.height || widget instanceof UiCanvas) node.style.height = `${height}px`;
    const rect = resolveRect(widget.anchor, widget.x, widget.y, width, height, viewport);
    node.style.left = `${rect.x}px`;
    node.style.top = `${rect.y}px`;
    widget.dirty = false;
  }
}

/** O nó do canvas: o próprio elemento, ou a div que o corta quando há `contentTransform` (SPEC-0820). */
function canvasNode(widget: UiCanvas): HTMLElement {
  if (widget.contentTransform === null) return widget.canvas;
  const clip = document.createElement('div');
  widget.canvas.style.position = 'absolute';
  widget.canvas.style.left = '0';
  widget.canvas.style.top = '0';
  widget.canvas.style.transformOrigin = '0 0';
  clip.appendChild(widget.canvas);
  return clip;
}

/** O canvas no tamanho do bitmap, levado ao conteúdo da div pela afim (CSS `matrix`, origem em cima à esquerda). */
function placeCanvas(widget: UiCanvas, t: UiAffine): void {
  const style = widget.canvas.style;
  style.width = `${widget.canvas.width}px`;
  style.height = `${widget.canvas.height}px`;
  style.transform = `matrix(${t[0]}, ${t[1]}, ${t[2]}, ${t[3]}, ${t[4]}, ${t[5]})`;
}
