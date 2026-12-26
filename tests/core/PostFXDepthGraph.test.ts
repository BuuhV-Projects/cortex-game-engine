/**
 * Efeitos de profundidade no grafo TSL do `PostFX` do navegador (ADR-0789): sem
 * a opção o grafo é o de antes (nem o nó de profundidade); com ela, os nós entram
 * na cena HDR antes do tone mapping, na ordem AO → neblina → raios.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';

/** Nome de cada função TSL chamada, na ordem (o grafo montado). */
const calls = vi.hoisted(() => [] as string[]);

const { aoMock, blurMock } = vi.hoisted(() => {
  // nó encadeável qualquer (o resultado do radialBlur é usado como `.r.mul(...)`)
  const any: object = new Proxy(() => any, { get: (_t, k) => (k === 'then' ? undefined : any), apply: () => any });
  return {
  aoMock: () => (calls.push('ao'), { resolutionScale: 1, radius: { value: 0 }, samples: { value: 0 }, getTextureNode: () => ({ sample: () => ({ r: 0 }) }), dispose: () => undefined }),
  blurMock: () => (calls.push('radialBlur'), any),
  };
});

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
          : // função que registra a chamada; acesso de propriedade (screenSize.x) vira nó
            new Proxy(
              (..._args: unknown[]) => {
                calls.push(key);
                return node;
              },
              { get: (_f, k) => (k === 'then' ? undefined : node) },
            ),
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
import { DepthEffects, applySunShafts } from '../../src/core/postfx/effects.js';
import { createSunShaftsUniforms, writeSunShaftsUniforms } from '../../src/core/postfx/sunShaftsNode.js';

const scene = new THREE.Scene();
const engineScene = { getThreeScene: () => scene };
const camera = new THREE.PerspectiveCamera();

/**
 * Chamadas TSL do grafo SEM efeito de profundidade, gravadas com o `PostFX.ts` da
 * base 535f361f (antes da SPEC-0790), com estes mesmos mocks. Valor fixo: uma
 * regressão no grafo padrão (Port Hollow) muda a sequência e o teste pega.
 */
const GRAPH_BEFORE_BLOOM_VIGNETTE = [
  'getTextureNode:output', 'renderOutput', 'vec2', 'length', 'smoothstep', 'oneMinus', 'float', 'float', 'mix',
];
const GRAPH_BEFORE_UNDERWATER = [
  ...GRAPH_BEFORE_BLOOM_VIGNETTE,
  'sin', 'vec2', 'renderOutput', 'vec2', 'length', 'smoothstep', 'oneMinus', 'float', 'float', 'mix', 'mix', 'mix', 'vec4',
];
const GRAPH_BEFORE_PLAIN = ['getTextureNode:output', 'renderOutput'];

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

  it('sem a opção o grafo é o de antes (sequência gravada na base 535f361f)', () => {
    expect(build({ bloom: true, vignette: true })).toEqual(GRAPH_BEFORE_BLOOM_VIGNETTE);
    expect(build({ bloom: true, vignette: true, underwater: true })).toEqual(GRAPH_BEFORE_UNDERWATER);
    expect(build({ bloom: false, vignette: false })).toEqual(GRAPH_BEFORE_PLAIN);
    expect(build({})).toEqual(GRAPH_BEFORE_PLAIN);
    // campos dos efeitos presentes mas vazios também não mexem no grafo
    expect(build({ bloom: true, vignette: true, ao: undefined, heightFog: undefined, sunShafts: undefined })).toEqual(
      GRAPH_BEFORE_BLOOM_VIGNETTE,
    );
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
    // o AO passa pela suavização num alvo próprio (SPEC-0828); sem AO esse alvo não existe
    expect(graph.filter((name) => name === 'rtt')).toHaveLength(1);
    expect(graph.indexOf('ao')).toBeLessThan(graph.indexOf('rtt'));
    expect(build({ heightFog: {} })).not.toContain('rtt');
    build({ ao: { intensity: 0.7, radius: 2, samples: 12 }, heightFog: {} });
    // normal da engine: a que o GTAONode calcula sozinho não compila com antialias (SPEC-0828)
    expect(vi.mocked(ao).mock.calls.at(-1)![1]).toBeTruthy();
    const pass = vi.mocked(ao).mock.results.at(-1)!.value as { resolutionScale: number; radius: { value: number } };
    expect(pass.resolutionScale).toBe(0.5);
    expect(pass.radius.value).toBe(2);
  });

  it('raios: máscara + radialBlur depois da neblina, antes do tone mapping', () => {
    const graph = build({ heightFog: {}, sunShafts: { source: new THREE.DirectionalLight() } });
    const blurAt = graph.indexOf('radialBlur');
    expect(graph).toContain('convertToTexture');
    expect(blurAt).toBeGreaterThan(graph.lastIndexOf('exp'));
    expect(graph.indexOf('renderOutput')).toBeGreaterThan(blurAt);
  });

  it('uniforms dos raios: astro projetado e apagamento fora da tela', () => {
    const fx = new DepthEffects({ sunShafts: { source: new THREE.Object3D(), intensity: 2, samples: 48 } });
    const u = createSunShaftsUniforms();
    writeSunShaftsUniforms(u, fx.sunShafts!, { u: 0.3, v: 0.2, fade: 0.5 });
    expect(u.center.value.toArray()).toEqual([0.3, 0.2]);
    expect(u.intensity.value).toBe(1);
    expect(u.count.value).toBe(48);
    expect(u.maxLuminance.value).toBe(0);
    writeSunShaftsUniforms(u, fx.sunShafts!, { u: 0.5, v: 0.5, fade: 0 });
    expect(u.intensity.value).toBe(0);
    // teto da luminância (SPEC-0803) acompanha o estado vivo
    applySunShafts(fx.sunShafts!, { maxLuminance: 4 });
    writeSunShaftsUniforms(u, fx.sunShafts!, { u: 0.5, v: 0.5, fade: 1 });
    expect(u.maxLuminance.value).toBe(4);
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
