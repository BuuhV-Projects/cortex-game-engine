import type { Object3D, Mesh } from 'three';
import { setMatte, clearMatte, isMatte } from '../scene/SceneAssets.js';
import type { MaterialConfig } from '../scene/Materials.js';
import type { HandlerMap, InspectorContext, InspectorField, InspectorSection } from './EditorModel.js';
import { firstMesh, type FieldIdFn } from './inspectorHelpers.js';
import { PBR_TUNING_FIELDS, type PbrTuning } from '../scene/pbrTuning.js';

/** Rótulos dos ajustes PBR (SPEC-0781); `×` = multiplica o original. */
const PBR_LABELS: Record<keyof PbrTuning, string> = {
  roughness: 'Rugosidade ×',
  metalness: 'Metal ×',
  normalScale: 'Relevo ×',
  envMapIntensity: 'Reflexo',
  aoMapIntensity: 'Oclusão',
  anisotropy: 'Anisotropia',
};
/** Campo vazio = ajuste ausente (material original). */
const PBR_PLACEHOLDER = 'original';
const MIN_ANISOTROPY = 1;

/** Normaliza o valor digitado como o schema aceita (`normalScale` pode inverter o relevo). */
function pbrValue(key: keyof PbrTuning, n: number): number {
  if (key === 'anisotropy') return Math.max(MIN_ANISOTROPY, Math.round(n));
  if (key === 'normalScale') return n;
  return Math.max(0, n);
}

/** Campos do ajuste PBR do preset `standard` (vazio = ausente), gravados pelo `setAll`. */
function pushPbrFields(
  cur: MaterialConfig | null,
  fid: FieldIdFn,
  handlers: HandlerMap,
  fields: InspectorField[],
  setAll: (mk: (base: MaterialConfig | null) => MaterialConfig) => void,
): void {
  const c: PbrTuning = cur?.type === 'standard' ? cur : {};
  for (const key of PBR_TUNING_FIELDS) {
    const id = fid(`matPbr_${key}`);
    const v = c[key];
    fields.push({ kind: 'text', id, label: PBR_LABELS[key], value: v !== undefined ? String(v) : '', placeholder: PBR_PLACEHOLDER });
    handlers.set(id, (raw) => {
      const text = String(raw).trim();
      const n = Number(text);
      if (text !== '' && !Number.isFinite(n)) return;
      setAll((base) => {
        const next: Extract<MaterialConfig, { type: 'standard' }> = { ...(base?.type === 'standard' ? base : {}), type: 'standard' };
        if (text === '') delete next[key];
        else next[key] = pbrValue(key, n);
        return next;
      });
    });
  }
}

/** A config atual como `unlit` (ou `null` se for outro preset) — pra ler `textured`. */
function unlitOf(cfg: MaterialConfig | null): Extract<MaterialConfig, { type: 'unlit' }> | null {
  return cfg?.type === 'unlit' ? cfg : null;
}

/**
 * Cor do material como `#rrggbb` pro seletor do Inspector. A `MaterialConfig`
 * aceita string (`'#ffd83a'`) OU número (`0xffd83a`) — o campo `color` só fala
 * string. Sem cor = branco (o unlit sem tint preserva a cor do original).
 */
function colorHex(color: unknown): string {
  if (typeof color === 'string') return color;
  if (typeof color === 'number') return `#${color.toString(16).padStart(6, '0')}`;
  return '#ffffff';
}

/** Seção **"Material"** (fosco/matte). Multi-seleção: aplica a todos. */
export function describeMatteSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
  /** Conjunto multi-selecionado (aplica em lote); `null` = seleção simples. */
  multi: readonly Object3D[] | null,
): InspectorSection {
  // ── Material (fosco/matte) ────────────────────────────────────────────────────
  const section: InspectorSection = {
    title: 'Material',
    fields: [
      {
        kind: 'checkbox',
        id: fid('matte'),
        label: 'Fosco (matte)',
        value: ctx.matteApi ? ctx.matteApi.get(obj) : isMatte(obj),
      },
    ],
  };
  handlers.set(fid('matte'), (v) => {
    const on = v as boolean;
    for (const t of multi ?? [obj]) {
      if (ctx.matteApi) ctx.matteApi.set(t, on);
      else if (on) setMatte(t);
      else clearMatte(t);
    }
  });
  return section;
}

/**
 * Seção **"Shader"** (material por objeto, SPEC-0058): preset + parâmetros.
 * `null` sem `materialApi` ou sem malha (`mesh` = primeira malha de `obj`).
 */
export function describeShaderSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
  mesh: Mesh | null,
  /** Conjunto multi-selecionado (aplica em lote); `null` = seleção simples. */
  multi: readonly Object3D[] | null,
): InspectorSection | null {
  // ── Shader / material por objeto (SPEC-0058) ──────────────────────────────────
  // Só pra objetos com malha (luzes/grupos vazios não têm material). Preset +
  // parâmetros; o materialApi aplica ao vivo e persiste no overlay.
  if (ctx.materialApi && mesh) {
    const api = ctx.materialApi;
    const cur = api.get(obj);
    const type = cur?.type ?? 'standard';
    // Multi-seleção: aplica o shader a TODOS os selecionados com malha (luzes/
    // grupos vazios ficam de fora — não têm material). Os campos mostram o
    // primário; cada alvo preserva os PRÓPRIOS parâmetros quando já tem o mesmo
    // preset (mudar a cor de 5 unlit não apaga o contorno de cada um).
    const matTargets = multi ? multi.filter((t) => t === obj || firstMesh(t)) : [obj];
    const setAll = (mk: (base: MaterialConfig | null) => MaterialConfig): void => {
      for (const t of matTargets) {
        const own = t === obj ? cur : api.get(t);
        api.set(t, mk(own?.type === type ? own : cur));
      }
    };
    const fields: InspectorField[] = [
      {
        kind: 'select',
        id: fid('shader'),
        label: 'Shader',
        value: type,
        options: [
          { value: 'standard', label: 'Padrão (PBR)' },
          { value: 'unlit', label: 'Unlit (fullbright)' },
          { value: 'toon', label: 'Toon (cel)' },
        ],
      },
    ];
    // Trocar o preset PRESERVA os parâmetros comuns do material atual (cor,
    // contorno…) em vez de recriar do zero — senão só abrir o dropdown e
    // reescolher o mesmo shader APAGAVA o que a cena declarou no nó (a moeda
    // `unlit + color + textured:false + outline` virava unlit branco com a
    // textura do .glb, porque o overlay do editor vence o nó no buildScene).
    // SEM cor por padrão quando não havia nenhuma: o material é re-sombreado EM
    // CIMA do original, preservando as cores reais (vertex colors / multi-material).
    handlers.set(fid('shader'), (v) => {
      const t = v as string;
      // Multi: cada alvo preserva os SEUS parâmetros comuns (não os do primário).
      for (const target of matTargets) {
        const own = target === obj ? cur : api.get(target);
        const prev = own as Partial<Extract<MaterialConfig, { type: 'unlit' | 'toon' }>> | null;
        const keep = {
          ...(prev?.color !== undefined ? { color: prev.color } : {}),
          ...(prev?.outline !== undefined ? { outline: prev.outline } : {}),
          ...(prev?.outlineColor !== undefined ? { outlineColor: prev.outlineColor } : {}),
        };
        const cfg: MaterialConfig =
          t === 'unlit' ? { type: 'unlit', ...keep, ...(unlitOf(own)?.textured !== undefined ? { textured: unlitOf(own)!.textured } : {}) }
          : t === 'toon' ? { type: 'toon', gradientSteps: 3, outline: 0, ...keep, ...(own?.type === 'toon' ? own : {}) }
          : { type: 'standard' };
        api.set(target, cfg);
      }
      return { rebuild: true };
    });

    if (type === 'unlit') {
      // Unlit porta o shader Unity (textura × cor): mantém o tint opcional, mas o
      // default preserva as cores do original (cor não-setada = não achata).
      // Contorno = o mesmo inverted-hull do toon ("unlit toon": chapado + borda).
      // `Cor` e `Usar textura` são EDITÁVEIS aqui: sem eles, um objeto que a cena
      // declara com cor chapada (`textured:false`) não podia ser reproduzido/
      // corrigido pelo Inspector — e qualquer toque no painel perdia o look.
      const c = cur as Extract<MaterialConfig, { type: 'unlit' }>;
      fields.push(
        { kind: 'color', id: fid('matColor'), label: 'Cor', value: colorHex(c.color) },
        { kind: 'checkbox', id: fid('matTextured'), label: 'Usar textura', value: c.textured !== false },
        { kind: 'checkbox', id: fid('matTwoSided'), label: 'Dois lados', value: c.cull === 'none' },
        { kind: 'checkbox', id: fid('matTransp'), label: 'Transparente', value: !!c.transparent },
        { kind: 'number', id: fid('matOutline'), label: 'Contorno', value: c.outline ?? 0, step: 0.01 },
      );
      handlers.set(fid('matColor'), (v) => setAll((base) => ({ ...(base as typeof c), color: String(v) })));
      handlers.set(fid('matTextured'), (v) => setAll((base) => ({ ...(base as typeof c), textured: v as boolean })));
      handlers.set(fid('matTwoSided'), (v) => setAll((base) => ({ ...(base as typeof c), cull: (v as boolean) ? 'none' : 'back' })));
      handlers.set(fid('matTransp'), (v) => setAll((base) => ({ ...(base as typeof c), transparent: v as boolean })));
      handlers.set(fid('matOutline'), (v) => {
        const n = Number(v);
        setAll((base) => ({ ...(base as typeof c), outline: Number.isFinite(n) ? Math.max(0, n) : 0 }));
      });
    } else if (type === 'standard') {
      // Ajuste PBR por objeto (SPEC-0781): aplica ao vivo, persiste no overlay.
      pushPbrFields(cur, fid, handlers, fields, setAll);
    } else if (type === 'toon') {
      // Toon re-sombreia em cima do original (sem trocar cor, a pedido) — preserva
      // as cores reais do modelo. Acabamento em faixas ou cel + contorno.
      const c = cur as Extract<MaterialConfig, { type: 'toon' }>;
      fields.push(
        { kind: 'select', id: fid('matShading'), label: 'Acabamento', value: c.shading ?? 'bands', options: [
          { value: 'bands', label: 'Faixas' },
          { value: 'cel', label: 'Cel suave' },
        ] },
        { kind: 'checkbox', id: fid('matGloss'), label: 'Preservar brilho', value: c.preserveGloss ?? false },
        { kind: 'number', id: fid('matOutline'), label: 'Contorno', value: c.outline ?? 0, step: 0.01 },
      );
      if (c.shading !== 'cel') fields.push(
        { kind: 'number', id: fid('matSteps'), label: 'Bandas', value: c.gradientSteps ?? 3, step: 1 },
      );
      handlers.set(fid('matShading'), (v) => {
        if (v !== 'bands' && v !== 'cel') return;
        setAll((base) => ({ ...(base as typeof c), shading: v }));
        return { rebuild: true };
      });
      handlers.set(fid('matGloss'), (v) => setAll((base) => ({ ...(base as typeof c), preserveGloss: v === true })));
      handlers.set(fid('matSteps'), (v) => {
        const n = Math.round(Number(v));
        setAll((base) => ({ ...(base as typeof c), gradientSteps: Number.isFinite(n) ? Math.max(2, Math.min(8, n)) : 3 }));
      });
      handlers.set(fid('matOutline'), (v) => {
        const n = Number(v);
        setAll((base) => ({ ...(base as typeof c), outline: Number.isFinite(n) ? Math.max(0, n) : 0 }));
      });
    }
    return { title: 'Shader', fields };
  }
  return null;
}
