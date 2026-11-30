import type { Object3D } from 'three';
import type { HandlerMap, InspectorContext, InspectorField, InspectorSection } from './EditorModel.js';
import type { FieldIdFn } from './inspectorHelpers.js';

/** Seção **"Forma"** (blockout ProBuilder, SPEC-0071). */
export function describeShapeSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Forma (blockout — ProBuilder, SPEC-0071) ──────────────────────────────────
  // Nó `mesh`: edita os parâmetros da receita (regenera ao vivo) ou reseta a
  // edição de elementos. Some quando o objeto não é um mesh editável.
  const meshState = ctx.meshApi?.get(obj) ?? null;
  if (ctx.meshApi && meshState) {
    const api = ctx.meshApi;
    const fields: InspectorField[] = [];
    if (meshState.edited) {
      // Geometria editada por vértice/face: a receita ficou "detached".
      fields.push({ kind: 'note', id: fid('shapeEdited'), text: 'Malha editada por elemento.', tone: 'info' });
      fields.push({ kind: 'button', id: fid('shapeReset'), label: '↺ Resetar forma', variant: 'danger' });
      handlers.set(fid('shapeReset'), () => {
        api.resetGeometry(obj);
        return { rebuild: true };
      });
    } else if (meshState.kind) {
      for (const p of meshState.params) {
        const pid = fid(`shapeP_${p.key}`);
        // Medidas em metros (engine trabalha em metros); contagens (lados/degraus) não.
        const label = p.int ? p.label : `${p.label} (m)`;
        fields.push({ kind: 'number', id: pid, label, value: p.value, step: p.step ?? (p.int ? 1 : 0.25) });
        handlers.set(pid, (v) => {
          let n = Number(v);
          if (!Number.isFinite(n)) return;
          if (p.int) n = Math.round(n);
          if (p.min !== undefined) n = Math.max(p.min, n);
          if (p.max !== undefined) n = Math.min(p.max, n);
          api.setParam(obj, p.key, n);
        });
      }
    }
    // Edição de elementos (Fase 2): botões de modo + extrudar. Só quando o
    // MeshEditSystem está ligado (api.editMode presente).
    if (api.editMode && api.setEditMode) {
      const cur = api.editMode(obj);
      const modeBtn = (mode: 'vertex' | 'edge' | 'face', label: string): void => {
        const bid = fid(`meshMode_${mode}`);
        fields.push({ kind: 'button', id: bid, label: cur === mode ? `● ${label}` : label, variant: cur === mode ? 'primary' : 'normal' });
        handlers.set(bid, () => {
          api.setEditMode!(obj, cur === mode ? 'object' : mode);
          return { rebuild: true };
        });
      };
      fields.push({ kind: 'note', id: fid('meshEditNote'), text: 'Editar elementos:', tone: 'muted' });
      modeBtn('vertex', 'Vértice');
      modeBtn('edge', 'Aresta');
      modeBtn('face', 'Face');
      if (cur === 'face' && api.extrudeSelected) {
        fields.push({ kind: 'button', id: fid('meshExtrude'), label: '⬆ Extrudar face', variant: 'normal' });
        handlers.set(fid('meshExtrude'), () => {
          api.extrudeSelected!();
          return { rebuild: true };
        });
      }
    }

    if (fields.length) return { title: 'Forma', fields };
  }
  return null;
}

/** Seção **"Veículo"** (ADR-0081). */
export function describeVehicleSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Veículo (motor/freio/suspensão/centro de massa — ADR-0081) ───────────────
  const vehState = ctx.vehicleApi?.get(obj) ?? null;
  if (ctx.vehicleApi && vehState) {
    const api = ctx.vehicleApi;
    // Só os campos numéricos (layers é objeto de áudios, tratado à parte).
    type NumKey = Exclude<keyof typeof vehState, 'layers'>;
    const num = (key: NumKey, label: string, step: number): InspectorField => {
      const fieldId = fid(`veh_${key}`);
      handlers.set(fieldId, (v) => {
        const n = Number(v);
        if (Number.isFinite(n)) api.set(obj, key, n);
      });
      return { kind: 'number', id: fieldId, label, value: vehState[key], step };
    };
    const vehFields: InspectorField[] = [
      num('engineForce', 'Força do motor', 100),
      num('maxBrake', 'Freio', 5),
      num('handbrakeForce', 'Freio de mão', 5),
      num('rollingResistance', 'Freio-motor', 1),
      num('maxSteer', 'Esterço máx. (rad)', 0.05),
      num('frictionSlip', 'Aderência (grip)', 0.5),
      num('suspensionStiffness', 'Suspensão: rigidez', 1),
      num('suspensionRestLength', 'Suspensão: altura', 0.05),
      num('maxSuspensionTravel', 'Suspensão: curso', 0.05),
      num('suspensionRelaxation', 'Suspensão: amortec. (retorno)', 0.1),
      num('suspensionCompression', 'Suspensão: amortec. (compressão)', 0.1),
      num('comZ', 'Centro de massa: frente/trás', 0.05),
      num('comY', 'Centro de massa: altura', 0.05),
      num('yawInertiaScale', 'Agilidade na curva (↓ vira mais fácil)', 0.05),
      num('mass', 'Massa (kg)', 50),
      num('maxSpeed', 'Velocímetro máx. (km/h)', 10),
    ];
    // Áudio do motor EM CAMADAS: um slot por faixa (on/off × RPM). Cada FileField importa
    // pro projeto e mostra o arquivo associado.
    const soundSlots: Array<[string, string]> = [
      ['onLow', 'Motor on / baixa'], ['onMid', 'Motor on / média'], ['onHigh', 'Motor on / alta'],
      ['offLow', 'Solto / baixa'], ['offMid', 'Solto / média'], ['offHigh', 'Solto / alta'], ['offVeryHigh', 'Solto / muito alta'],
    ];
    vehFields.push({ kind: 'note', id: fid('vehSndHdr'), text: 'Som do motor (camadas):', tone: 'muted' });
    for (const [slot, label] of soundSlots) {
      const cur = vehState.layers[slot] ? vehState.layers[slot]!.split('/').pop() : '—';
      vehFields.push({ kind: 'file', id: fid(`snd_${slot}`), label: `${label}: ${cur}`, accept: 'audio/*' });
      handlers.set(fid(`snd_${slot}`), (v) => {
        const f = JSON.parse(v as string) as { name?: string; dataUrl?: string };
        if (f.name && f.dataUrl) api.importSound(obj, slot, f.name, f.dataUrl);
        return { rebuild: true };
      });
    }
    return { title: 'Veículo', fields: vehFields };
  }
  return null;
}

/** Seção **"Underlay"** (imagem de referência). */
export function describeUnderlaySection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Underlay (imagem de referência pra blockout) ─────────────────────────────
  const underlayState = ctx.underlayApi?.get(obj) ?? null;
  if (ctx.underlayApi && underlayState) {
    const api = ctx.underlayApi;
    const fields: InspectorField[] = [];
    const imgName = underlayState.image ? underlayState.image.split('/').pop() : '(nenhuma)';
    fields.push({ kind: 'note', id: fid('ulImg'), text: `Imagem: ${imgName}`, tone: 'muted' });
    fields.push({ kind: 'file', id: fid('ulPick'), label: '⬆ Escolher imagem…', accept: 'image/*' });
    handlers.set(fid('ulPick'), (v) => {
      const f = JSON.parse(v as string) as { name?: string; dataUrl?: string };
      if (f.name && f.dataUrl) api.importImage(obj, f.name, f.dataUrl);
      return { rebuild: true };
    });
    fields.push({ kind: 'number', id: fid('ulOpacity'), label: 'Opacidade', value: underlayState.opacity, step: 0.05 });
    handlers.set(fid('ulOpacity'), (v) => {
      const n = Number(v);
      if (Number.isFinite(n)) api.setOpacity(obj, n);
    });
    fields.push({ kind: 'number', id: fid('ulHeight'), label: 'Altura (m)', value: underlayState.height, step: 0.05 });
    handlers.set(fid('ulHeight'), (v) => {
      const n = Number(v);
      if (Number.isFinite(n)) api.setHeight(obj, n);
    });
    return { title: 'Underlay', fields };
  }
  return null;
}

/** Seção **"Scripts"** (ADR-0085). */
export function describeScriptsSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Scripts (componentes anexáveis estilo MonoBehaviour — ADR-0085) ───────────
  if (ctx.scriptApi) {
    const api = ctx.scriptApi;
    const st = api.get(obj);
    const sf: InspectorField[] = [];
    st.scripts.forEach((s, i) => {
      sf.push({ kind: 'note', id: fid(`scrHdr_${i}`), text: `▸ ${s.type}`, tone: 'info' });
      for (const f of s.fields) {
        const fieldId = fid(`scr_${i}_${f.name}`);
        if (f.type === 'number') {
          sf.push({ kind: 'number', id: fieldId, label: f.label, value: Number(f.value) || 0, step: 0.1 });
          handlers.set(fieldId, (v) => {
            const n = Number(v);
            if (Number.isFinite(n)) api.setField(obj, i, f.name, n);
          });
        } else if (f.type === 'boolean') {
          sf.push({ kind: 'checkbox', id: fieldId, label: f.label, value: f.value === true });
          handlers.set(fieldId, (v) => api.setField(obj, i, f.name, v === true || v === 'true'));
        } else if (f.type === 'select') {
          sf.push({ kind: 'select', id: fieldId, label: f.label, value: String(f.value ?? ''), options: (f.options ?? []).map((o) => ({ value: o, label: o })) });
          handlers.set(fieldId, (v) => api.setField(obj, i, f.name, String(v)));
        } else if (f.type === 'vector3') {
          const arr = Array.isArray(f.value) ? (f.value as number[]) : [0, 0, 0];
          sf.push({ kind: 'vec3', id: fieldId, label: f.label, value: [arr[0] ?? 0, arr[1] ?? 0, arr[2] ?? 0] });
          handlers.set(fieldId, (v) => api.setField(obj, i, f.name, v));
        } else {
          // string/asset: sem widget de texto/upload por ora (fase 2 do Inspector de scripts)
          sf.push({ kind: 'note', id: fieldId, text: `${f.label}: ${String(f.value ?? '')} (editar no JSON)`, tone: 'muted' });
        }
      }
      const delId = fid(`scrDel_${i}`);
      sf.push({ kind: 'button', id: delId, label: `✕ Remover ${s.type}`, variant: 'danger' });
      handlers.set(delId, () => {
        api.removeScript(obj, i);
        return { rebuild: true };
      });
    });
    if (api.pickScript) {
      // Estilo Unity: botão abre um modal COM BUSCA listando os scripts do projeto.
      const addId = fid('scrAdd');
      sf.push({ kind: 'button', id: addId, label: '➕ Adicionar Componente (Script)…', variant: 'primary' });
      handlers.set(addId, () => {
        api.pickScript?.(obj);
      });
    } else if (st.available.length) {
      // Fallback (sem modal injetado): dropdown simples.
      const addId = fid('scrAdd');
      sf.push({
        kind: 'select',
        id: addId,
        label: '+ Adicionar Script',
        value: '',
        options: [{ value: '', label: '— escolher —' }, ...st.available.map((n) => ({ value: n, label: n }))],
      });
      handlers.set(addId, (v) => {
        if (v) {
          api.addScript(obj, String(v));
          return { rebuild: true };
        }
        return undefined;
      });
    } else {
      sf.push({ kind: 'note', id: fid('scrNone'), text: 'Nenhum script no projeto (crie em scripts/*.ts).', tone: 'muted' });
    }
    return { title: 'Scripts', fields: sf };
  }
  return null;
}
