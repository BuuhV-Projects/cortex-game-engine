import type { Object3D } from 'three';
import type { HandlerMap, InspectorContext, InspectorField, InspectorSection } from './EditorModel.js';
import type { FieldIdFn } from './inspectorHelpers.js';

interface LightLike {
  isLight?: boolean;
  intensity?: number;
  color?: { getHexString(): string; set(hex: number): void };
  shadow?: { intensity?: number };
}

/** Seção **"Animação"** (clipes do .glb). */
export function describeAnimationSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Animação (modelos .glb com clipes) ────────────────────────────────────────
  const animState = ctx.animationApi?.get(obj) ?? null;
  if (ctx.animationApi && animState && animState.clips.length > 0) {
    const api = ctx.animationApi;
    const fields: InspectorField[] = [
      {
        kind: 'select',
        id: fid('animClip'),
        label: 'Clipe',
        value: animState.current ?? animState.clips[0]!,
        options: animState.clips.map((c) => ({ value: c, label: c })),
      },
      { kind: 'button', id: fid('animPlay'), label: '▶ Tocar' },
      { kind: 'button', id: fid('animStop'), label: '⏹ Parar' },
      { kind: 'checkbox', id: fid('animLoop'), label: 'Loop', value: animState.loop },
      { kind: 'number', id: fid('animSpeed'), label: 'Velocidade', value: animState.speed, step: 0.1 },
    ];
    // Trocar o clipe já TOCA (igual ao inspector atual); o botão Play re-toca o atual.
    handlers.set(fid('animClip'), (v) => api.play(obj, v as string));
    handlers.set(fid('animPlay'), () => {
      const s = api.get(obj);
      const clip = s?.current ?? s?.clips[0];
      if (clip) api.play(obj, clip);
    });
    handlers.set(fid('animStop'), () => api.stop(obj));
    handlers.set(fid('animLoop'), (v) => api.setLoop(obj, v as boolean));
    handlers.set(fid('animSpeed'), (v) => api.setSpeed(obj, v as number));
    return { title: 'Animação', fields };
  }
  return null;
}

/** Seção **"Ações do player"** (mapa ação→clipe). */
export function describePlayerActionsSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Ações do player (mapa ação→clipe) ─────────────────────────────────────────
  const pa = ctx.playerAnimationsApi?.get(obj) ?? null;
  if (ctx.playerAnimationsApi && pa) {
    const api = ctx.playerAnimationsApi;
    const fields: InspectorField[] = [
      { kind: 'button', id: fid('paAuto'), label: '🔎 Auto-mapear pelos nomes' },
    ];
    handlers.set(fid('paAuto'), () => {
      api.autoMap(obj);
      return { rebuild: true };
    });
    for (const action of pa.actions) {
      const selId = fid(`pa:${action}`);
      const playId = fid(`paPlay:${action}`);
      fields.push({
        kind: 'select',
        id: selId,
        label: action,
        value: pa.map[action] ?? '',
        options: [{ value: '', label: '—' }, ...pa.clips.map((c) => ({ value: c, label: c }))],
      });
      fields.push({ kind: 'button', id: playId, label: `▶ ${action}` });
      handlers.set(selId, (v) => api.set(obj, action, v as string));
      handlers.set(playId, () => {
        const cur = api.get(obj);
        const clip = cur?.map[action];
        if (clip) api.preview(obj, clip);
      });
    }
    fields.push({ kind: 'button', id: fid('paStop'), label: '⏹ Parar preview' });
    handlers.set(fid('paStop'), () => api.stop(obj));
    return { title: 'Ações do player', fields };
  }
  return null;
}

/** Seção **"Luz"** (intensidade/cor/sombra). */
export function describeLightSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Luz ───────────────────────────────────────────────────────────────────────
  const light = obj as unknown as LightLike;
  if (light.isLight) {
    const fields: InspectorField[] = [];
    if (typeof light.intensity === 'number') {
      fields.push({ kind: 'number', id: fid('lightInt'), label: 'Intens.', value: light.intensity, step: 0.1 });
      handlers.set(fid('lightInt'), (v) => {
        light.intensity = v as number;
      });
    }
    if (light.color) {
      fields.push({ kind: 'color', id: fid('lightColor'), label: 'Cor', value: `#${light.color.getHexString()}` });
      handlers.set(fid('lightColor'), (v) => {
        const hex = parseInt((v as string).slice(1), 16);
        if (!Number.isNaN(hex)) light.color?.set(hex);
      });
    }
    if (light.shadow && typeof light.shadow.intensity === 'number') {
      fields.push({ kind: 'number', id: fid('lightShadow'), label: 'Sombra', value: light.shadow.intensity, step: 0.1 });
      handlers.set(fid('lightShadow'), (v) => {
        if (light.shadow) light.shadow.intensity = Math.max(0, Math.min(1, v as number));
      });
    }
    if (fields.length) return { title: 'Luz', fields };
  }
  return null;
}
