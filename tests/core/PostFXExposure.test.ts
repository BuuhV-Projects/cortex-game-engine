/**
 * `PostFX.setExposure` (SPEC-0796): no host nativo a exposição mora no composite do C++, então a config é
 * reenviada — só quando muda e só pelo dono atual do host. Sem chamar `setExposure`, nada muda.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { PostFX } from '../../src/core/PostFX.js';
import { resetNativePostFX } from '../../src/core/nativePostFX.js';
import type { Renderer } from '../../src/core/Renderer.js';
import type { Scene } from '../../src/core/Scene.js';

type HostGlobals = { __cortexBloom?: unknown; __cortexSceneHdr?: unknown };
const g = globalThis as HostGlobals;
const BLOOM_STRENGTH = 1.3;
const EXPOSURE = 1.4;

function nativePostFX(bloom: ReturnType<typeof vi.fn>): { fx: PostFX; renderer: Renderer } {
  g.__cortexBloom = bloom;
  g.__cortexSceneHdr = vi.fn();
  const renderer = { threeRenderer: { toneMappingExposure: 1 } } as unknown as Renderer;
  const scene = { getThreeScene: () => new THREE.Scene() } as unknown as Scene;
  const fx = new PostFX(renderer, scene, new THREE.PerspectiveCamera(), { bloom: { strength: BLOOM_STRENGTH } });
  return { fx, renderer };
}

afterEach(() => {
  resetNativePostFX();
  delete g.__cortexBloom;
  delete g.__cortexSceneHdr;
});

describe('PostFX.setExposure no host nativo', () => {
  it('reenvia a config com a exposição nova, mantendo o bloom, e só quando muda', () => {
    const bloom = vi.fn();
    const { fx, renderer } = nativePostFX(bloom);
    bloom.mockClear();
    fx.setExposure(EXPOSURE);
    expect(bloom).toHaveBeenCalledTimes(1);
    expect(bloom).toHaveBeenCalledWith(expect.objectContaining({ exposure: EXPOSURE, strength: BLOOM_STRENGTH }));
    expect(renderer.threeRenderer.toneMappingExposure).toBe(EXPOSURE);
    fx.setExposure(EXPOSURE);
    expect(bloom).toHaveBeenCalledTimes(1);
  });

  it('um PostFX que já não é o dono do host não o reconfigura', () => {
    const bloom = vi.fn();
    const { fx: old } = nativePostFX(bloom);
    nativePostFX(bloom); // fase nova: outro PostFX assume o host
    bloom.mockClear();
    old.setExposure(EXPOSURE);
    expect(bloom).not.toHaveBeenCalled();
  });
});
