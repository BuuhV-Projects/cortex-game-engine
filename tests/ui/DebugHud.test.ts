/**
 * HUD de métricas do modo debug (export --debug): FPS/frame ms medidos por
 * janela, CPU/MEM/GPU vindos do shim nativo (`__cortexPerfStats`) quando
 * existe, fallback de heap do browser, e gate de ativação (define do bundle ou
 * `?cortexHud=1`).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { DebugHud, debugHudRequested } from '../../src/ui/DebugHud.js';
import { FrameProfiler } from '../../src/core/FrameProfiler.js';
import { UiLayer } from '../../src/ui/runtime/UiLayer.js';
import type { UiBackend } from '../../src/ui/runtime/UiBackend.js';
import type { UiLabel, UiWidget } from '../../src/ui/runtime/widgets.js';

// UiLayer mínimo: os widgets são só dados; o backend não é necessário no teste.
function fakeUi(): { ui: UiLayer; labels: UiLabel[] } {
  const labels: UiLabel[] = [];
  const ui = {
    add<T>(w: T): T {
      if ((w as { text?: unknown }).text !== undefined) labels.push(w as unknown as UiLabel);
      return w;
    },
  } as unknown as UiLayer;
  return { ui, labels };
}

const G = globalThis as { __cortexDebugHud?: unknown; __cortexPerfStats?: unknown };

afterEach(() => {
  delete G.__cortexDebugHud;
  delete G.__cortexPerfStats;
});

describe('debugHudRequested', () => {
  it('desligado por default; liga com o global do bundle --debug', () => {
    expect(debugHudRequested()).toBe(false);
    G.__cortexDebugHud = true;
    expect(debugHudRequested()).toBe(true);
  });
});

describe('DebugHud', () => {
  it('acumula uma janela de ~500ms e publica FPS + pior frame', () => {
    const { ui, labels } = fakeUi();
    const hud = new DebugHud(ui);
    expect(labels).toHaveLength(7); // fps, cpu, mem, gpu, prof, napi + coordenadas (SPEC-0816)
    for (let i = 0; i < 29; i++) hud.frame(16.7);
    expect(labels[0]!.text).toBe('…'); // janela ainda aberta (484 ms)
    hud.frame(33.4); // fecha a janela com um frame pior
    expect(labels[0]!.text).toContain('FPS 58'); // 517ms/30 frames ≈ 17.2ms
    expect(labels[0]!.text).toContain('pior 33ms');
  });

  it('usa o shim nativo __cortexPerfStats quando existe (CPU/MEM/GPU)', () => {
    G.__cortexPerfStats = () => ({ cpuPercent: 42.4, memMB: 512.6, gpuMemMB: 300.2 });
    const { ui, labels } = fakeUi();
    const hud = new DebugHud(ui, () => ({ render: { drawCalls: 15, triangles: 120_000 } }));
    for (let i = 0; i < 40; i++) hud.frame(16.7);
    expect(labels[1]!.text).toContain('CPU 42%');
    expect(labels[2]!.text).toContain('MEM 513 MB');
    expect(labels[3]!.text).toContain('GPU 300 MB');
    expect(labels[3]!.text).toContain('15 draws');
    expect(labels[3]!.text).toContain('120k tris');
  });

  it('sem shim: CPU indisponível e GPU só com draws (não quebra)', () => {
    const { ui, labels } = fakeUi();
    const hud = new DebugHud(ui);
    for (let i = 0; i < 40; i++) hud.frame(16.7);
    expect(labels[1]!.text).toBe('CPU —');
    expect(labels[3]!.text).toContain('GPU —');
    // prof/napi (SPEC-0134): sem profiler nem shim NAPI, mostram '—' sem quebrar.
    expect(labels[4]!.text).toBe('prof —');
    expect(labels[5]!.text).toBe('NAPI —');
  });

  it('mostra o breakdown do profiler (render/world/ui) quando injetado', () => {
    const { ui, labels } = fakeUi();
    let t = 0;
    const profiler = new FrameProfiler({ enabled: true, now: () => t });
    profiler.begin('world'); t += 3; profiler.end('world');
    profiler.begin('render'); t += 16; profiler.end('render');
    profiler.begin('ui'); t += 1; profiler.end('ui');
    profiler.commitFrame();

    const hud = new DebugHud(ui, undefined, profiler);
    for (let i = 0; i < 40; i++) hud.frame(16.7);
    const prof = labels[4]!.text;
    expect(prof).toContain('rnd 16.0');
    expect(prof).toContain('wld 3.0');
    expect(prof).toContain('ui 1.0');
  });

  it('mostra a linha NAPI a partir do shim __cortexNapiStats', () => {
    (globalThis as { __cortexNapiStats?: unknown }).__cortexNapiStats = () => ({
      setPipeline: 12, setBindGroup: 90, setVertexBuffer: 45, setIndexBuffer: 40,
      draw: 5, drawIndexed: 300, writeBuffer: 20, submit: 2,
    });
    try {
      const { ui, labels } = fakeUi();
      const hud = new DebugHud(ui);
      for (let i = 0; i < 40; i++) hud.frame(16.7);
      const napi = labels[5]!.text;
      expect(napi).toContain('draw 305'); // draw + drawIndexed
      expect(napi).toContain('bind 90');
      expect(napi).toContain('pipe 12');
      expect(napi).toContain('wb 20');
    } finally {
      delete (globalThis as { __cortexNapiStats?: unknown }).__cortexNapiStats;
    }
  });
});

describe('DebugHud sobrevive à troca de fase (Game.reset → ui.clear)', () => {
  // Backend que só grava a última lista sincronizada (nº de widgets na tela).
  function recordingLayer(): { ui: UiLayer; onScreen: () => number } {
    let last: ReadonlyArray<UiWidget> = [];
    const backend: UiBackend = {
      sync: (widgets) => {
        last = widgets;
      },
      render: () => {},
      dispose: () => {},
    };
    const ui = new UiLayer(backend, () => ({ width: 1280, height: 720 }));
    return { ui, onScreen: () => last.length };
  }

  it('ui.clear() ORFANA os widgets do HUD; recriar o HUD os restaura', () => {
    const { ui, onScreen } = recordingLayer();

    // Fase 1: HUD montado → painel + 6 labels, mais o painel e o rótulo das coordenadas (SPEC-0816).
    new DebugHud(ui);
    ui.update(0);
    expect(onScreen()).toBe(9);

    // game.reset() limpa a UI (widgets do HUD junto): a tela fica vazia. Sem
    // recriar, o objeto DebugHud sobrevive segurando widgets órfãos e o HUD
    // some da 2ª fase em diante — foi o bug relatado no export com métricas.
    ui.clear();
    expect(onScreen()).toBe(0);

    // Correção do reset: recriar o HUD reancorra os widgets na mesma camada.
    new DebugHud(ui);
    ui.update(0);
    expect(onScreen()).toBe(9);
  });
});
