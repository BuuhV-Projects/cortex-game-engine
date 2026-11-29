import type { Object3D } from 'three';
import type { HandlerMap, InspectorContext, InspectorField, InspectorSection } from './EditorModel.js';
import type { FieldIdFn } from './inspectorHelpers.js';

/** Seção **"Terreno"** (pincel de esculpir/texturizar). */
export function describeTerrainSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Terreno (pincel: esculpir altura OU texturizar/pintar) ────────────────────
  const terrainState = ctx.terrainApi?.get(obj) ?? null;
  if (ctx.terrainApi && terrainState) {
    const api = ctx.terrainApi;
    const s = terrainState;
    const paint = s.mode === 'paint';
    const verb = paint ? 'Texturizar' : 'Esculpir';
    const fields: InspectorField[] = [
      { kind: 'button', id: fid('terSculpt'), label: s.sculpting ? '■ Parar pincel' : `${paint ? '🖌' : '⛰'} ${verb}`, variant: s.sculpting ? 'danger' : 'primary' },
      {
        kind: 'select',
        id: fid('terMode'),
        label: 'Modo',
        value: s.mode,
        options: [
          { value: 'sculpt', label: 'Esculpir (altura)' },
          { value: 'paint', label: 'Texturizar (pintar)' },
        ],
      },
      { kind: 'number', id: fid('terRadius'), label: 'Tamanho do pincel', value: s.radius, step: 1 },
      { kind: 'number', id: fid('terStrength'), label: paint ? 'Opacidade' : 'Força', value: s.strength, step: 0.1 },
    ];
    handlers.set(fid('terSculpt'), () => {
      if (s.sculpting) api.stopSculpt();
      else api.startSculpt(obj);
      return { rebuild: true };
    });
    handlers.set(fid('terMode'), (v) => {
      api.setMode(v as 'sculpt' | 'paint');
      return { rebuild: true }; // mostra/esconde os campos de textura
    });
    handlers.set(fid('terRadius'), (v) => {
      const r = Math.max(0.5, Number(v) || s.radius);
      api.setBrush(r, s.strength);
    });
    handlers.set(fid('terStrength'), (v) => {
      const st = Number(v);
      api.setBrush(s.radius, Number.isFinite(st) ? st : s.strength);
    });

    if (paint) {
      // Textura ativa: modal com PREVIEW (padrão — ADR-0073) + importação de arquivo
      // local (copiado pra assets/textures/ e entra na lista). Mostra a textura atual.
      const baseName = (p: string): string => p.split('/').pop() ?? p;
      if (api.pickTexture) {
        fields.push({ kind: 'note', id: fid('terTexCur'), text: s.texture ? `Textura: ${baseName(s.texture)}` : 'Nenhuma textura', tone: 'muted' });
        fields.push({ kind: 'button', id: fid('terPick'), label: '🖼 Escolher textura…' });
        handlers.set(fid('terPick'), () => {
          api.pickTexture!(obj);
        });
      } else {
        // Fallback (sem modal injetado): dropdown simples.
        fields.push({
          kind: 'select', id: fid('terTexture'), label: 'Textura', value: s.texture ?? '',
          options: [{ value: '', label: '— escolha —' }, ...s.textures.map((u) => ({ value: u, label: baseName(u) }))],
        });
        handlers.set(fid('terTexture'), (v) => {
          api.setTexture(obj, v as string);
          return { rebuild: true };
        });
      }
      fields.push({ kind: 'file', id: fid('terImport'), label: '⬆ Importar textura…', accept: 'image/*' });
      handlers.set(fid('terImport'), (v) => {
        try {
          const f = JSON.parse(v as string) as { name?: string; dataUrl?: string };
          if (f.name && f.dataUrl) api.importTexture(obj, f.name, f.dataUrl);
        } catch {
          /* valor inválido do seletor — ignora */
        }
        return { rebuild: true };
      });
      if (s.texture) {
        // Tamanho do tile em METROS (ex.: 3 = grama tileia a cada 3 m). Bem mais intuitivo
        // que "repetições" e ciente da escala do terreno — evita textura esticada.
        fields.push({ kind: 'number', id: fid('terTile'), label: 'Tile (m)', value: Math.round(s.tileMeters * 10) / 10, step: 0.5 });
        handlers.set(fid('terTile'), (v) => {
          const m = Number(v);
          if (Number.isFinite(m) && m > 0) api.setTileSize(obj, m);
        });
      }
      fields.push({ kind: 'note', id: fid('terHint'), text: 'Pincel ligado: CLIQUE/ARRASTE pinta a textura · SHIFT apaga. Até 4 texturas por terreno.', tone: 'muted' });
    } else {
      fields.push({ kind: 'note', id: fid('terHint'), text: 'Pincel ligado: CLIQUE/ARRASTE sobe · segure SHIFT pra abaixar.', tone: 'muted' });
    }
    return { title: 'Terreno', fields };
  }
  return null;
}

/** Seção **"Vegetação"** (pincel de espalhar, SPEC-0077). */
export function describeVegetationSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
): InspectorSection | null {
  // ── Vegetação (pincel de espalhar árvores/grama — SPEC-0077) ───────────────────
  const vegState = ctx.vegetationApi?.get(obj) ?? null;
  if (ctx.vegetationApi && vegState) {
    const api = ctx.vegetationApi;
    const v = vegState;
    const modelName = (u: string): string => (u.split('/').pop() ?? u).replace(/\.glb$/i, '');
    const fields: InspectorField[] = [];
    // Modelo: modal com PREVIEW (thumbnails) quando o picker está injetado; senão dropdown.
    if (api.pickModel) {
      fields.push({ kind: 'note', id: fid('vegModelCur'), text: `Modelo: ${v.model ? modelName(v.model) : 'Placeholder'}`, tone: 'muted' });
      fields.push({ kind: 'button', id: fid('vegPick'), label: '🖼 Escolher modelo…' });
    } else {
      fields.push({
        kind: 'select', id: fid('vegModel'), label: 'Modelo', value: v.model,
        options: [{ value: '', label: 'Placeholder' }, ...v.models.map((u) => ({ value: u, label: modelName(u) }))],
      });
    }
    fields.push(
      { kind: 'button', id: fid('vegPaint'), label: v.painting ? '■ Parar pincel' : '🌳 Espalhar', variant: v.painting ? 'danger' : 'primary' });
    fields.push(
      { kind: 'number', id: fid('vegRadius'), label: 'Tamanho do pincel', value: v.radius, step: 1 },
      { kind: 'number', id: fid('vegDensity'), label: 'Densidade', value: v.density, step: 1 },
      { kind: 'number', id: fid('vegScaleMin'), label: 'Escala mín.', value: v.scaleMin, step: 0.1 },
      { kind: 'number', id: fid('vegScaleMax'), label: 'Escala máx.', value: v.scaleMax, step: 0.1 },
      { kind: 'checkbox', id: fid('vegCollide'), label: 'Colisão (player não atravessa)', value: v.collide },
      // (a contagem viva NÃO entra como nota: o texto mudaria a cada pincelada e forçaria
      //  o inspector da IDE a reconstruir, derrubando o input que você está editando.)
    );
    handlers.set(fid('vegModel'), (val) => {
      api.setModel(obj, String(val));
    });
    handlers.set(fid('vegPick'), () => api.pickModel?.(obj));
    handlers.set(fid('vegCollide'), (val) => {
      api.setCollide(obj, val === true || val === 'true');
    });
    handlers.set(fid('vegPaint'), () => {
      if (v.painting) api.stopPaint();
      else api.startPaint(obj);
      return { rebuild: true };
    });
    handlers.set(fid('vegRadius'), (val) => {
      const r = Math.max(0.5, Number(val) || v.radius);
      api.setBrush(r, v.density);
    });
    handlers.set(fid('vegDensity'), (val) => {
      const d = Math.max(1, Number(val) || v.density);
      api.setBrush(v.radius, d);
    });
    handlers.set(fid('vegScaleMin'), (val) => {
      const n = Number(val);
      if (Number.isFinite(n)) api.setScale(n, v.scaleMax);
    });
    handlers.set(fid('vegScaleMax'), (val) => {
      const n = Number(val);
      if (Number.isFinite(n)) api.setScale(v.scaleMin, n);
    });
    if (v.painting) {
      fields.push({ kind: 'note', id: fid('vegHint'), text: 'Pincel ligado: CLIQUE/ARRASTE espalha · segure SHIFT pra apagar.', tone: 'muted' });
    }
    return { title: 'Vegetação', fields };
  }
  return null;
}
