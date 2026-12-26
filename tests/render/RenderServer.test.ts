import { describe, it, expect } from 'vitest';
import { Mesh, MeshLambertMaterial, BoxGeometry, Object3D, InstancedMesh } from 'three';
import {
  CheckResult,
  RenderServer,
  buildServerInstance,
  renderServerRequested,
  type NativeEntry,
  type ServerAccess,
  type ServerRecording,
  type ServerRendererLike,
} from '../../src/render/RenderServer.js';

const VERTICES = 36;
/** One shader state for every fake recording (same material type, like the three). */
const STATE = {};

function recording(object: Mesh | InstancedMesh, opts: { instances?: number } = {}): ServerRecording {
  const ro = {
    object,
    geometry: object.geometry,
    camera: null as unknown,
    getNodeBuilderState: () => STATE,
    getBindings: () => [{ id: 'shared' }, { id: 'own' }],
    getDrawParameters: () => ({ vertexCount: VERTICES, firstVertex: 0, instanceCount: opts.instances ?? 1 }),
  };
  return { ro, material: object.material, clipping: null, lights: 'L', envKey: 'E', contextNodeVersion: 0 };
}

interface Batch {
  recipeOf(ro: object): { id: number; grupos: unknown[]; compartilhados: number[] } | undefined;
  emitCommands(pass: unknown, data: unknown, cmds: Int32Array, n: number): void;
  recapture(ro: object): { id: number; grupos: unknown[]; compartilhados: number[] } | undefined;
  /** What a re-record reads as the shared group now. */
  liveShared: string;
  emitted: number[][];
}

function batch(withRecipe = true): Batch {
  const b: Batch = {
    emitted: [],
    liveShared: 'G-shared',
    recapture: () => ({ id: 10, grupos: [b.liveShared, 'G-own'], compartilhados: [0] }),
    recipeOf: () => (withRecipe ? { id: 9, grupos: ['G-shared', 'G-own'], compartilhados: [0] } : undefined),
    emitCommands: (_p, _d, cmds, n) => void b.emitted.push(Array.from(cmds.subarray(0, n * 4))),
  };
  return b;
}

function setup(check: CheckResult = CheckResult.Clean) {
  const b = batch();
  const recs = new Map<object, ServerRecording>();
  const log: string[] = [];
  const access: ServerAccess = {
    recordingOf: (o) => recs.get(o),
    disposed: () => false,
    check: () => check,
    prepareCall: () => void log.push('prepare'),
    envKey: () => 'E',
    applyMoved: () => (log.push('moved'), true),
    batch: b as never,
  };
  const context = {};
  const renderer: ServerRendererLike & { log: string[] } = {
    log,
    _currentRenderContext: context,
    info: { calls: 1, render: { drawCalls: 0, triangles: 0 } },
    contextNode: { version: 0 },
    backend: {
      get: (o: unknown) => ((o as { id?: string })?.id === 'shared' ? { group: 'G-shared' } : { currentPass: 'P' }),
      finishRender: () => void log.push('finish'),
    },
    _currentRenderObjectFunction: (o: unknown) => void log.push(`three:${(o as Object3D).name}`),
    _renderObjects(list) {
      for (const item of list) this._currentRenderObjectFunction!(item.object);
    },
    // Like the three: the transparent list goes through _renderObjects.
    _renderTransparents(...args: unknown[]) {
      log.push('transparents');
      this._renderObjects!((args[0] ?? []) as never, args[2], args[3], args[4]);
    },
  };
  const server = new RenderServer(access);
  server.install(renderer);
  const add = (name: string) => {
    const m = new Mesh(new BoxGeometry(), new MeshLambertMaterial());
    m.name = name;
    recs.set(m, recording(m));
    return m;
  };
  return { server, renderer, b, recs, add, log };
}

describe('RenderServer — eligibility', () => {
  it('takes a plain opaque mesh and refuses each exception', () => {
    const b = batch() as never;
    const ok = new Mesh(new BoxGeometry(), new MeshLambertMaterial());
    expect(buildServerInstance(recording(ok), b)).toMatchObject({ count: VERTICES, triangles: VERTICES / 3 });

    const refuse = (mutate: (m: Mesh) => void) => {
      const m = new Mesh(new BoxGeometry(), new MeshLambertMaterial());
      mutate(m);
      return buildServerInstance(recording(m), b);
    };
    expect(refuse((m) => ((m.material as MeshLambertMaterial).transparent = true))).toBeNull();
    expect(refuse((m) => ((m.material as MeshLambertMaterial).depthWrite = false))).toBeNull();
    expect(refuse((m) => ((m.material as MeshLambertMaterial).polygonOffset = true))).toBeNull();
    expect(refuse((m) => ((m.material as MeshLambertMaterial).colorWrite = false))).toBeNull();
    expect(refuse((m) => (m.onBeforeRender = () => undefined))).toBeNull();
    const inst = new InstancedMesh(new BoxGeometry(), new MeshLambertMaterial(), 2);
    expect(buildServerInstance(recording(inst), b)).toBeNull();
    expect(buildServerInstance(recording(ok, { instances: 2 }), b)).toBeNull();
    expect(buildServerInstance(recording(ok), batch(false) as never)).toBeNull();
  });
});

/** A three render item with the `painterSortStable` key. */
function item(object: Object3D, z: number) {
  return { object, z, id: object.id, renderOrder: object.renderOrder, groupOrder: 0 };
}

describe('RenderServer — offer and emission', () => {
  it('interleaves with the three by the sort key, so coplanar depth ties resolve like the three', () => {
    const { server, renderer, b, add, log } = setup();
    const list = { opaque: [] as unknown[] };
    server.beginProjection(renderer, list);
    const near = add('near');
    const far = add('far');
    server.offer(far, far.material, far.geometry, null, 9);
    server.offer(near, near.material, near.geometry, null, 1);
    const mid = new Mesh();
    mid.name = 'mid';
    new Object3D().add(mid);
    list.opaque = [item(mid, 5)];
    renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    expect(log).toEqual(['prepare', 'three:mid']);
    // near (z 1) before mid (z 5), far (z 9) after: two runs, three in between.
    expect(b.emitted).toEqual([[9, VERTICES, 1, 0], [9, VERTICES, 1, 0]]);
    expect(server.stats.drawn).toBe(2);
    expect(server.stats.emissions).toBe(1);
  });

  it('emits after the background and renderOrder < 0, before the other opaque items, in one block', () => {
    const { server, renderer, b, add, log } = setup();
    const renderList = { opaque: [] as unknown[] };
    server.beginProjection(renderer, renderList);
    const a = add('a');
    const c = add('c');
    expect(server.offer(a, a.material, a.geometry, null, 1)).toBe(true);
    expect(server.offer(c, c.material, c.geometry, null, 2)).toBe(true);
    const offScene = new Mesh(); // background: not in the scene graph
    offScene.name = 'bg';
    const sky = new Mesh();
    sky.name = 'sky';
    sky.renderOrder = -1;
    new Object3D().add(sky);
    const other = new Mesh();
    other.name = 'other';
    new Object3D().add(other);
    renderList.opaque = [item(offScene, 0), item(sky, 0), item(other, 5)];
    renderer._renderObjects!(renderList.opaque as never, 'cam', 'scene', 'L');
    // Prepared at the first emission check (once per list), emitted only before `other`.
    expect(log).toEqual(['three:bg', 'prepare', 'three:sky', 'three:other']);
    expect(b.emitted).toEqual([[9, VERTICES, 1, 0, 9, VERTICES, 1, 0]]);
    expect(renderer.info!.render).toEqual({ drawCalls: 2, triangles: (2 * VERTICES) / 3 });
    expect(server.stats.drawn).toBe(2);
  });

  it('without opaque items of the three, emits before the transparents; and refuses dirty', () => {
    const dirty = setup(CheckResult.Dirty);
    const d = dirty.add('d');
    dirty.server.beginProjection(dirty.renderer, { opaque: [] });
    expect(dirty.server.offer(d, d.material, d.geometry, null, 1)).toBe(false);
    expect(dirty.server.stats.refused).toBe(1);

    const { server, renderer, b, add, log } = setup();
    const a = add('a');
    server.beginProjection(renderer, { opaque: [] });
    server.offer(a, a.material, a.geometry, null, 1);
    renderer._renderTransparents!([], [], 'cam', 'scene', 'L');
    expect(log).toEqual(['prepare', 'transparents']);
    expect(b.emitted.length).toBe(1);
  });

  it('a moved instance gets the transform plan; changed lights go back to the three', () => {
    const moved = setup(CheckResult.Moved);
    const m = moved.add('m');
    const list = { opaque: [] as unknown[] };
    moved.server.beginProjection(moved.renderer, list);
    moved.server.offer(m, m.material, m.geometry, null, 1);
    moved.renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    expect(moved.log).toEqual(['prepare', 'moved']);
    expect(moved.server.stats.moved).toBe(1);

    const { server, renderer, b, add, recs, log } = setup();
    const x = add('x');
    recs.get(x)!.lights = 'other lights';
    const l2 = { opaque: [] as unknown[] };
    server.beginProjection(renderer, l2);
    server.offer(x, x.material, x.geometry, null, 1);
    renderer._renderObjects!(l2.opaque as never, 'cam', 'scene', 'L');
    expect(log).toEqual(['three:x']);
    expect(b.emitted).toEqual([]);
    expect(server.stats.fallback).toBe(1);
  });

  it('a recreated shared group re-records the recipe; still stale goes back to the three', () => {
    const { server, renderer, b, add, log } = setup();
    renderer.backend!.get = (o: unknown) => ((o as { id?: string })?.id === 'shared' ? { group: 'NEW' } : { currentPass: 'P' });
    const a = add('a');
    const list = { opaque: [] as unknown[] };
    server.beginProjection(renderer, list);
    server.offer(a, a.material, a.geometry, null, 1);
    renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    expect(log).toEqual(['prepare', 'three:a']); // the re-record still reads the old group
    expect(b.emitted).toEqual([]);

    b.liveShared = 'NEW';
    server.beginProjection(renderer, list);
    server.offer(a, a.material, a.geometry, null, 1);
    renderer.info!.calls = 2;
    renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    expect(b.emitted).toEqual([[10, VERTICES, 1, 0]]);
    expect(server.stats.recaptured).toBe(1);
  });

  it('drops a list projected without a render, and another render does not emit it', () => {
    const { server, renderer, b, add } = setup();
    const a = add('a');
    server.beginProjection(renderer, { opaque: [] });
    server.offer(a, a.material, a.geometry, null, 1);
    renderer._currentRenderContext = {}; // another render: not the owner
    renderer._renderTransparents!([], [], 'cam', 'scene', 'L');
    expect(b.emitted).toEqual([]);
    server.beginProjection(renderer, { opaque: [] });
    expect(server.stats.dropped).toBe(1);
  });
});

describe('RenderServer — default', () => {
  it('is on by default (only the native host installs the path); ?renderServer=0 turns it off', () => {
    const g = globalThis as { location?: { search: string } };
    const before = g.location;
    try {
      g.location = { search: '' };
      expect(renderServerRequested()).toBe(true);
      g.location = { search: '?renderServer=0' };
      expect(renderServerRequested()).toBe(false);
    } finally {
      g.location = before;
    }
  });
});

describe('RenderServer — native entries (ADR-0465, R1.1)', () => {
  it('asks the native renderer first and sorts its entries with the RS1 ones and the three', () => {
    const { server, renderer, b, add, log } = setup();
    const taken = new Set<object>();
    const frames: unknown[] = [];
    server.attachNative({
      beginFrame: (camera) => void frames.push(camera),
      take: (o) => (taken.has(o) ? { count: 6, first: 0, triangles: 2 } : null),
      recipeFor: (entry) => (entry.count === 6 ? 42 : -1),
    });
    const list = { opaque: [] as unknown[] };
    server.beginProjection(renderer, list, 'cam', 'scene');
    expect(frames).toEqual(['cam']);
    const nativeNear = add('nativeNear');
    taken.add(nativeNear);
    const rsFar = add('rsFar');
    expect(server.offer(nativeNear, nativeNear.material, nativeNear.geometry, null, 1)).toBe(true);
    expect(server.offer(rsFar, rsFar.material, rsFar.geometry, null, 9)).toBe(true);
    const mid = new Mesh();
    mid.name = 'mid';
    new Object3D().add(mid);
    list.opaque = [item(mid, 5)];
    renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    // native (z 1) → three (z 5) → RS1 (z 9); the native entry did not touch the b.1 state.
    expect(b.emitted).toEqual([[42, 6, 1, 0], [9, VERTICES, 1, 0]]);
    expect(log).toEqual(['prepare', 'three:mid']);
  });

  it('a native entry without a recipe for the target is drawn by the three at its place', () => {
    const { server, renderer, b, add, log } = setup();
    server.attachNative({ beginFrame: () => undefined, take: () => ({ count: 3, first: 0, triangles: 1 }), recipeFor: () => -1 });
    const list = { opaque: [] as unknown[] };
    server.beginProjection(renderer, list, 'cam', 'scene');
    const m = add('noRecipe');
    expect(server.offerNative(m, m.material, m.geometry, null, 2)).toBe(true);
    renderer._renderTransparents!(null, null, 'cam', 'scene', 'L');
    expect(b.emitted).toEqual([]);
    expect(log).toContain('three:noRecipe');
  });
});

describe('RenderServer — native transparents, renderOrder, passes (R1.4, SPEC-0555)', () => {
  /** A scene node of the three with a name (emission is only checked before scene nodes). */
  const node = (name: string, renderOrder = 0) => {
    const m = new Mesh();
    m.name = name;
    m.renderOrder = renderOrder;
    new Object3D().add(m);
    return m;
  };
  /** Native entries by object; the recipe id is the entry's `count` + 100 × pass. */
  const nativeSetup = (entries: Map<object, NativeEntry>) => {
    const s = setup();
    s.server.attachNative({
      beginFrame: () => undefined,
      take: (o) => entries.get(o) ?? null,
      recipeFor: (entry, _ctx, pass = 0) => entry.count + 100 * pass,
    });
    return s;
  };

  it('emits transparent entries inside the three transparent list by reversePainterSortStable (ties by id)', () => {
    const entries = new Map<object, NativeEntry>();
    const { server, renderer, b, log } = nativeSetup(entries);
    const opaqueItem = node('mid');
    const transparentItem = node('glass'); // created before tie: lower id
    const a = node('a');
    const near = node('near');
    const far = node('far');
    const tie = node('tie');
    entries.set(a, { count: 1, first: 0, triangles: 0 });
    entries.set(near, { count: 2, first: 0, triangles: 0, transparent: true });
    entries.set(far, { count: 3, first: 0, triangles: 0, transparent: true });
    entries.set(tie, { count: 4, first: 0, triangles: 0, transparent: true });
    const list = { opaque: [item(opaqueItem, 5)], transparent: [item(transparentItem, 5)] };
    server.beginProjection(renderer, list, 'cam', 'scene');
    server.offerNative(a, a.material, a.geometry, null, 3);
    server.offerNative(near, near.material, near.geometry, null, 2);
    server.offerNative(far, far.material, far.geometry, null, 8);
    server.offerNative(tie, tie.material, tie.geometry, null, 5);
    renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    // The opaque list emits only the opaque entry: the transparents wait for the three's.
    expect(b.emitted).toEqual([[1, 1, 1, 0]]);
    renderer._renderTransparents!(list.transparent, [], 'cam', 'scene', 'L');
    // far (z 8) before glass (z 5); tie (z 5, higher id) after glass; near (z 2) last.
    expect(b.emitted).toEqual([[1, 1, 1, 0], [3, 3, 1, 0], [4, 4, 1, 0, 2, 2, 1, 0]]);
    expect(log).toEqual(['three:mid', 'transparents', 'three:glass']);
    expect(server.stats.emissions).toBe(1);
  });

  it('sorts by renderOrder first, and finishRender emits the transparents when the three has none', () => {
    const entries = new Map<object, NativeEntry>();
    const { server, renderer, b, log } = nativeSetup(entries);
    const three = node('three');
    const late = node('late', 1);
    const glass = node('glass');
    entries.set(late, { count: 5, first: 0, triangles: 0 });
    entries.set(glass, { count: 6, first: 0, triangles: 0, transparent: true });
    const list = { opaque: [item(three, 5)], transparent: [] as unknown[] };
    server.beginProjection(renderer, list, 'cam', 'scene');
    server.offerNative(late, late.material, late.geometry, null, 1);
    server.offerNative(glass, glass.material, glass.geometry, null, 1);
    renderer._renderObjects!(list.opaque as never, 'cam', 'scene', 'L');
    // renderOrder 1 sorts after the three's renderOrder 0 item despite the lower z.
    expect(log).toEqual(['three:three']);
    expect(b.emitted).toEqual([[5, 5, 1, 0]]);
    renderer.backend!.finishRender!(renderer._currentRenderContext);
    expect(b.emitted).toEqual([[5, 5, 1, 0], [6, 6, 1, 0]]);
  });

  it('draws everything in finishRender when the three has no item at all (SPEC-0827)', () => {
    const entries = new Map<object, NativeEntry>();
    const { server, renderer, b } = nativeSetup(entries);
    const solid = node('solid');
    const glass = node('glass');
    entries.set(solid, { count: 5, first: 0, triangles: 0 });
    entries.set(glass, { count: 6, first: 0, triangles: 0, transparent: true });
    const list = { opaque: [] as unknown[], transparent: [] as unknown[], lightsNode: 'L' };
    // two frames: the second must not depend on leftovers of the first
    for (let frame = 1; frame <= 2; frame++) {
      server.beginProjection(renderer, list, 'cam', 'scene');
      server.offerNative(glass, glass.material, glass.geometry, null, 1);
      server.offerNative(solid, solid.material, solid.geometry, null, 2);
      renderer.backend!.finishRender!(renderer._currentRenderContext);
      expect(b.emitted.flat()).toEqual(Array.from({ length: frame }, () => [5, 5, 1, 0, 6, 6, 1, 0]).flat());
      expect(server.stats).toMatchObject({ emissions: frame, dropped: 0 });
    }
  });

  it('captures the scene copy before an entry that reads it, in a new run (SPEC-0812)', () => {
    const entries = new Map<object, NativeEntry>();
    const s = setup();
    const captured: number[] = [];
    s.server.attachNative({
      beginFrame: () => undefined,
      take: (o) => entries.get(o) ?? null,
      recipeFor: (entry) => entry.count,
      captureScene: (r) => void captured.push(r === s.renderer ? s.b.emitted.length : -1),
    });
    const far = node('far');
    const water = node('water');
    const near = node('near');
    entries.set(far, { count: 2, first: 0, triangles: 0, transparent: true });
    entries.set(water, { count: 3, first: 0, triangles: 0, transparent: true, sceneCopy: true });
    entries.set(near, { count: 4, first: 0, triangles: 0, transparent: true });
    s.server.beginProjection(s.renderer, { opaque: [] as unknown[] }, 'cam', 'scene');
    s.server.offerNative(far, far.material, far.geometry, null, 9);
    s.server.offerNative(water, water.material, water.geometry, null, 5);
    s.server.offerNative(near, near.material, near.geometry, null, 1);
    s.renderer._renderTransparents!([], [], 'cam', 'scene', 'L');
    s.renderer.backend!.finishRender!(s.renderer._currentRenderContext);
    // far drawn, then the copy (one run emitted so far), then water and near in the pass the copy reopened
    expect(captured).toEqual([1]);
    expect(s.b.emitted).toEqual([[2, 2, 1, 0], [3, 3, 1, 0, 4, 4, 1, 0]]);
  });

  it('records one command per pass with the instance count, and skips an empty entry without the three', () => {
    const entries = new Map<object, NativeEntry>();
    const { server, renderer, b, log } = nativeSetup(entries);
    const double = node('double');
    const empty = node('empty');
    entries.set(double, { count: 7, first: 2, triangles: 1, instances: 3, passes: 2 });
    entries.set(empty, { count: 8, first: 0, triangles: 0, instances: 0 });
    const list = { opaque: [] as unknown[] };
    server.beginProjection(renderer, list, 'cam', 'scene');
    server.offerNative(double, double.material, double.geometry, null, 1);
    server.offerNative(empty, empty.material, empty.geometry, null, 2);
    renderer._renderTransparents!([], [], 'cam', 'scene', 'L');
    expect(b.emitted).toEqual([[7, 7, 3, 2, 107, 7, 3, 2]]);
    expect(log).not.toContain('three:empty');
    expect(renderer.info!.render).toEqual({ drawCalls: 2, triangles: 6 });
  });
});
