/** Leitores do overlay do editor: o que o F2 gravou por nó, na forma que o `buildScene` usa (SPEC-0830). */
import { type ScriptDecl } from '../components/ScriptComponent.js';
import { PlayerAnimatorComponent } from '../components/PlayerAnimatorComponent.js';
import { setMatte } from './SceneAssets.js';
import { applyMaterial, type MaterialConfig } from './Materials.js';
import { type EditableMesh } from '../probuilder/EditableMesh.js';
import { Terrain, type TerrainPaintData } from './Terrain.js';
import {
  parseSceneNode,
  type SceneNode,
  type ColliderConfig,
  type AnimationConfig,
  type CharacterConfig,
  type RapierBodyConfig,
} from './SceneDefinition.js';
import type { SceneFileV1 } from './SceneFile.js';

/**
 * Tipo de corpo físico de um nó (autorado/override do Inspector). `rigid` = corpo
 * dinâmico do Rapier (caixa/barril que cai/empilha); `static`/`character` = física
 * 2.5D/cápsula antiga; `none` = sem física.
 */
export type BodyType = 'none' | 'static' | 'character' | 'rigid';

/** Override de física por objeto (overlay `data.physics[nome]`). */
export interface PhysicsOverride {
  type: BodyType;
  /** Parâmetros quando `type === 'character'`. */
  character?: CharacterConfig;
  /** Parâmetros quando `type === 'rigid'` (corpo Rapier). */
  rapier?: RapierBodyConfig;
}

/** Lê `data.deleted` da overlay (ids removidos no editor). */
export function overlayDeleted(overlay: SceneFileV1 | null | undefined): string[] {
  const d = overlay?.data?.['deleted'];
  return Array.isArray(d) ? (d.filter((x) => typeof x === 'string') as string[]) : [];
}

/** Lê `data.added` da overlay (nós adicionados no editor), validados. */
export function overlayAdded(overlay: SceneFileV1 | null | undefined): SceneNode[] {
  const a = overlay?.data?.['added'];
  if (!Array.isArray(a)) return [];
  const out: SceneNode[] = [];
  for (const raw of a) {
    const node = parseSceneNode(raw);
    if (node) out.push(node);
  }
  return out;
}

/**
 * Lê `data.colliders` da overlay — colliders **autorados no editor**, por nome de
 * objeto (`{ [nome]: { width?, height?, offsetX?, offsetY?, solid?, oneWay? } }`).
 * São aplicados pelo `buildScene` aos objetos que **não** têm collider no código
 * (o `node.collider` vence). Validação leve: campos numéricos/booleanos só.
 */
export function overlayColliders(
  overlay: SceneFileV1 | null | undefined,
): Record<string, ColliderConfig> {
  const raw = overlay?.data?.['colliders'];
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, ColliderConfig> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    const num = (k: string): number | undefined => (typeof o[k] === 'number' ? (o[k] as number) : undefined);
    const bool = (k: string): boolean | undefined => (typeof o[k] === 'boolean' ? (o[k] as boolean) : undefined);
    const sh = o['shape'];
    const shape = sh === 'circle' || sh === 'capsule' || sh === 'heightfield' ? sh : undefined;
    let points: [number, number][] | undefined;
    if (Array.isArray(o['points'])) {
      points = (o['points'] as unknown[])
        .filter((p): p is [number, number] => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number')
        .map((p) => [p[0], p[1]] as [number, number]);
    }
    out[name] = {
      shape,
      width: num('width'),
      height: num('height'),
      offsetX: num('offsetX'),
      offsetY: num('offsetY'),
      solid: bool('solid'),
      oneWay: bool('oneWay'),
      points,
    };
  }
  return out;
}

/**
 * Lê `data.physics` da overlay — o **tipo de corpo autorado no Inspector** por
 * nome de objeto (`{ [nome]: { type: 'none'|'static'|'character', ... } }`). É a
 * fonte **autoritativa** (sobrescreve o que o código/`level.json` declara): permite
 * REMOVER um collider cravado no código (`type: 'none'`), trocar pra `character`,
 * etc. — pra a física ficar sempre visível/editável no Inspector (SPEC-0058).
 */
export function overlayPhysics(
  overlay: SceneFileV1 | null | undefined,
): Record<string, PhysicsOverride> {
  const raw = overlay?.data?.['physics'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, PhysicsOverride> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    const t = o['type'];
    if (t !== 'none' && t !== 'static' && t !== 'character' && t !== 'rigid') continue;
    const num = (k: string): number | undefined => (typeof o[k] === 'number' ? (o[k] as number) : undefined);
    let character: CharacterConfig | undefined;
    if (t === 'character') {
      character = {
        radius: num('radius'),
        height: num('height'),
        gravity: num('gravity'),
        stepHeight: num('stepHeight'),
        jumpForce: num('jumpForce'),
        fallSpeedMax: num('fallSpeedMax'),
        maxJumps: num('maxJumps'),
        groundY: num('groundY'),
      };
    }
    let rapier: RapierBodyConfig | undefined;
    if (t === 'rigid') {
      const r = (o['rapier'] && typeof o['rapier'] === 'object' ? o['rapier'] : o) as Record<string, unknown>;
      const bt = r['bodyType'];
      rapier = {
        bodyType: bt === 'dynamic' || bt === 'fixed' || bt === 'kinematic' ? bt : undefined,
        restitution: typeof r['restitution'] === 'number' ? (r['restitution'] as number) : undefined,
        friction: typeof r['friction'] === 'number' ? (r['friction'] as number) : undefined,
        isSensor: typeof r['isSensor'] === 'boolean' ? (r['isSensor'] as boolean) : undefined,
      };
    }
    out[name] = { type: t, character, rapier };
  }
  return out;
}

/**
 * Lê `data.matte` da overlay — o estado fosco/cartoon **autorado no editor** por
 * nome de objeto (`{ [nome]: boolean }`). `true` = fosco; `false` = sobrescreve um
 * `matte` definido no código/nó pra NÃO-fosco. Ausência = sem opinião (cai pro nó/
 * global). Ver {@link setMatte}.
 */
/**
 * Lê `data.shadow` da overlay — os toggles Projeta/Recebe sombra **autorados no
 * Inspector** por nome (`{ [nome]: { cast?, recv? } }`; campo ausente = sem
 * opinião, vale o nó/default). Aplicados pelo `buildScene` no boot.
 */
export function overlayShadow(
  overlay: SceneFileV1 | null | undefined,
): Record<string, { cast?: boolean; recv?: boolean }> {
  const raw = overlay?.data?.['shadow'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, { cast?: boolean; recv?: boolean }> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const e = v as { cast?: unknown; recv?: unknown };
    const entry: { cast?: boolean; recv?: boolean } = {};
    if (typeof e.cast === 'boolean') entry.cast = e.cast;
    if (typeof e.recv === 'boolean') entry.recv = e.recv;
    out[name] = entry;
  }
  return out;
}

export function overlayMatte(overlay: SceneFileV1 | null | undefined): Record<string, boolean> {
  const raw = overlay?.data?.['matte'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, boolean> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'boolean') out[name] = v;
  }
  return out;
}

/**
 * Lê `data.vehicle` da overlay — a config do **veículo** autorada no Inspector por id
 * (`{ [id]: VehicleConfig }`, ADR-0081). Sobrescreve o `vehicle` do nó (JSON). É só
 * mesclada no `userData.cortexVehicle` (o jogo lê ao criar o veículo).
 */
export function overlayVehicle(overlay: SceneFileV1 | null | undefined): Record<string, Record<string, unknown>> {
  const raw = overlay?.data?.['vehicle'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, Record<string, unknown>> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[name] = v as Record<string, unknown>;
  }
  return out;
}

/** Lê `data.underlay` da overlay — imagem/opacidade/altura do underlay autoradas no editor. */
export function overlayUnderlay(
  overlay: SceneFileV1 | null | undefined,
): Record<string, { image?: string; opacity?: number; height?: number }> {
  const raw = overlay?.data?.['underlay'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, { image?: string; opacity?: number; height?: number }> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) out[name] = v as { image?: string; opacity?: number; height?: number };
  }
  return out;
}

/**
 * Lê `data.material` da overlay — o material/shader **autorado no editor** por id
 * (`{ [id]: MaterialConfig }`, SPEC-0058). Sobrescreve o `material` do nó (JSON).
 * Ausência = sem opinião (cai pro nó). Ver {@link applyMaterial}.
 */
export function overlayMaterial(overlay: SceneFileV1 | null | undefined): Record<string, MaterialConfig> {
  const raw = overlay?.data?.['material'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, MaterialConfig> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v && typeof v === 'object' && typeof (v as { type?: unknown }).type === 'string') {
      out[id] = v as MaterialConfig;
    }
  }
  return out;
}

/**
 * Lê `data.terrain` da overlay — o **heightmap esculpido no editor** por id
 * (`{ [id]: number[] }`). Sobrescreve o `heights` do nó (JSON). Ver {@link Terrain}.
 */
export function overlayTerrain(overlay: SceneFileV1 | null | undefined): Record<string, number[]> {
  const raw = overlay?.data?.['terrain'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number[]> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v) && v.every((n) => typeof n === 'number')) out[id] = v as number[];
  }
  return out;
}

/**
 * Lê `data.terrainPaint` da overlay — a **pintura de textura do terreno** autorada
 * no editor por id (`{ [id]: TerrainPaintData }`: camadas + splatmap base64). Ver
 * {@link Terrain.setPaint}.
 */
export function overlayTerrainPaint(overlay: SceneFileV1 | null | undefined): Record<string, TerrainPaintData> {
  const raw = overlay?.data?.['terrainPaint'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, TerrainPaintData> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    if (Array.isArray(o['layers']) && typeof o['size'] === 'number' && typeof o['splat'] === 'string') {
      out[id] = o as unknown as TerrainPaintData;
    }
  }
  return out;
}

/**
 * Lê `data.geometry` da overlay — a **geometria editada** (vértice/face) de nós
 * `mesh` autorada no editor, por id (`{ [id]: { positions, faces } }`). **Vence** a
 * receita `shape`/geometria do nó (SPEC-0071). "Resetar forma" remove a entrada.
 */
export function overlayGeometry(overlay: SceneFileV1 | null | undefined): Record<string, EditableMesh> {
  const raw = overlay?.data?.['geometry'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, EditableMesh> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    if (Array.isArray(o['positions']) && Array.isArray(o['faces'])) {
      out[id] = { positions: o['positions'] as EditableMesh['positions'], faces: o['faces'] as number[][] };
    }
  }
  return out;
}

/**
 * Lê `data.animation` da overlay — a animação **autorada no editor** por id
 * (`{ [id]: { clip?, loop?, speed?, autoplay? } }`). Sobrescreve o `animation` do
 * nó (JSON), que por sua vez vence o código. Ver {@link SceneAnimator}.
 */
export function overlayAnimation(overlay: SceneFileV1 | null | undefined): Record<string, AnimationConfig> {
  const raw = overlay?.data?.['animation'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, AnimationConfig> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const o = v as Record<string, unknown>;
    out[id] = {
      clip: typeof o['clip'] === 'string' ? o['clip'] : undefined,
      loop: typeof o['loop'] === 'boolean' ? o['loop'] : undefined,
      speed: typeof o['speed'] === 'number' ? o['speed'] : undefined,
      autoplay: typeof o['autoplay'] === 'boolean' ? o['autoplay'] : undefined,
    };
  }
  return out;
}

/**
 * Lê `data.playerAnimations` da overlay — o **mapa ação→clipe do player** autorado
 * no editor (`{ [id]: { idle, run, jump, … } }`). Sobrescreve o `animations` do nó.
 * Ver {@link PlayerAnimatorComponent}.
 */
export function overlayPlayerAnimations(
  overlay: SceneFileV1 | null | undefined,
): Record<string, Record<string, string>> {
  const raw = overlay?.data?.['playerAnimations'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, Record<string, string>> = {};
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const m: Record<string, string> = {};
    for (const [action, clip] of Object.entries(v as Record<string, unknown>)) {
      if (typeof clip === 'string') m[action] = clip;
    }
    out[id] = m;
  }
  return out;
}

/**
 * Scripts anexados por nó vindos do overlay do editor (`data.scripts[id]` = lista de
 * `{ type, fields }`). Vence o `node.scripts` do código/JSON. Ver ADR-0085.
 */
export function overlayScripts(overlay: SceneFileV1 | null | undefined): Record<string, ScriptDecl[]> {
  const raw = overlay?.data?.['scripts'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, ScriptDecl[]> = {};
  for (const [name, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(v)) continue;
    const decls: ScriptDecl[] = [];
    for (const s of v) {
      if (s && typeof s === 'object' && typeof (s as { type?: unknown }).type === 'string') {
        const o = s as { type: string; fields?: unknown };
        const fields = o.fields && typeof o.fields === 'object' && !Array.isArray(o.fields) ? (o.fields as Record<string, unknown>) : {};
        decls.push({ type: o.type, fields });
      }
    }
    out[name] = decls;
  }
  return out;
}
