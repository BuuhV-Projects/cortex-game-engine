/**
 * Efeitos de profundidade no grafo TSL do `PostFX` do navegador (ADR-0789): sem
 * a opção o grafo é o de antes (nem o nó de profundidade); com ela, os nós entram
 * na cena HDR antes do tone mapping, na ordem AO → neblina → raios.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';

/** Nome de cada função TSL chamada, na ordem (o grafo montado). */
const calls = vi.hoisted(() => [] as string[]);

const { aoMock, blurMock } = vi.hoisted(() => ({
  aoMock: () => (calls.push('ao'), { resolutionScale: 1, radius: { value: 0 }, samples: { value: 0 }, getTextureNode: () => ({ sample: () => ({ r: 0 }) }), dispose: () => undefined }),
  blurMock: () => (calls.push('radialBlur'), {}),
}));

vi.mock('three/webgpu', async () => {
  const m = await import('./underwaterTslMock.mjs');
  const node = m.chainNode();
  const tsl = new Proxy(
    {},
    {
      get: (_t, key: string) =>
        key === 'uniform'
          ? (value: unknown) => {
              // nó encadeável com `.value` de verdade (o teste lê e o código escreve)
              const holder = { value };
              return new Proxy(holder, {
                get: (h, k) => (k === 'value' ? h.value : k === 'then' ? undefined : node),
              });
            }
          : (..._args: unknown[]) => {
              calls.push(key);
              return node;
            },
    },
  );
  return { RenderPipeline: m.FakeRenderPipeline, TSL: tsl };
});
vi.mock('three/tsl', async () => {
  const { chainNode } = await import('./underwaterTslMock.mjs');
  const node = chainNode();
  const rec = (name: string) => () => {
    calls.push(name);
    return node;
  };
  return {
    pass: () => ({
      getTextureNode: (name?: string) => {
        calls.push(`getTextureNode:${name ?? 'output'}`);
        return node;
      },
      dispose: vi.fn(),
    }),
    renderOutput: rec('renderOutput'),
    screenUV: node,
    vec2: rec('vec2'),
    length: rec('length'),
    smoothstep: rec('smoothstep'),
    oneMinus: rec('oneMinus'),
    mix: rec('mix'),
    float: rec('float'),
  };
});
vi.mock('three/examples/jsm/tsl/display/BloomNode.js', () => ({ bloom: vi.fn(() => ({ dispose: vi.fn() })) }));
vi.mock('three/examples/jsm/tsl/display/FXAANode.js', () => ({ fxaa: vi.fn() }));
vi.mock('three/examples/jsm/tsl/display/GTAONode.js', () => ({ ao: vi.fn(aoMock) }));
vi.mock('three/examples/jsm/tsl/display/radialBlur.js', () => ({ radialBlur: vi.fn(blurMock) }));

import { PostFX, type PostFXOptions } from '../../src/core/PostFX.js';
import { UnderwaterPass } from '../../src/core/UnderwaterPass.js';
import { FakeRenderPipeline } from './underwaterTslMock.mjs';
import { createHeightFogUniforms, writeHeightFogUniforms } from '../../src/core/postfx/heightFogNode.js';
import { DepthEffects } from '../../src/core/postfx/effects.js';

const scene = new THREE.Scene();
const engineScene = { getThreeScene: () => scene };
const camera = new THREE.PerspectiveCamera();

function build(options: PostFXOptions): string[] {
  calls.length = 0;
  const renderer = { threeRenderer: {}, underwaterPass: new UnderwaterPass(), isReady: true };
  new PostFX(renderer as never, engineScene as never, camera, { underwater: false, ...options });
  return [...calls];
}

describe('PostFX: grafo com efeitos de profundidade', () => {
  beforeEach(() => {
    FakeRenderPipeline.instances = [];
  });

  it('sem a opção o grafo é o de antes: sem o nó de profundidade nem nós novos', () => {
    const base = build({ bloom: true, vignette: true });
    expect(base).not.toContain('getTextureNode:depth');
    expect(base).not.toContain('exp');
    expect(base).not.toContain('getViewPosition');
    // mesmo grafo que um PostFX sem nenhum campo dos efeitos novos
    expect(build({ bloom: true, vignette: true, ao: undefined, heightFog: undefined })).toEqual(base);
  });

  it('neblina: nós de profundidade e da fórmula antes do tone mapping', () => {
    const graph = build({ heightFog: { density: 0.05 } });
    expect(graph).toContain('getTextureNode:depth');
    const fogAt = graph.indexOf('getViewPosition');
    expect(fogAt).toBeGreaterThanOrEqual(0);
    expect(graph.indexOf('exp')).toBeGreaterThan(fogAt);
    expect(graph.indexOf('renderOutput')).toBeGreaterThan(graph.lastIndexOf('exp'));
  });

  it('AO: GTAO em meia resolução antes da neblina, ajuste ao vivo nos uniforms', async () => {
    const { ao } = await import('three/examples/jsm/tsl/display/GTAONode.js');
    const graph = build({ ao: { intensity: 0.7, radius: 2, samples: 12 }, heightFog: {} });
    expect(graph.indexOf('ao')).toBeGreaterThanOrEqual(0);
    expect(graph.indexOf('ao')).toBeLessThan(graph.indexOf('getViewPosition'));
    const pass = vi.mocked(ao).mock.results.at(-1)!.value as { resolutionScale: number; radius: { value: number } };
    expect(pass.resolutionScale).toBe(0.5);
    expect(pass.radius.value).toBe(2);
  });

  it('uniforms da neblina seguem o estado vivo e a direção do astro', () => {
    const fx = new DepthEffects({ heightFog: { density: 0.05, baseHeight: 3, scatter: 0.5 } });
    const fog = fx.heightFog!;
    const u = createHeightFogUniforms(fog);
    expect(u.params.value.toArray()).toEqual([0.05, 3, 0.1, 1]);
    expect(u.sunDir.value.toArray()).toEqual([0, 0, 0]); // sem fonte: sem dispersão direcional
    fog.density = 0.2;
    writeHeightFogUniforms(u, fog, new THREE.Vector3(0, 1, 0));
    expect(u.params.value.x).toBeCloseTo(0.2);
    expect(u.sunDir.value.toArray()).toEqual([0, 1, 0]);
    expect(u.scatter.value).toBe(0.5);
  });
});
