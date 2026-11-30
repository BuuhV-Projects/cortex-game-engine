/**
 * Canal de profundidade e params do pós no host (SPEC-0790): a RT HDR só ganha
 * profundidade com efeito que a lê, o host recebe a MESMA chamada de antes sem
 * efeito, e com efeito recebe cor + profundidade + params no layout do C++.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';

const { aoMock, blurMock } = vi.hoisted(() => {
  // nó encadeável qualquer (o resultado do radialBlur é usado como `.r.mul(...)`)
  const any: object = new Proxy(() => any, { get: (_t, k) => (k === 'then' ? undefined : any), apply: () => any });
  return {
  aoMock: () => ({ resolutionScale: 1, radius: { value: 0 }, samples: { value: 0 }, getTextureNode: () => ({ sample: () => ({ r: 0 }) }), dispose: () => undefined }),
  blurMock: () => any,
  };
});

vi.mock('three/webgpu', async () => {
  const m = await import('./underwaterTslMock.mjs');
  return { RenderPipeline: m.FakeRenderPipeline, TSL: m.fakeTSL() };
});
vi.mock('three/tsl', async () => {
  const { chainNode } = await import('./underwaterTslMock.mjs');
  const node = chainNode();
  const fn = () => node;
  return {
    pass: () => ({ getTextureNode: () => node, dispose: vi.fn() }),
    renderOutput: fn,
    screenUV: node,
    vec2: fn,
    length: fn,
    smoothstep: fn,
    oneMinus: fn,
    mix: fn,
    float: fn,
  };
});
vi.mock('three/examples/jsm/tsl/display/BloomNode.js', () => ({ bloom: vi.fn() }));
vi.mock('three/examples/jsm/tsl/display/FXAANode.js', () => ({ fxaa: vi.fn() }));
vi.mock('three/examples/jsm/tsl/display/GTAONode.js', () => ({ ao: vi.fn(aoMock) }));
vi.mock('three/examples/jsm/tsl/display/radialBlur.js', () => ({ radialBlur: vi.fn(blurMock) }));

import { PostFX } from '../../src/core/PostFX.js';
import { UnderwaterPass } from '../../src/core/UnderwaterPass.js';
import { SceneHdrTarget } from '../../src/core/postfx/SceneHdrTarget.js';
import { POST_PARAMS } from '../../src/core/postfx/postParams.js';

const scene = new THREE.Scene();
const engineScene = { getThreeScene: () => scene };
const NEAR = 0.1;
const FAR = 500;
const camera = new THREE.PerspectiveCamera(60, 1, NEAR, FAR);
camera.updateMatrixWorld();
camera.updateProjectionMatrix();

/** Renderer falso do host: a RT HDR devolve texturas marcadas. */
function nativeRenderer() {
  return {
    threeRenderer: { toneMappingExposure: 1 },
    underwaterPass: new UnderwaterPass(),
    isReady: true,
    render: vi.fn(),
    renderSceneHDR: vi.fn(() => 'cor'),
    renderSceneHDRFrame: vi.fn((_s: unknown, _c: unknown, withDepth: boolean) => ({
      color: 'cor',
      depth: withDepth ? 'profundidade' : null,
    })),
  };
}

function stubHost() {
  const bloom = vi.fn();
  const sink = vi.fn();
  vi.stubGlobal('__cortexBloom', bloom);
  vi.stubGlobal('__cortexSceneHdr', sink);
  return { bloom, sink };
}

/** WebGPURenderer falso para a RT HDR. */
function fakeThreeRenderer(width: number, height: number) {
  const r = {
    toneMapping: THREE.ACESFilmicToneMapping as THREE.ToneMapping,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(width, height),
    setRenderTarget: vi.fn(),
    clear: vi.fn(),
    render: vi.fn(),
    backend: {
      get: (t: unknown) => ({ texture: t instanceof THREE.DepthTexture ? 'gpu-depth' : 'gpu-color' }),
    },
  };
  return r;
}

describe('SceneHdrTarget (SPEC-0790)', () => {
  it('sem efeito de profundidade a RT não tem depthTexture (a de antes)', () => {
    const t = new SceneHdrTarget();
    const r = fakeThreeRenderer(64, 32);
    const frame = t.render(r as never, scene, camera, false);
    expect(frame).toEqual({ color: 'gpu-color', depth: null });
    expect(t.target?.depthTexture).toBeNull();
    expect(t.target?.texture.type).toBe(THREE.HalfFloatType);
    expect(r.toneMapping).toBe(THREE.ACESFilmicToneMapping); // restaurado
  });

  it('com profundidade: Depth32Float amostrável; trocar o pedido recria a RT', () => {
    const t = new SceneHdrTarget();
    const r = fakeThreeRenderer(64, 32);
    const frame = t.render(r as never, scene, camera, true);
    expect(frame).toEqual({ color: 'gpu-color', depth: 'gpu-depth' });
    const depth = t.target?.depthTexture;
    expect(depth?.type).toBe(THREE.FloatType);
    const first = t.target;
    t.render(r as never, scene, camera, true);
    expect(t.target).toBe(first); // mesmo pedido e tamanho: reaproveita
    t.render(r as never, scene, camera, false);
    expect(t.target).not.toBe(first);
    expect(t.target?.depthTexture).toBeNull();
  });
});

describe('PostFX no host: canal de profundidade (SPEC-0790)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sem efeito de profundidade o host recebe a chamada de antes (só a cor)', () => {
    const { sink } = stubHost();
    const r = nativeRenderer();
    const fx = new PostFX(r as never, engineScene as never, camera, { bloom: true });
    fx.render();
    expect(r.renderSceneHDR).toHaveBeenCalledTimes(1);
    expect(r.renderSceneHDRFrame).not.toHaveBeenCalled();
    expect(sink.mock.calls).toEqual([['cor']]);
  });

  it('com efeito: cor + profundidade + params no layout do C++', () => {
    const { sink } = stubHost();
    const r = nativeRenderer();
    const fx = new PostFX(r as never, engineScene as never, camera, { ao: { intensity: 0.5, radius: 2 } });
    fx.render();
    expect(r.renderSceneHDRFrame).toHaveBeenCalledWith(scene, camera, true);
    const [color, depth, params] = sink.mock.calls[0] as [unknown, unknown, Float32Array];
    expect(color).toBe('cor');
    expect(depth).toBe('profundidade');
    expect(params).toBeInstanceOf(Float32Array);
    expect(params).toHaveLength(POST_PARAMS.COUNT);
    expect(params[POST_PARAMS.CAMERA]).toBeCloseTo(NEAR);
    expect(params[POST_PARAMS.CAMERA + 1]).toBeCloseTo(FAR);
    expect(params[POST_PARAMS.AO]).toBeCloseTo(0.5);
    expect(params[POST_PARAMS.AO + 1]).toBeCloseTo(2);
    expect(Array.from(params.subarray(POST_PARAMS.INV_PROJECTION, POST_PARAMS.CAMERA_WORLD))).toEqual(
      Array.from(new Float32Array(camera.projectionMatrixInverse.elements)),
    );
    // efeitos sem opção vão zerados (o host pula o pass)
    expect(params[POST_PARAMS.FOG_COLOR + 3]).toBe(0);
    expect(params[POST_PARAMS.SHAFTS]).toBe(0);
    // ajuste ao vivo entra no quadro seguinte
    fx.setAO({ intensity: 0 });
    fx.render();
    expect((sink.mock.calls[1] as [unknown, unknown, Float32Array])[2][POST_PARAMS.AO]).toBe(0);
  });

  it('raios: o teto da luminância vai no quarto float da cor; sem a opção é 0 (SPEC-0803)', () => {
    const { sink } = stubHost();
    const fx = new PostFX(nativeRenderer() as never, engineScene as never, camera, {
      sunShafts: { source: new THREE.DirectionalLight() },
    });
    const teto = (call: number): number =>
      (sink.mock.calls[call] as [unknown, unknown, Float32Array])[2][POST_PARAMS.SHAFTS_COLOR + 3];
    fx.render();
    expect(teto(0)).toBe(0);
    fx.setSunShafts({ maxLuminance: 4 });
    fx.render();
    expect(teto(1)).toBe(4);
    // negativo ou não finito = sem teto
    fx.setSunShafts({ maxLuminance: -1 });
    fx.render();
    expect(teto(2)).toBe(0);
    fx.setSunShafts({ maxLuminance: Number.NaN });
    fx.render();
    expect(teto(3)).toBe(0);
  });

  it('backend sem a RT: cai no render direto, sem chamar o host', () => {
    const { sink } = stubHost();
    const r = nativeRenderer();
    r.renderSceneHDRFrame.mockReturnValue(null as never);
    new PostFX(r as never, engineScene as never, camera, { ao: {} }).render();
    expect(sink).not.toHaveBeenCalled();
    expect(r.render).toHaveBeenCalledTimes(1);
  });

  it('setExposure no host reenvia a config só quando o valor muda', () => {
    const { bloom } = stubHost();
    const fx = new PostFX(nativeRenderer() as never, engineScene as never, camera, { exposure: 1 });
    expect(bloom).toHaveBeenCalledTimes(1);
    fx.setExposure(1);
    expect(bloom).toHaveBeenCalledTimes(1);
    fx.setExposure(0.4);
    expect(bloom).toHaveBeenCalledTimes(2);
    expect(bloom.mock.calls[1][0]).toMatchObject({ exposure: 0.4 });
  });

  it('setExposure no navegador vai ao toneMappingExposure', () => {
    const r = nativeRenderer();
    const fx = new PostFX(r as never, engineScene as never, camera);
    fx.setExposure(0.25);
    expect(r.threeRenderer.toneMappingExposure).toBe(0.25);
  });

  it('set* sem o efeito no construtor não cria o efeito', () => {
    const { sink } = stubHost();
    const fx = new PostFX(nativeRenderer() as never, engineScene as never, camera);
    fx.setAO({ intensity: 1 });
    fx.setHeightFog({ density: 1 });
    fx.render();
    expect(sink.mock.calls).toEqual([['cor']]);
  });
});
