import { Color, type Object3D } from 'three';
import type { HandlerMap, InspectorField, InspectorSection } from './EditorModel.js';
import type { RoadApi } from './authoring/RoadAuthoring.js';
import type { RoadProfile } from '../road/roadFields.js';

/** O Inspector mostra `maxSlope` em %; guardamos razão. */
const PERCENT = 100;
/** Inclinação mínima editável (%): 0 desliga o limite, então o piso é meio por cento. */
const MIN_SLOPE_PERCENT = 0.5;
const WIDTH_STEP = 0.5;
const TALUDE_STEP = 0.5;
const SLOPE_STEP = 1;
const TILE_STEP = 1;
/** Mínimos que mantêm a fita/o corte válidos. */
const MIN_WIDTH = 1;
const MIN_TILE = 0.5;
const ROUGHNESS_STEP = 0.05;
const NORMAL_SCALE_STEP = 0.1;
const PROFILE_STEP = 0.25;
/** Cor exibida quando a estrada usa a cor default. */
const DEFAULT_COLOR_HEX = '#4a4a4a';

/** `[[3, 5], [9, 10]]` → `"3-5, 9-10"`. */
export function formatBridges(spans: readonly [number, number][]): string {
  return spans.map(([a, b]) => `${a}-${b}`).join(', ');
}

/** `"3-5, 9-10"` → `[[3, 5], [9, 10]]`; descarta par fora de `0..last` ou com início ≥ fim. */
export function parseBridges(text: string, last: number): [number, number][] {
  const out: [number, number][] = [];
  for (const m of text.matchAll(/(\d+)\s*-\s*(\d+)/g)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a < b && b <= last) out.push([a, b]);
  }
  return out;
}

/**
 * Seção **"Estrada"** do Inspector (SPEC-0631 §6, SPEC-0780): largura, talude, inclinação máx. (%),
 * greide, textura, repetição, cor, material PBR (normal, ARM, rugosidade, U em metros),
 * perfil (acostamento/valeta), chão do carro e "Editar traçado". `null` se `obj`
 * não é estrada.
 */
export function describeRoadSection(
  obj: Object3D,
  api: RoadApi | undefined,
  fid: (suffix: string) => string,
  handlers: HandlerMap,
): InspectorSection | null {
  const r = api?.get(obj) ?? null;
  if (!api || !r) return null;
  const num = (v: unknown): number | null => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const shoulder = r.profile.shoulder ?? { width: 0, slope: 0 };
  const ditch = r.profile.ditch ?? { offset: 0, width: 0, depth: 0 };
  const fields: InspectorField[] = [
    { kind: 'number', id: fid('roadWidth'), label: 'Largura (m)', value: r.width, step: WIDTH_STEP },
    { kind: 'number', id: fid('roadTalude'), label: 'Talude (m)', value: r.talude, step: TALUDE_STEP },
    { kind: 'number', id: fid('roadSlope'), label: 'Inclinação máx. (%)', value: Math.round(r.maxSlope * PERCENT), step: SLOPE_STEP },
    {
      kind: 'select', id: fid('roadGrade'), label: 'Greide', value: r.grade,
      options: [
        { value: 'terrain', label: 'Segue o terreno' },
        { value: 'points', label: 'Altura dos pontos' },
      ],
    },
    { kind: 'note', id: fid('roadTex'), text: `Textura: ${r.texture ? (r.texture.split('/').pop() ?? r.texture) : 'nenhuma (cor)'}`, tone: 'muted' },
  ];
  if (api.pickTexture) fields.push({ kind: 'button', id: fid('roadPick'), label: '🖼 Escolher textura…' });
  if (r.texture) fields.push({ kind: 'button', id: fid('roadNoTex'), label: 'Sem textura' });
  fields.push(
    { kind: 'number', id: fid('roadTile'), label: 'Repetição (m)', value: r.tile, step: TILE_STEP },
    { kind: 'color', id: fid('roadColor'), label: 'Cor', value: r.color === null ? DEFAULT_COLOR_HEX : `#${new Color(r.color).getHexString()}` },
    { kind: 'text', id: fid('roadNormal'), label: 'Normal map (caminho)', value: r.normalTexture ?? '', placeholder: 'nenhum' },
    { kind: 'number', id: fid('roadNormalScale'), label: 'Força do normal', value: r.normalScale, step: NORMAL_SCALE_STEP },
    { kind: 'text', id: fid('roadArm'), label: 'ARM (caminho)', value: r.armTexture ?? '', placeholder: 'nenhum' },
    { kind: 'number', id: fid('roadRough'), label: 'Rugosidade', value: r.roughness, step: ROUGHNESS_STEP },
    {
      kind: 'select', id: fid('roadUv'), label: 'Textura na largura', value: r.uvAcross,
      options: [
        { value: 'width', label: 'Estica na largura' },
        { value: 'meters', label: 'Em metros (como no comprimento)' },
      ],
    },
    { kind: 'number', id: fid('roadShoulderW'), label: 'Acostamento (m)', value: shoulder.width, step: PROFILE_STEP },
    { kind: 'number', id: fid('roadShoulderS'), label: 'Queda do acostamento (%)', value: shoulder.slope * PERCENT, step: SLOPE_STEP },
    { kind: 'number', id: fid('roadDitchO'), label: 'Valeta: distância da borda (m)', value: ditch.offset, step: PROFILE_STEP },
    { kind: 'number', id: fid('roadDitchW'), label: 'Valeta: largura (m)', value: ditch.width, step: PROFILE_STEP },
    { kind: 'number', id: fid('roadDitchD'), label: 'Valeta: fundo (m)', value: ditch.depth, step: PROFILE_STEP },
    { kind: 'checkbox', id: fid('roadDrivable'), label: 'Chão do carro', value: r.drivable },
    { kind: 'number', id: fid('roadClear'), label: 'Faixa sem árvores (m)', value: r.clearance, step: TALUDE_STEP },
    { kind: 'text', id: fid('roadBridge'), label: 'Pontes (pontos)', value: formatBridges(r.bridge), placeholder: 'ex.: 3-5, 9-10' },
    { kind: 'note', id: fid('roadInfo'), text: `${r.points} pontos na curva (0 a ${r.points - 1})`, tone: 'muted' },
  );
  if (api.editPoints) fields.push({ kind: 'button', id: fid('roadEdit'), label: '✏ Editar traçado', variant: 'primary' });

  handlers.set(fid('roadWidth'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { width: Math.max(MIN_WIDTH, n) });
  });
  handlers.set(fid('roadTalude'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { talude: Math.max(0, n) });
  });
  handlers.set(fid('roadSlope'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { maxSlope: Math.max(MIN_SLOPE_PERCENT, n) / PERCENT });
  });
  handlers.set(fid('roadGrade'), (v) => {
    api.set(obj, { grade: v === 'points' ? 'points' : 'terrain' });
  });
  handlers.set(fid('roadTile'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { tile: Math.max(MIN_TILE, n) });
  });
  handlers.set(fid('roadColor'), (v) => {
    api.set(obj, { color: String(v) });
  });
  handlers.set(fid('roadDrivable'), (v) => {
    api.set(obj, { drivable: v === true || v === 'true' });
  });
  handlers.set(fid('roadClear'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { clearance: Math.max(0, n) });
  });
  handlers.set(fid('roadBridge'), (v) => {
    api.set(obj, { bridge: parseBridges(String(v), r.points - 1) });
    return { rebuild: true };
  });
  handlers.set(fid('roadNormal'), (v) => {
    api.set(obj, { normalTexture: String(v).trim() }); // '' = sem normal
  });
  handlers.set(fid('roadNormalScale'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { normalScale: Math.max(0, n) });
  });
  handlers.set(fid('roadArm'), (v) => {
    api.set(obj, { armTexture: String(v).trim() }); // '' = sem ARM
  });
  handlers.set(fid('roadRough'), (v) => {
    const n = num(v);
    if (n !== null) api.set(obj, { roughness: Math.min(1, Math.max(0, n)) });
  });
  handlers.set(fid('roadUv'), (v) => {
    api.set(obj, { uvAcross: v === 'meters' ? 'meters' : 'width' });
  });
  // o overlay troca o `profile` inteiro: cada campo remonta o perfil a partir do estado atual (lido na edição)
  const noShoulder = { width: 0, slope: 0 };
  const noDitch = { offset: 0, width: 0, depth: 0 };
  const profileField = (id: string, patch: (p: RoadProfile, n: number) => RoadProfile): void => {
    handlers.set(fid(id), (v) => {
      const n = num(v);
      if (n !== null) api.set(obj, { profile: patch(api.get(obj)?.profile ?? {}, n) }); // vazio = sem perfil (activeProfile)
    });
  };
  profileField('roadShoulderW', (p, n) => ({ ...p, shoulder: { ...(p.shoulder ?? noShoulder), width: Math.max(0, n) } }));
  profileField('roadShoulderS', (p, n) => ({ ...p, shoulder: { ...(p.shoulder ?? noShoulder), slope: n / PERCENT } }));
  profileField('roadDitchO', (p, n) => ({ ...p, ditch: { ...(p.ditch ?? noDitch), offset: Math.max(0, n) } }));
  profileField('roadDitchW', (p, n) => ({ ...p, ditch: { ...(p.ditch ?? noDitch), width: Math.max(0, n) } }));
  profileField('roadDitchD', (p, n) => ({ ...p, ditch: { ...(p.ditch ?? noDitch), depth: Math.max(0, n) } }));
  handlers.set(fid('roadPick'), () => api.pickTexture?.(obj));
  handlers.set(fid('roadNoTex'), () => {
    api.set(obj, { texture: '' }); // '' = sem textura explícito (undefined some no JSON)
    return { rebuild: true };
  });
  handlers.set(fid('roadEdit'), () => api.editPoints?.(obj));
  return { title: 'Estrada', fields };
}
