/**
 * Cópia da cena para a água de tela (SPEC-0812): uma captura por render, só com alvo de profundidade Depth32Float, e a
 * validade que o shader lê em `screen.z`.
 */
import { describe, it, expect } from 'vitest';
import { FloatType, UnsignedIntType, type Texture } from 'three';
import { SceneCopy, type SceneCopyRenderer } from '../../src/render/SceneCopy.js';

function renderer(depthType: number | null, size = 64): SceneCopyRenderer & { copies: Texture[]; inits: [Texture, unknown][] } {
  const target = depthType === null ? null : { width: size, height: size / 2, depthTexture: { type: depthType } };
  const r = {
    info: { frame: 1 },
    copies: [] as Texture[],
    inits: [] as [Texture, unknown][],
    getRenderTarget: () => target,
    copyFramebufferToTexture: (t: Texture) => void r.copies.push(t),
    _textures: { updateTexture: (t: Texture, o?: { renderTarget?: unknown }) => void r.inits.push([t, o?.renderTarget]) },
  };
  return r;
}

describe('SceneCopy (SPEC-0812)', () => {
  it('copia cor e profundidade uma vez por render, no tamanho do alvo', () => {
    const copy = new SceneCopy();
    const r = renderer(FloatType);
    copy.capture(r);
    copy.capture(r);
    expect(r.copies).toEqual([copy.color, copy.depth]);
    expect(copy.depthValid.value).toBe(1);
    expect(copy.color.image).toMatchObject({ width: 64, height: 32 });
    r.info.frame++;
    copy.capture(r);
    expect(r.copies).toHaveLength(4);
  });

  it('sem alvo ou com depth24plus (não copiável) não copia nada e marca a profundidade inválida', () => {
    const copy = new SceneCopy();
    const canvas = renderer(null);
    copy.capture(canvas);
    expect(canvas.copies).toEqual([]);
    expect(copy.depthValid.value).toBe(0);
    const unorm = renderer(UnsignedIntType);
    copy.capture(unorm);
    expect(unorm.copies).toEqual([]);
  });

  it('prepare aloca as texturas no tamanho e no formato do alvo, fora do passe, e nada sem alvo copiável', () => {
    const copy = new SceneCopy();
    const r = renderer(FloatType, 128);
    copy.prepare(r);
    // com o alvo: sem ele o three cria a FramebufferTexture no formato do canvas (bgra8 contra a RT rgba16float)
    const target = r.getRenderTarget();
    expect(r.inits).toEqual([[copy.color, target], [copy.depth, target]]);
    expect(copy.depth.image).toMatchObject({ width: 128, height: 64 });
    const none = renderer(UnsignedIntType);
    copy.prepare(none);
    expect(none.inits).toEqual([]);
  });

  it('nasce sem pedido; o primeiro material de tela pede e o pedido fica', () => {
    const copy = new SceneCopy();
    expect(copy.requested).toBe(false);
    copy.request();
    expect(copy.requested).toBe(true);
  });
});
