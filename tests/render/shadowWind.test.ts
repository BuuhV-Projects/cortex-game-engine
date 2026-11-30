/**
 * SPEC-0795 — vento na sombra nativa (lado JS): a flag do espelho troca `positionNode` por vento só no
 * `InstancedMesh` marcado, o sync não chama a ponte sem material com vento, manda os parâmetros só quando mudam e
 * apaga quem perde o vento (ou manda o "sem vento" a quem nasceu com `FLAG_WIND`); e o WGSL colado no C++ é o texto
 * que a fórmula única gera.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { BoxGeometry, InstancedMesh, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { FLAG_POSITION_NODE, FLAG_WIND, flagsDoNo } from '../../src/core/sceneMirror/mirrorLayout.js';
import { ShadowWindSync } from '../../src/render/ShadowWindSync.js';
import { SHADOW_WIND_INPUTS, WIND_MATERIAL_KEY, windScalarWgsl } from '../../src/render/native/windFormula.js';
import { Vegetation } from '../../src/scene/Vegetation.js';

const STRENGTH = 0.25;
type Chamada = [string, ...number[]];

function ponteFalsa(): Chamada[] {
  const chamadas: Chamada[] = [];
  (globalThis as Record<string, unknown>)['__cortexShadowWind'] = {
    set: (...a: number[]) => (chamadas.push(['set', ...a]), true),
    erase: (no: number) => void chamadas.push(['erase', no]),
    globals: (...a: number[]) => void chamadas.push(['globals', ...a]),
  };
  return chamadas;
}

function espelhoDe(nos: Object3D[], marcados: Object3D[] = []) {
  return {
    instancedNodes: new Map<Object3D, unknown>(nos.map((n) => [n, {}])),
    windFlagNodes: new Set<Object3D>(marcados),
    nodeIndex: (o: Object3D) => { const i = nos.indexOf(o); return i < 0 ? undefined : i; },
    generation: 1,
  };
}

function comPositionNode(material: MeshStandardMaterial): MeshStandardMaterial {
  (material as unknown as { positionNode: unknown }).positionNode = { isNode: true };
  return material;
}

afterEach(() => {
  delete (globalThis as Record<string, unknown>)['__cortexShadowWind'];
});

describe('vento na sombra nativa — lado JS (SPEC-0795)', () => {
  it('flag: vento instanciado vira FLAG_WIND; positionNode comum e vento fora de InstancedMesh seguem FLAG_POSITION_NODE', () => {
    const vento = comPositionNode(new MeshStandardMaterial());
    vento.userData[WIND_MATERIAL_KEY] = { strength: STRENGTH, flex: 2, yScale: 1, yOffset: 0 };
    const instanciado = flagsDoNo(new InstancedMesh(new BoxGeometry(), vento, 2) as never, true);
    expect(instanciado & FLAG_WIND).toBe(FLAG_WIND);
    expect(instanciado & FLAG_POSITION_NODE).toBe(0);
    const comum = flagsDoNo(new InstancedMesh(new BoxGeometry(), comPositionNode(new MeshStandardMaterial()), 2) as never, true);
    expect(comum & FLAG_POSITION_NODE).toBe(FLAG_POSITION_NODE);
    expect(comum & FLAG_WIND).toBe(0);
    const malha = flagsDoNo(new Mesh(new BoxGeometry(), vento) as never, true);
    expect(malha & FLAG_WIND).toBe(0);
    expect(malha & FLAG_POSITION_NODE).toBe(FLAG_POSITION_NODE);
  });

  it('sem material com vento, nenhuma chamada à ponte (mesmo com InstancedMesh no espelho)', () => {
    const chamadas = ponteFalsa();
    const sync = new ShadowWindSync();
    const veg = new Vegetation(new Mesh(new BoxGeometry(), new MeshStandardMaterial()));
    sync.sync(espelhoDe(veg.group.children));
    sync.sync(espelhoDe(veg.group.children));
    expect(chamadas).toEqual([]);
  });

  it('com vento: globais todo passe, parâmetros só na mudança; null apaga e o sync volta a ficar mudo', () => {
    const chamadas = ponteFalsa();
    const sync = new ShadowWindSync();
    const veg = new Vegetation(new Mesh(new BoxGeometry(1, 2, 1), new MeshStandardMaterial()));
    veg.setWind({ strength: STRENGTH });
    const espelho = espelhoDe(veg.group.children);
    sync.sync(espelho);
    expect(chamadas.map((c) => c[0])).toEqual(['globals', 'set']);
    expect(chamadas[1]!.slice(0, 3)).toEqual(['set', 0, STRENGTH]);
    sync.sync(espelho);
    expect(chamadas.map((c) => c[0])).toEqual(['globals', 'set', 'globals']);
    veg.setWind({ strength: 2 * STRENGTH });
    sync.sync(espelho);
    expect(chamadas.at(-1)!.slice(0, 3)).toEqual(['set', 0, 2 * STRENGTH]);
    veg.setWind(null);
    sync.sync(espelho);
    expect(chamadas.at(-1)).toEqual(['erase', 0]);
    const n = chamadas.length;
    sync.sync(espelho);
    expect(chamadas.length).toBe(n);
  });

  it('nasceu com FLAG_WIND e perdeu o vento: manda o "sem vento" (força 0, base 1) em vez de erase, uma vez só', () => {
    const chamadas = ponteFalsa();
    const sync = new ShadowWindSync();
    const veg = new Vegetation(new Mesh(new BoxGeometry(1, 2, 1), new MeshStandardMaterial()));
    veg.setWind({ strength: STRENGTH });
    const espelho = espelhoDe(veg.group.children, veg.group.children);
    sync.sync(espelho);
    veg.setWind(null);
    sync.sync(espelho);
    expect(chamadas.at(-1)).toEqual(['set', 0, 0, 1, 0, 1]);
    expect(chamadas.some((c) => c[0] === 'erase')).toBe(false);
    const n = chamadas.length;
    sync.sync(espelho);
    expect(chamadas.slice(n).map((c) => c[0])).toEqual(['globals']);
    veg.setWind({ strength: STRENGTH });
    sync.sync(espelho);
    expect(chamadas.at(-1)!.slice(0, 3)).toEqual(['set', 0, STRENGTH]);
    veg.dispose(); // libera o material com vento (a contagem é global)
  });

  it('marcado com FLAG_WIND mas sem vento antes do 1º passe: ainda recebe o "sem vento"', () => {
    const chamadas = ponteFalsa();
    const veg = new Vegetation(new Mesh(new BoxGeometry(), new MeshStandardMaterial()));
    new ShadowWindSync().sync(espelhoDe(veg.group.children, veg.group.children));
    expect(chamadas.map((c) => c[0])).toEqual(['globals', 'set']);
    expect(chamadas[1]!.slice(2)).toEqual([0, 1, 0, 1]);
  });

  it('nó com vento que sai do espelho é esquecido: sem vento vivo, o sync volta a ficar mudo', () => {
    const chamadas = ponteFalsa();
    const sync = new ShadowWindSync();
    const veg = new Vegetation(new Mesh(new BoxGeometry(1, 2, 1), new MeshStandardMaterial()));
    veg.setWind({ strength: STRENGTH });
    sync.sync(espelhoDe(veg.group.children));
    veg.setWind(null); // o material com vento some da contagem, mas o nó já tinha saído do espelho
    sync.sync(espelhoDe([]));
    const n = chamadas.length;
    sync.sync(espelhoDe([]));
    expect(chamadas.length).toBe(n);
  });

  it('o WGSL colado na sombra C++ é o texto da fórmula única', () => {
    const header = readFileSync('native/src/render/shadow_pass_shaders.h', 'utf8');
    expect(header).toContain(`  let amount = ${windScalarWgsl(SHADOW_WIND_INPUTS)};`);
    expect(header).toContain('  return vec3f(u.uv0.z * amount, 0.0, u.uv0.w * amount);');
  });
});
