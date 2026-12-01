/**
 * SPEC-0810 — água Gerstner na sombra nativa (lado JS): a malha da água sai com `FLAG_WATER` no lugar de
 * `FLAG_POSITION_NODE`; o sync não chama a ponte sem água no espelho, manda os parâmetros só quando mudam e apaga o
 * nó que deixa de ser água; e o WGSL colado no C++ é o texto da fonte única.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { BoxGeometry, InstancedMesh, Mesh, MeshStandardMaterial, PlaneGeometry, type Object3D } from 'three';
import { FLAG_POSITION_NODE, FLAG_WATER, flagsDoNo } from '../../src/core/sceneMirror/mirrorLayout.js';
import { ShadowWaterSync } from '../../src/render/ShadowWaterSync.js';
import { WATER_GERSTNER_WGSL, WATER_HASH_WGSL } from '../../src/render/native/models/waterSurfaceWgsl.js';
import { createWaterSurfaceMaterial } from '../../src/scene/WaterSurfaceMaterial.js';

type Chamada = [string, ...number[]];
const WAVE_HEIGHT = 0.7;

function ponteFalsa(): Chamada[] {
  const chamadas: Chamada[] = [];
  (globalThis as Record<string, unknown>)['__cortexShadowWater'] = {
    set: (...a: number[]) => (chamadas.push(['set', ...a]), true),
    erase: (no: number) => void chamadas.push(['erase', no]),
    time: (t: number) => void chamadas.push(['time', t]),
  };
  return chamadas;
}

function espelhoDe(nos: Object3D[], marcados: Object3D[] = nos, generation = 1) {
  return {
    waterFlagNodes: new Set<Object3D>(marcados),
    nodeIndex: (o: Object3D) => { const i = nos.indexOf(o); return i < 0 ? undefined : i; },
    generation,
  };
}

const sets = (c: Chamada[]): Chamada[] => c.filter((x) => x[0] === 'set');

afterEach(() => {
  delete (globalThis as Record<string, unknown>)['__cortexShadowWater'];
});

describe('água Gerstner na sombra nativa — lado JS (SPEC-0810)', () => {
  it('flag: a malha da água vira FLAG_WATER; outro positionNode segue FLAG_POSITION_NODE', () => {
    const agua = flagsDoNo(new Mesh(new PlaneGeometry(), createWaterSurfaceMaterial().material) as never, true);
    expect(agua & FLAG_WATER).toBe(FLAG_WATER);
    expect(agua & FLAG_POSITION_NODE).toBe(0);
    const outro = new MeshStandardMaterial();
    (outro as unknown as { positionNode: unknown }).positionNode = { isNode: true };
    const comum = flagsDoNo(new Mesh(new BoxGeometry(), outro) as never, true);
    expect(comum & FLAG_POSITION_NODE).toBe(FLAG_POSITION_NODE);
    expect(comum & FLAG_WATER).toBe(0);
    // instanciada também leva a flag: o gate do host é quem a exclui (a variante da água é de malha comum)
    const instanciada = flagsDoNo(new InstancedMesh(new PlaneGeometry(), createWaterSurfaceMaterial().material, 2) as never, true);
    expect(instanciada & FLAG_WATER).toBe(FLAG_WATER);
  });

  it('sem água no espelho, nenhuma chamada à ponte', () => {
    const chamadas = ponteFalsa();
    new ShadowWaterSync().sync(espelhoDe([new Mesh(new BoxGeometry(), new MeshStandardMaterial())], []));
    expect(chamadas).toEqual([]);
  });

  it('manda tempo e as 10 entradas uma vez, e de novo só quando mudam', () => {
    const chamadas = ponteFalsa();
    const surface = createWaterSurfaceMaterial({ waveHeight: WAVE_HEIGHT, windDirection: [0, 1] });
    const rio = new Mesh(new PlaneGeometry(), surface.material);
    const sync = new ShadowWaterSync();
    const espelho = espelhoDe([new Mesh(), rio]);
    sync.sync(espelho);
    expect(chamadas[0]![0]).toBe('time');
    const [primeiro] = sets(chamadas);
    expect(primeiro!.slice(0, 2)).toEqual(['set', 1]);
    expect(primeiro![4]).toBeCloseTo(WAVE_HEIGHT);
    expect(primeiro!.slice(10)).toEqual([surface.rows.wind.value.x, surface.rows.wind.value.y]);
    sync.sync(espelho);
    expect(sets(chamadas)).toHaveLength(1);
    surface.rows.waves.value.z = 2;
    sync.sync(espelho);
    expect(sets(chamadas)).toHaveLength(2);
    // espelho novo: o host esqueceu tudo, então manda de novo
    sync.sync(espelhoDe([new Mesh(), rio], [rio], 2));
    expect(sets(chamadas)).toHaveLength(3);
  });

  it('apaga o nó que deixa de ser água', () => {
    const chamadas = ponteFalsa();
    const rio = new Mesh(new PlaneGeometry(), createWaterSurfaceMaterial().material);
    const sync = new ShadowWaterSync();
    const espelho = espelhoDe([rio]);
    sync.sync(espelho);
    rio.material = new MeshStandardMaterial();
    sync.sync(espelho);
    expect(chamadas.at(-1)).toEqual(['erase', 0]);
  });

  it('o WGSL da sombra no C++ é a cópia literal do waterHash e do waterGerstner da fonte única', () => {
    const header = readFileSync('native/src/render/shadow_pass_shaders.h', 'utf8');
    expect(header).toContain(WATER_HASH_WGSL);
    expect(header).toContain(WATER_GERSTNER_WGSL);
  });
});
