/**
 * SPEC-0797: no host nativo, `PostFX` sem `bloom` não liga bloom (força 0), igual ao navegador.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { PostFX, type PostFXOptions } from '../../src/core/PostFX.js';
import { resetNativePostFX } from '../../src/core/nativePostFX.js';
import type { Renderer } from '../../src/core/Renderer.js';
import type { Scene } from '../../src/core/Scene.js';

type HostGlobals = { __cortexBloom?: unknown; __cortexSceneHdr?: unknown };
const g = globalThis as HostGlobals;
const DEFAULT_STRENGTH = 0.8;
const GIVEN_STRENGTH = 0.35;

/** Força que o construtor manda ao host para estas opções. */
function sentStrength(options: PostFXOptions): number {
  const bloom = vi.fn();
  g.__cortexBloom = bloom;
  g.__cortexSceneHdr = vi.fn();
  const renderer = { threeRenderer: { toneMappingExposure: 1 } } as unknown as Renderer;
  const scene = { getThreeScene: () => new THREE.Scene() } as unknown as Scene;
  new PostFX(renderer, scene, new THREE.PerspectiveCamera(), options);
  return (bloom.mock.calls.at(-1)?.[0] as { strength: number }).strength;
}

afterEach(() => {
  resetNativePostFX();
  delete g.__cortexBloom;
  delete g.__cortexSceneHdr;
});

describe('PostFX nativo: bloom só quando pedido', () => {
  it('sem o campo bloom (ou false), força 0', () => {
    expect(sentStrength({ vignette: true })).toBe(0);
    expect(sentStrength({ bloom: false })).toBe(0);
  });
  it('bloom: true usa a força padrão', () => {
    expect(sentStrength({ bloom: true })).toBe(DEFAULT_STRENGTH);
  });
  it('objeto usa a força dada', () => {
    expect(sentStrength({ bloom: { strength: GIVEN_STRENGTH } })).toBe(GIVEN_STRENGTH);
  });
});
