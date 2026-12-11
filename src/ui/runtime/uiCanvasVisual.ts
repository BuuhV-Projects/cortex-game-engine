/**
 * O quad do `<canvas>` no backend RENDERER (ADR-0315, SPEC-0317, SPEC-0820): `CanvasTexture` do elemento,
 * desenhada com o material de `uiCanvasMaterial.ts` (UV do `contentTransform` + corte do `cornerRadius`).
 * Saiu do `RendererUiBackend.ts` para ele caber em 500 linhas.
 */
import * as THREE from 'three';
import { bitmapResized, canvasVersion, type WidgetVisual } from './uiBackendMaterials.js';
import { makeCanvasMaterial } from './uiCanvasMaterial.js';
import { uiCanvasUvRows, UV_ROWS_FLOATS } from './uiCanvasUv.js';
import type { UiCanvas } from './widgets.js';
import { traceUiUpload } from '../../core/perfTrace/traceCounters.js';

/** O que o quad do canvas precisa do backend. */
export interface CanvasHost {
  readonly scene: THREE.Scene;
  readonly quad: THREE.PlaneGeometry;
  /** Composição em gama (ADR-0105). */
  readonly composite: boolean;
  /** Descarte adiado (o quadro em voo ainda lê o antigo). */
  retire(dispose: () => void): void;
}

/** Linhas da UV reaproveitadas (sem alocação por quadro, SPEC-0357). */
const rows = new Float32Array(UV_ROWS_FLOATS);

/** A textura precisa ser (re)criada: não existe, o bitmap mudou de tamanho ou o `mipmaps` mudou. */
function stale(visual: WidgetVisual, widget: UiCanvas): boolean {
  const tex = visual.canvasTexture;
  return !tex || !visual.canvas || bitmapResized(tex, widget.canvas) || tex.userData['mips'] !== widget.mipmaps;
}

/**
 * Quad do `<canvas>`: CanvasTexture do elemento (o upload lê `canvas.rgba` no host — contrato do ImageBitmap,
 * ADR-0312). Bitmap com outro tamanho ou `mipmaps` trocado → textura e material NOVOS (a textura da GPU tem tamanho
 * fixo); os antigos vão pro descarte adiado.
 */
export function ensureCanvasMesh(host: CanvasHost, visual: WidgetVisual, widget: UiCanvas): void {
  if (!stale(visual, widget)) return;
  const { canvas } = widget;
  const current = visual.canvasTexture;
  if (current || visual.canvas) {
    const oldMaterial = visual.canvas?.material as THREE.Material | undefined;
    host.retire(() => {
      current?.dispose();
      oldMaterial?.dispose();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  traceUiUpload('canvas', widget.id);
  tex.userData['w'] = canvas.width;
  tex.userData['h'] = canvas.height;
  tex.userData['mips'] = widget.mipmaps;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = widget.mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  tex.generateMipmaps = widget.mipmaps;
  const { material, uniforms } = makeCanvasMaterial(tex, host.composite);
  if (!visual.canvas) {
    visual.canvas = new THREE.Mesh(host.quad, material);
    host.scene.add(visual.canvas);
  } else {
    visual.canvas.material = material;
  }
  visual.canvasTexture = tex;
  visual.canvasUniforms = uniforms;
  visual.canvasVersion = canvasVersion(canvas); // a CanvasTexture nova já sobe
}

/** Posiciona o quad no rect de CONTEÚDO (rect − borda) e põe opacidade, corte e a UV do `contentTransform`. */
export function layoutCanvas(
  host: CanvasHost,
  visual: WidgetVisual,
  widget: UiCanvas,
  rect: { x: number; y: number; width: number; height: number },
  renderOrder: number,
): void {
  ensureCanvasMesh(host, visual, widget);
  const mesh = visual.canvas!;
  const u = visual.canvasUniforms!;
  const inset = widget.borderWidth;
  const w = Math.max(0, rect.width - inset * 2);
  const h = Math.max(0, rect.height - inset * 2);
  u.opacity.value = widget.opacity;
  (u.size.value as THREE.Vector2).set(w, h);
  // o raio de dentro da borda, como o `border-radius` do CSS corta o conteúdo
  u.radius.value = Math.max(0, Math.min(widget.cornerRadius - inset, Math.min(w, h) / 2));
  uiCanvasUvRows(widget.contentTransform, w, h, widget.canvas.width, widget.canvas.height, rows);
  (u.uvRow0.value as THREE.Vector3).set(rows[0]!, rows[1]!, rows[2]!);
  (u.uvRow1.value as THREE.Vector3).set(rows[3]!, rows[4]!, rows[5]!);
  u.clip.value = widget.contentTransform === null ? 0 : 1;
  mesh.visible = widget.visible && w > 0 && h > 0;
  mesh.renderOrder = renderOrder;
  mesh.scale.set(w, h, 1);
  mesh.position.set(rect.x + rect.width / 2, -(rect.y + rect.height / 2), 0);
}

/**
 * Re-sobe os pixels se o canvas mudou desde o último upload (SPEC-0317): compara `__cortexVersion` do host; sem
 * ele, re-sobe todo quadro visível. Trocar só o `contentTransform` não passa por aqui (SPEC-0820).
 */
export function refreshCanvas(host: CanvasHost, visual: WidgetVisual | undefined, widget: UiCanvas): void {
  const tex = visual?.canvasTexture;
  if (!visual || !tex) return;
  if (stale(visual, widget)) {
    ensureCanvasMesh(host, visual, widget); // textura nova já sobe o conteúdo
    widget.dirty = true; // o material novo nasce sem tamanho, corte e UV: o próximo sync põe
    return;
  }
  const version = canvasVersion(widget.canvas);
  if (version !== undefined && version === visual.canvasVersion) return;
  visual.canvasVersion = version;
  tex.needsUpdate = true;
  traceUiUpload('canvas', widget.id);
}
