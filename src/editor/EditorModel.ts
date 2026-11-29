import type { RoadApi } from './authoring/RoadAuthoring.js';
import { describeRoadSection } from './RoadInspectorSection.js';
import { describeMatteSection, describeShaderSection } from './MaterialInspectorSection.js';
import { describeShapeSection, describeVehicleSection, describeUnderlaySection, describeScriptsSection } from './ObjectInspectorSections.js';
import { describeTerrainSection, describeVegetationSection } from './BrushInspectorSections.js';
import { describeAnimationSection, describePlayerActionsSection, describeLightSection } from './AnimationInspectorSections.js';
import { describePhysicsSection } from './PhysicsInspectorSection.js';
import { firstMesh } from './inspectorHelpers.js';
import { PBR_TUNING_FIELDS } from '../scene/pbrTuning.js';
import type { Object3D } from 'three';
import { MathUtils, Box3, Vector3 } from 'three';
import { setShadows } from '../scene/SceneAssets.js';
import type { ColliderApi, PhysicsApi, MatteApi, MaterialApi, MeshApi, TerrainApi, VegetationApi, AnimationApi, PlayerAnimationsApi, VehicleApi, UnderlayApi, ScriptApi } from './EditorInspector.js';
import type { RenameApi } from './authoring/RenameAuthoring.js';
import type { ShadowApi } from './authoring/ShadowAuthoring.js';

/**
 * **Modelo declarativo do editor** (ADR-0056). Descreve a hierarquia e o inspector
 * do objeto selecionado como **dado serializável** — sem DOM, sem `three` na saída.
 *
 * É a fonte única que alimenta dois renderizadores: o painel **in-canvas** do
 * engine (projeto standalone) e os painéis **nativos da IDE** (via ponte
 * postMessage, {@link EditorBridge}). A lógica de domínio (collider, animação,
 * matte…) fica nas `*Api` do `attachEditor`; aqui só descrevemos o que mostrar e
 * registramos um **handler** por campo pra aplicar a edição.
 */

/** Campo de vetor 3 (posição/rotação/escala). Renderiza um cabeçalho + X/Y/Z. */
export interface Vec3Field {
  kind: 'vec3';
  id: string;
  label: string;
  value: [number, number, number];
  step?: number;
}
/** Campo numérico simples. */
export interface NumberField {
  kind: 'number';
  id: string;
  label: string;
  value: number;
  step?: number;
}
/** Checkbox booleano. */
export interface CheckboxField {
  kind: 'checkbox';
  id: string;
  label: string;
  value: boolean;
}
/** Opção de um `select`. */
export interface SelectOption {
  value: string;
  label: string;
}
/** Dropdown de opções. */
export interface SelectField {
  kind: 'select';
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
}
/** Seletor de cor (`#rrggbb`). */
export interface ColorField {
  kind: 'color';
  id: string;
  label: string;
  value: string;
}
/** Botão de ação (dispara um handler sem valor). */
export interface ButtonField {
  kind: 'button';
  id: string;
  label: string;
  variant?: 'normal' | 'primary' | 'danger';
}
/** Texto informativo (sem interação). */
export interface NoteField {
  kind: 'note';
  id: string;
  text: string;
  tone?: 'muted' | 'info';
}
/**
 * Seletor de **arquivo local** (importação de asset). Cada renderizador abre o
 * file picker NATIVO no seu próprio frame (o clique do usuário acontece lá — um
 * picker aberto via postMessage seria bloqueado por falta de user activation) e
 * entrega ao handler uma string JSON `{ name, dataUrl }` com o conteúdo lido.
 */
export interface FileField {
  kind: 'file';
  id: string;
  label: string;
  /** Filtro do seletor (atributo `accept`), ex. `image/*`. */
  accept?: string;
}

/** Campo de **texto livre** (ex.: renomear objeto). Commit no Enter/blur. */
export interface TextField {
  kind: 'text';
  id: string;
  label: string;
  value: string;
  placeholder?: string;
}

/** União de todos os tipos de campo do inspector. */
export type InspectorField = (
  | Vec3Field
  | NumberField
  | CheckboxField
  | SelectField
  | ColorField
  | ButtonField
  | NoteField
  | FileField
  | TextField
) & {
  /**
   * Campo desativado (acinzentado, sem edição). Usado na multi-seleção: as
   * seções que só editam o primário aparecem desabilitadas — o que está ativo
   * é exatamente o que aplica ao conjunto inteiro.
   */
  disabled?: boolean;
};

/** Seção do inspector (um grupo de campos com título opcional). */
export interface InspectorSection {
  title?: string;
  fields: InspectorField[];
}

/** Modelo completo do inspector do objeto selecionado. */
export interface InspectorModel {
  /** Título (nome do objeto, ou tipo). Vazio quando nada selecionado. */
  title: string;
  /** `true` quando não há seleção (a UI mostra "nada selecionado"). */
  empty: boolean;
  sections: InspectorSection[];
}

/** Item da hierarquia (um nó da árvore de cena). */
export interface OutlinerItem {
  id: string;
  label: string;
  /** Tipo do `Object3D` (Mesh, Group, DirectionalLight…). */
  type: string;
  selected: boolean;
  /** Filhos no grafo de cena (aninhamento real — ex.: sub-malhas de um .glb). */
  children: OutlinerItem[];
}

/** Modelo da hierarquia (outliner). */
export interface OutlinerModel {
  items: OutlinerItem[];
}

/** Valor que um handler de campo recebe (depende do `kind`). */
export type FieldValue = number | boolean | string | [number, number, number];

/** Resultado opcional de um handler: `rebuild` força re-descrever o inspector. */
export interface HandlerResult {
  rebuild?: boolean;
}

/** Registro `fieldId` → handler (aplica a edição na cena/apis). */
export type HandlerMap = Map<string, (value: FieldValue) => HandlerResult | void>;

/** Resultado de {@link describeInspector}: o modelo + os handlers por campo. */
export interface DescribedInspector {
  model: InspectorModel;
  handlers: HandlerMap;
}

/** Apis de autoria que o inspector usa (implementadas pelo `attachEditor`). */
export interface InspectorContext {
  colliderApi?: ColliderApi;
  physicsApi?: PhysicsApi;
  vehicleApi?: VehicleApi;
  underlayApi?: UnderlayApi;
  matteApi?: MatteApi;
  materialApi?: MaterialApi;
  meshApi?: MeshApi;
  terrainApi?: TerrainApi;
  vegetationApi?: VegetationApi;
  animationApi?: AnimationApi;
  playerAnimationsApi?: PlayerAnimationsApi;
  scriptApi?: ScriptApi;
  renameApi?: RenameApi;
  shadowApi?: ShadowApi;
  /** Estrada por spline (SPEC-0631). */
  roadApi?: RoadApi;
  /**
   * Propaga uma edição de transform (posição/rotação) pro ECS — pra objetos com
   * entidade sincronizada, escrever só no `Object3D` seria sobrescrito pelo
   * `Object3DSyncSystem`. Implementado pelo `attachEditor` (mesmo write-back do gizmo).
   */
  writeBack?: (obj: Object3D) => void;
}

/**
 * Atribui **ids estáveis** a `Object3D` (a borda do iframe só troca strings).
 * O id é por identidade do objeto (WeakMap), não pelo nome (que pode repetir).
 */
export interface ObjectRegistry {
  /** Id estável do objeto (cria na primeira vez). */
  idOf(obj: Object3D): string;
  /** Resolve um id de volta pro objeto (ou `undefined`). */
  get(id: string): Object3D | undefined;
}

/** Cria um {@link ObjectRegistry} vazio. */
export function createObjectRegistry(): ObjectRegistry {
  const ids = new WeakMap<Object3D, string>();
  const forward = new Map<string, Object3D>();
  let seq = 0;
  return {
    idOf(obj) {
      let id = ids.get(obj);
      if (!id) {
        id = `o${(++seq).toString(36)}`;
        ids.set(obj, id);
      }
      forward.set(id, obj);
      return id;
    },
    get: (id) => forward.get(id),
  };
}

function isInternal(obj: Object3D): boolean {
  return obj.userData?.['editorInternal'] === true;
}

/**
 * Descreve a **hierarquia**: filhos diretos dos `editRoots` (exceto internos do
 * editor), com os itens selecionados marcados (multi-seleção: todo o conjunto).
 */
function describeNode(
  obj: Object3D,
  registry: ObjectRegistry,
  current: Object3D | null,
  selectedSet: ReadonlySet<Object3D> | null,
): OutlinerItem {
  const children: OutlinerItem[] = [];
  for (const c of obj.children) {
    if (isInternal(c)) continue;
    children.push(describeNode(c, registry, current, selectedSet));
  }
  return {
    id: registry.idOf(obj),
    label: obj.name || `(${obj.type})`,
    type: obj.type,
    selected: selectedSet ? selectedSet.has(obj) : obj === current,
    children,
  };
}

export function describeOutliner(
  editRoots: Object3D[],
  registry: ObjectRegistry,
  current: Object3D | null,
  /** Conjunto multi-selecionado (`selection.items`) — marca todos, não só o primário. */
  selectedItems?: readonly Object3D[],
): OutlinerModel {
  const selectedSet = selectedItems && selectedItems.length > 0 ? new Set(selectedItems) : null;
  const items: OutlinerItem[] = [];
  for (const root of editRoots) {
    for (const child of root.children) {
      if (isInternal(child)) continue;
      items.push(describeNode(child, registry, current, selectedSet));
    }
  }
  return { items };
}

/**
 * Descreve o **inspector** do objeto selecionado como modelo + handlers. Espelha
 * o que o inspector mostra hoje (transform, sombra, matte, animação, ações do
 * player, collider, luz). Cada campo registra seu handler em `handlers`.
 */
export function describeInspector(
  obj: Object3D | null,
  ctx: InspectorContext,
  registry: ObjectRegistry,
  /**
   * Conjunto multi-selecionado (`selection.items`; `obj` é o primário). Com 2+
   * objetos, as seções **Sombra/Material/Shader/Física (tipo)** aplicam a TODOS
   * — os campos mostram os valores do primário. As demais seções (transform,
   * scripts, animação…) seguem editando só o primário.
   */
  selectedItems?: readonly Object3D[],
): DescribedInspector {
  const handlers: HandlerMap = new Map();
  if (!obj) {
    return { model: { title: '', empty: true, sections: [] }, handlers };
  }

  // Alvos das seções que aplicam em lote (multi-seleção). `null` = seleção simples.
  const multi = selectedItems && selectedItems.length > 1 && selectedItems.includes(obj) ? selectedItems : null;

  const id = registry.idOf(obj);
  const fid = (suffix: string): string => `${id}:${suffix}`;
  const sections: InspectorSection[] = [];

  if (multi) {
    sections.push({
      fields: [{
        kind: 'note',
        id: fid('multiNote'),
        text: `${multi.length} objetos selecionados — Sombra, Material, Shader e Física (tipo) aplicam a todos; o resto fica desativado (selecione um objeto só pra editar).`,
        tone: 'info',
      }],
    });
  }

  // ── Objeto: nome (SPEC-0091) ─────────────────────────────────────────────────
  // Renomeável só quando é nó ADICIONADO no editor (o id vive no overlay e o
  // rename migra todas as chaves). Nó declarado no código: nome como nota.
  if (ctx.renameApi?.isRenamable(obj)) {
    sections.push({
      title: 'Objeto',
      fields: [
        { kind: 'text', id: fid('name'), label: 'Nome', value: obj.name, placeholder: 'letras_numeros-hifen' },
      ],
    });
    handlers.set(fid('name'), (v) => {
      ctx.renameApi!.rename(obj, String(v));
      return { rebuild: true }; // sucesso OU erro: re-descreve (mostra o nome vigente)
    });
  } else if (obj.name) {
    sections.push({
      title: 'Objeto',
      fields: [
        { kind: 'note', id: fid('nameNote'), text: `Nome: ${obj.name} (declarado no código)`, tone: 'muted' },
      ],
    });
  }

  // ── Transform ───────────────────────────────────────────────────────────────
  // Tamanho REAL em metros (bounding box no mundo) + escala capturada agora — pra o
  // handler de "Tamanho (m)" converter metros→escala (alvo ÷ tamanho nativo). Exato
  // com o objeto sem rotação (frouxo se rotacionado: usa o AABB).
  const worldSize = new Box3().setFromObject(obj).getSize(new Vector3());
  const capScale: [number, number, number] = [obj.scale.x, obj.scale.y, obj.scale.z];
  const transform: InspectorField[] = [
    { kind: 'vec3', id: fid('pos'), label: 'Posição', value: [obj.position.x, obj.position.y, obj.position.z] },
    {
      kind: 'vec3',
      id: fid('rot'),
      label: 'Rotação (°)',
      value: [
        MathUtils.radToDeg(obj.rotation.x),
        MathUtils.radToDeg(obj.rotation.y),
        MathUtils.radToDeg(obj.rotation.z),
      ],
    },
    { kind: 'vec3', id: fid('scl'), label: 'Escala (×)', value: capScale },
    {
      // Edita o tamanho direto em METROS; sincroniza com a Escala (multiplicador).
      kind: 'vec3',
      id: fid('size'),
      label: 'Tamanho (m)',
      value: [worldSize.x, worldSize.y, worldSize.z],
      step: 0.1,
    },
  ];
  handlers.set(fid('pos'), (v) => {
    const [x, y, z] = v as [number, number, number];
    obj.position.set(x, y, z);
    ctx.writeBack?.(obj);
  });
  handlers.set(fid('rot'), (v) => {
    const [x, y, z] = v as [number, number, number];
    obj.rotation.set(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z));
    ctx.writeBack?.(obj);
  });
  handlers.set(fid('scl'), (v) => {
    const [x, y, z] = v as [number, number, number];
    obj.scale.set(x, y, z);
    ctx.writeBack?.(obj);
  });
  handlers.set(fid('size'), (v) => {
    // Metros → escala por eixo: novaEscala = alvo × escalaAtual / tamanhoAtual
    // (= alvo ÷ tamanho nativo). Eixo sem tamanho mensurável mantém a escala.
    const [tx, ty, tz] = v as [number, number, number];
    const toScale = (target: number, cur: number, scl: number): number =>
      cur > 1e-6 && Number.isFinite(target) ? (target * scl) / cur : scl;
    obj.scale.set(
      toScale(tx, worldSize.x, capScale[0]),
      toScale(ty, worldSize.y, capScale[1]),
      toScale(tz, worldSize.z, capScale[2]),
    );
    ctx.writeBack?.(obj);
  });
  sections.push({ fields: transform });

  // ── Sombra ──────────────────────────────────────────────────────────────────
  const mesh = firstMesh(obj);
  sections.push({
    title: 'Sombra',
    fields: [
      { kind: 'checkbox', id: fid('cast'), label: 'Projeta sombra', value: mesh?.castShadow ?? obj.castShadow },
      { kind: 'checkbox', id: fid('recv'), label: 'Recebe sombra', value: mesh?.receiveShadow ?? obj.receiveShadow },
    ],
  });
  // Persistência: via shadowApi (grava em data.shadow — reload mantém); fallback
  // aplica só ao vivo (uso standalone sem autoria). Multi-seleção: aplica a todos.
  const shadowTargets = multi ?? [obj];
  handlers.set(fid('cast'), (v) => {
    for (const t of shadowTargets)
      if (ctx.shadowApi) ctx.shadowApi.set(t, { castShadow: v as boolean });
      else setShadows(t, { castShadow: v as boolean });
  });
  handlers.set(fid('recv'), (v) => {
    for (const t of shadowTargets)
      if (ctx.shadowApi) ctx.shadowApi.set(t, { receiveShadow: v as boolean });
      else setShadows(t, { receiveShadow: v as boolean });
  });

  sections.push(describeMatteSection(obj, ctx, fid, handlers, multi));
  // Ordem das seções no Inspector (as ausentes devolvem `null`).
  const sectionsInOrder = [
    describeShaderSection(obj, ctx, fid, handlers, mesh, multi),
    describeShapeSection(obj, ctx, fid, handlers),
    describeVehicleSection(obj, ctx, fid, handlers),
    describeUnderlaySection(obj, ctx, fid, handlers),
    describeScriptsSection(obj, ctx, fid, handlers),
    describeTerrainSection(obj, ctx, fid, handlers),
    describeVegetationSection(obj, ctx, fid, handlers),
    // ── Estrada (SPEC-0631 §6) ──
    describeRoadSection(obj, ctx.roadApi, fid, handlers),
    describeAnimationSection(obj, ctx, fid, handlers),
    describePlayerActionsSection(obj, ctx, fid, handlers),
    describePhysicsSection(obj, ctx, fid, handlers, multi),
    describeLightSection(obj, ctx, fid, handlers),
  ];
  for (const s of sectionsInOrder) if (s) sections.push(s);


  // Multi-seleção: o que não aplica ao conjunto aparece DESATIVADO (acinzentado)
  // em vez de editar silenciosamente só o primário — o usuário vê na hora o que
  // vale pra todos. Notas seguem legíveis (são informativas, não editáveis).
  if (multi) {
    const batchable = new Set(
      ['cast', 'recv', 'matte', 'shader', 'matColor', 'matTextured', 'matTwoSided', 'matTransp', 'matOutline', 'matSteps', 'physType', ...PBR_TUNING_FIELDS.map((k) => `matPbr_${k}`)].map(fid),
    );
    for (const s of sections) {
      for (const f of s.fields) {
        if (f.kind === 'note') continue;
        if (!batchable.has(f.id)) f.disabled = true;
      }
    }
  }

  const title = obj.name || `(${obj.type})`;
  return { model: { title: multi ? `${title} (+${multi.length - 1})` : title, empty: false, sections }, handlers };
}
