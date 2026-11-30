/**
 * SPEC-0781 — campos do ajuste PBR na seção Shader (preset `standard`): vazio =
 * ausente, grava em `data.material[id]` e aplica ao vivo.
 */
import { describe, it, expect, vi } from 'vitest';
import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { createMaterialApi } from '../../src/editor/authoring/MaterialAuthoring.js';
import { createObjectRegistry, describeInspector } from '../../src/editor/EditorModel.js';
import type { MaterialConfig } from '../../src/scene/Materials.js';
import type { EditorAuthoringContext } from '../../src/editor/authoring/AuthoringContext.js';

interface Setup {
  mesh: Mesh;
  orig: MeshStandardMaterial;
  store: Record<string, MaterialConfig>;
  field: (k: string) => string;
  run: (k: string, v: string) => void;
}

function setup(): Setup {
  const store: Record<string, MaterialConfig> = {};
  const ctx = { record: () => store, persist: vi.fn() } as unknown as EditorAuthoringContext;
  const orig = new MeshStandardMaterial({ roughness: 0.5 });
  const mesh = new Mesh(new BoxGeometry(), orig);
  mesh.name = 'carro';
  const reg = createObjectRegistry();
  const materialApi = createMaterialApi(ctx);
  const id = reg.idOf(mesh);
  const run = (key: string, value: string): void => {
    void describeInspector(mesh, { materialApi }, reg).handlers.get(`${id}:matPbr_${key}`)!(value);
  };
  return {
    mesh, orig, store, run,
    field: (k) => {
      const { model } = describeInspector(mesh, { materialApi }, reg);
      const f = model.sections.flatMap((s) => s.fields).find((x) => x.id === `${id}:matPbr_${k}`);
      return f && f.kind === 'text' ? f.value : 'missing';
    },
  };
}

describe('Inspector: ajuste PBR do preset standard (SPEC-0781)', () => {
  it('mostra os 6 campos vazios por padrão', () => {
    const { field } = setup();
    for (const k of ['roughness', 'metalness', 'normalScale', 'envMapIntensity', 'aoMapIntensity', 'anisotropy']) expect(field(k)).toBe('');
  });

  it('grava no overlay, aplica ao vivo; vazio remove o campo e desfaz', () => {
    const s = setup();
    s.run('roughness', '2');
    expect(s.store['carro']).toEqual({ type: 'standard', roughness: 2 });
    expect((s.mesh.material as MeshStandardMaterial).roughness).toBe(1);
    s.run('anisotropy', '4.4');
    expect(s.store['carro']).toEqual({ type: 'standard', roughness: 2, anisotropy: 4 });
    expect(s.field('roughness')).toBe('2');
    s.run('roughness', '');
    s.run('anisotropy', '');
    expect(s.store['carro']).toBeUndefined();
    expect(s.mesh.material).toBe(s.orig);
  });

  it('texto inválido é ignorado', () => {
    const s = setup();
    s.run('metalness', 'abc');
    expect(s.store['carro']).toBeUndefined();
  });
});
