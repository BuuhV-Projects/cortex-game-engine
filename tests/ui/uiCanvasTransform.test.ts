/**
 * `UiCanvas.contentTransform` nos três caminhos (SPEC-0820): o backend renderer põe a UV no material sem re-subir
 * os pixels, a UI nativa lê as duas linhas no registro e o DOM corta o canvas numa div com `matrix(...)`.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type * as THREE from 'three';
import { Scene } from 'three';
import { installDomLite } from '../../native/js/src/shims/dom-lite.js';
import { installCanvas2d } from '../../native/js/src/shims/canvas2d/index.js';
import { RendererUiBackend, type UiRenderTarget } from '../../src/ui/runtime/RendererUiBackend.js';
import { DomUiBackend } from '../../src/ui/runtime/DomUiBackend.js';
import { UiCanvas, type UiAffine } from '../../src/ui/runtime/widgets.js';
import { QUAD_MISC_AT, QUAD_SHAPE_AT, QUAD_UV2_AT, QUAD_UV_AT, UI_QUAD_FLOATS, UiQuadKind, UiQuadList } from '../../src/render/native/ui/uiQuads.js';
import { uiCanvasUvRows, UV_ROWS_FLOATS } from '../../src/ui/runtime/uiCanvasUv.js';
import type { CanvasUniforms } from '../../src/ui/runtime/uiCanvasMaterial.js';

const VIEWPORT = { width: 1280, height: 720 };
const SIDE = 200;
const BITMAP = 512;
const DIGITS = 5;
/** Giro de 30° com escala 0,5 em volta do centro do bitmap, no centro do widget. */
const TURN: UiAffine = (() => {
  const a = Math.PI / 6;
  const k = 0.5;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const m = BITMAP / 2;
  return [k * c, k * s, -k * s, k * c, SIDE / 2 - k * (c * m - s * m), SIDE / 2 - k * (s * m + c * m)];
})();

type Visual = { canvas?: THREE.Mesh; canvasTexture?: THREE.CanvasTexture; canvasUniforms?: CanvasUniforms };
const mockTarget = (): UiRenderTarget => ({ renderViewport: () => {} });
const visualOf = (backend: RendererUiBackend, id: number): Visual =>
  (backend as unknown as { _visuals: Map<number, Visual> })._visuals.get(id)!;
const sceneOf = (backend: RendererUiBackend): Scene => (backend as unknown as { _scene: Scene })._scene;

function radar(props: Partial<Pick<UiCanvas, 'contentTransform' | 'mipmaps' | 'cornerRadius'>> = {}): UiCanvas {
  const c = new UiCanvas({ width: SIDE, height: SIDE, ...props });
  c.canvas.width = BITMAP;
  c.canvas.height = BITMAP;
  c.canvas.getContext('2d')!.fillRect(0, 0, BITMAP, BITMAP);
  return c;
}

function expectedRows(t: UiAffine | null): number[] {
  const rows = new Array<number>(UV_ROWS_FLOATS);
  uiCanvasUvRows(t, SIDE, SIDE, BITMAP, BITMAP, rows);
  return rows;
}

beforeAll(() => {
  installDomLite();
  installCanvas2d();
});

describe('contentTransform — backend renderer (SPEC-0820)', () => {
  it('põe as linhas da UV, o corte fora do bitmap e o raio no material', () => {
    const backend = new RendererUiBackend(mockTarget());
    const c = radar({ contentTransform: TURN, cornerRadius: SIDE / 2 });
    backend.sync([c], VIEWPORT);
    const u = visualOf(backend, c.id).canvasUniforms!;
    const rows = expectedRows(TURN);
    const r0 = u.uvRow0.value as THREE.Vector3;
    const r1 = u.uvRow1.value as THREE.Vector3;
    [r0.x, r0.y, r0.z, r1.x, r1.y, r1.z].forEach((v, i) => expect(v).toBeCloseTo(rows[i]!, DIGITS));
    expect(u.clip.value).toBe(1);
    expect(u.radius.value).toBe(SIDE / 2);
  });

  it('trocar só o transform não re-sobe os pixels', () => {
    const backend = new RendererUiBackend(mockTarget());
    const c = radar({ contentTransform: TURN });
    backend.sync([c], VIEWPORT);
    const tex = visualOf(backend, c.id).canvasTexture!;
    const v0 = tex.version;
    for (let i = 1; i <= 3; i++) {
      c.set({ contentTransform: [TURN[0], TURN[1], TURN[2], TURN[3], TURN[4] + i, TURN[5]] });
      backend.sync([c], VIEWPORT);
    }
    expect(tex.version).toBe(v0);
    const r0 = visualOf(backend, c.id).canvasUniforms!.uvRow0.value as THREE.Vector3;
    expect(r0.z).toBeCloseTo(expectedRows([TURN[0], TURN[1], TURN[2], TURN[3], TURN[4] + 3, TURN[5]])[2]!, DIGITS);
  });

  it('sem transform: identidade e sem corte (o canvas de sempre)', () => {
    const backend = new RendererUiBackend(mockTarget());
    const c = radar();
    backend.sync([c], VIEWPORT);
    const u = visualOf(backend, c.id).canvasUniforms!;
    expect((u.uvRow0.value as THREE.Vector3).toArray()).toEqual([1, 0, 0]);
    expect((u.uvRow1.value as THREE.Vector3).toArray()).toEqual([0, 1, 0]);
    expect(u.clip.value).toBe(0);
  });

  it('mipmaps: textura com cadeia de mips; trocar recria a textura', () => {
    const backend = new RendererUiBackend(mockTarget());
    const c = radar({ contentTransform: TURN, mipmaps: true });
    backend.sync([c], VIEWPORT);
    const first = visualOf(backend, c.id).canvasTexture!;
    expect(first.generateMipmaps).toBe(true);
    c.set({ mipmaps: false });
    backend.sync([c], VIEWPORT);
    const second = visualOf(backend, c.id).canvasTexture!;
    expect(second).not.toBe(first);
    expect(second.generateMipmaps).toBe(false);
  });
});

describe('contentTransform — UI nativa (SPEC-0616/0820)', () => {
  it('o canvas vira registro de imagem com as duas linhas e o corte', () => {
    const backend = new RendererUiBackend(mockTarget());
    const c = radar({ contentTransform: TURN, cornerRadius: SIDE / 2 });
    backend.sync([c], VIEWPORT);
    const quads = new UiQuadList();
    quads.build(sceneOf(backend));
    expect(quads.count).toBe(2); // a caixa de fundo (transparente) e o canvas por cima
    const d = quads.data.subarray(UI_QUAD_FLOATS);
    expect(d[QUAD_MISC_AT + 3]).toBe(UiQuadKind.Image);
    expect(d[QUAD_SHAPE_AT + 2]).toBe(SIDE / 2);
    const rows = expectedRows(TURN);
    const got = [d[QUAD_UV_AT]!, d[QUAD_UV_AT + 1]!, d[QUAD_UV_AT + 2]!, d[QUAD_UV2_AT]!, d[QUAD_UV2_AT + 1]!, d[QUAD_UV2_AT + 2]!];
    got.forEach((v, i) => expect(v).toBeCloseTo(rows[i]!, DIGITS));
    expect(d[QUAD_UV2_AT + 3]).toBe(1);
    expect(quads.batches[1]!.texture).toBe(visualOf(backend, c.id).canvasTexture);
  });
});

describe('contentTransform — backend DOM (SPEC-0820)', () => {
  it('div cortada com o canvas dentro, no tamanho do bitmap e com matrix(...)', () => {
    const dom = new DomUiBackend();
    const c = radar({ contentTransform: TURN, cornerRadius: SIDE / 2 });
    dom.sync([c], VIEWPORT);
    const clip = (c.canvas as unknown as { parentNode: HTMLElement }).parentNode;
    expect(clip).not.toBe(null);
    expect(clip.style.overflow).toBe('hidden');
    expect(clip.style.borderRadius).toBe(`${SIDE / 2}px`);
    expect(clip.style.width).toBe(`${SIDE}px`);
    expect(c.canvas.style.width).toBe(`${BITMAP}px`);
    expect(c.canvas.style.transformOrigin).toBe('0 0');
    expect(c.canvas.style.transform).toBe(`matrix(${TURN.join(', ')})`);
  });

  it('tirar o transform devolve o canvas como o próprio nó, sem o matrix', () => {
    const dom = new DomUiBackend();
    const c = radar({ contentTransform: TURN });
    dom.sync([c], VIEWPORT);
    c.set({ contentTransform: null });
    dom.sync([c], VIEWPORT);
    expect(c.canvas.style.transform).toBe('');
    expect(c.canvas.style.width).toBe(`${SIDE}px`);
  });
});
