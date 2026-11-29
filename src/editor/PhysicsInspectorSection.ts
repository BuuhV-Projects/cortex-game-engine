import type { Object3D } from 'three';
import type { ColliderShape2D } from '../components/Collider2DComponent.js';
import type { BodyType } from '../scene/SceneBuilder.js';
import type { RapierBodyType } from '../components/RapierBodyComponent.js';
import type { ColliderApi } from './EditorInspector.js';
import type { HandlerMap, InspectorContext, InspectorField, InspectorSection } from './EditorModel.js';
import type { FieldIdFn } from './inspectorHelpers.js';

/** Seção **"Física"** (ou o fallback **"Collider"** sem `physicsApi`). */
export function describePhysicsSection(
  obj: Object3D,
  ctx: InspectorContext,
  fid: FieldIdFn,
  handlers: HandlerMap,
  /** Conjunto multi-selecionado (aplica em lote); `null` = seleção simples. */
  multi: readonly Object3D[] | null,
): InspectorSection | null {
  // ── Física: tipo de corpo (Nenhum/Estático/Character), estilo UPBGE ───────────
  // O "Tipo" é a fonte autoritativa e fica SEMPRE editável — inclusive pra
  // remover/trocar física cravada no código/level.json (SPEC-0058). Estático reusa
  // a autoria de Collider2D; Character mostra os params da cápsula.
  if (ctx.physicsApi) {
    const papi = ctx.physicsApi;
    const fields: InspectorField[] = [];
    const isSceneNode = obj.userData?.['cortexSceneNode'] === true;
    if (!obj.name) {
      fields.push({ kind: 'note', id: fid('physNoName'), text: 'Dê um nome ao objeto pra definir física.', tone: 'muted' });
    } else if (!isSceneNode) {
      // Objeto criado em CÓDIGO (não é nó da cena): autorar física aqui não persiste
      // (o buildScene só reconcilia nós). Bloqueia pra não enganar o usuário.
      fields.push({
        kind: 'note',
        id: fid('physNotNode'),
        text: 'Criado em código — a física deste objeto não é editável aqui. Pra editar no Inspector, declare-o como nó da cena (collider/player/character/rapierBody no level.json).',
        tone: 'muted',
      });
    } else {
      const ps = papi.get(obj);
      fields.push({
        kind: 'select',
        id: fid('physType'),
        label: 'Tipo de corpo',
        value: ps.type,
        options: [
          { value: 'none', label: 'Nenhum' },
          { value: 'static', label: 'Estático (sólido)' },
          { value: 'character', label: 'Character' },
          { value: 'rigid', label: 'Rígido (Rapier)' },
        ],
      });
      handlers.set(fid('physType'), (v) => {
        // Multi-seleção: aplica o tipo a todos os selecionados que são nós de cena
        // nomeados (mesmo gate do primário) — ex.: marcar 10 paredes como Estático.
        const physTargets = multi
          ? multi.filter((t) => t.name && t.userData?.['cortexSceneNode'] === true)
          : [obj];
        for (const t of physTargets) papi.setType(t, v as BodyType);
        return { rebuild: true };
      });

      if (ps.type === 'character') {
        const c = ps.character;
        fields.push(
          { kind: 'number', id: fid('chRadius'), label: 'Raio (cápsula)', value: c.radius, step: 0.05 },
          { kind: 'number', id: fid('chHeight'), label: 'Altura', value: c.height, step: 0.1 },
          { kind: 'number', id: fid('chStep'), label: 'Sobe degrau até', value: c.stepHeight, step: 0.05 },
          { kind: 'number', id: fid('chJump'), label: 'Força do pulo', value: c.jumpForce, step: 0.5 },
          { kind: 'number', id: fid('chFall'), label: 'Queda máxima', value: c.fallSpeedMax, step: 1 },
          { kind: 'number', id: fid('chJumps'), label: 'Pulos máx.', value: c.maxJumps, step: 1 },
          { kind: 'number', id: fid('chGround'), label: 'Piso de segurança (Y)', value: c.groundY, step: 0.1 },
          { kind: 'note', id: fid('chHint'), text: 'Cai pela gravidade e pousa na GEOMETRIA real embaixo (terreno/tiles/plataformas) — coloque ele no alto pra ver cair. "Piso de segurança (Y)" é a rede caso não haja nada embaixo. Pula no espaço (no Play). "Sobe degrau até" = altura máx. de obstáculo que sobe andando.', tone: 'muted' },
        );
        handlers.set(fid('chRadius'), (v) => papi.setCharacter(obj, { radius: Math.max(0.05, Number(v) || c.radius) }));
        handlers.set(fid('chHeight'), (v) => papi.setCharacter(obj, { height: Math.max(0.1, Number(v) || c.height) }));
        handlers.set(fid('chStep'), (v) => papi.setCharacter(obj, { stepHeight: Math.max(0, Number(v) || 0) }));
        handlers.set(fid('chJump'), (v) => papi.setCharacter(obj, { jumpForce: Math.max(0, Number(v) || 0) }));
        handlers.set(fid('chFall'), (v) => papi.setCharacter(obj, { fallSpeedMax: Math.max(0.1, Number(v) || c.fallSpeedMax) }));
        handlers.set(fid('chJumps'), (v) => papi.setCharacter(obj, { maxJumps: Math.max(0, Math.round(Number(v) || 0)) }));
        handlers.set(fid('chGround'), (v) => papi.setCharacter(obj, { groundY: Number(v) || 0 }));
      } else if (ps.type === 'rigid') {
        // Corpo rígido do Rapier: física dinâmica 3D (cai/empilha/empurra).
        fields.push(
          {
            kind: 'select',
            id: fid('rbType'),
            label: 'Corpo',
            value: ps.rapier.bodyType,
            options: [
              { value: 'dynamic', label: 'Dinâmico (cai/empurra)' },
              { value: 'fixed', label: 'Fixo (chão/parede)' },
              { value: 'kinematic', label: 'Cinemático (você move)' },
            ],
          },
          { kind: 'note', id: fid('rbHint'), text: 'Física dinâmica de verdade (Rapier): cai, empilha e empurra. Só simula no Play. A forma do collider é a caixa do objeto (auto).', tone: 'muted' },
        );
        handlers.set(fid('rbType'), (v) => papi.setRapier(obj, { bodyType: v as RapierBodyType }));
      } else if (ps.type === 'static' && ctx.colliderApi) {
        // Estático reusa a autoria de Collider2D (forma/tamanho/offset/sólido). Mesmo
        // se veio do código, é editável: editar grava no overlay (que vence o código).
        describeColliderFields(ctx.colliderApi, obj, fid, fields, handlers, true);
      } else if (ps.type === 'none') {
        fields.push({ kind: 'note', id: fid('physNone'), text: 'Sem física — nada colide com este objeto.', tone: 'muted' });
      }
    }
    return { title: 'Física', fields };
  } else if (ctx.colliderApi) {
    // Fallback (sem physicsApi): a seção Collider clássica.
    const fields: InspectorField[] = [];
    describeColliderFields(ctx.colliderApi, obj, fid, fields, handlers, false);
    return { title: 'Collider', fields };
  }
  return null;
}

/**
 * Constrói os campos de **autoria de Collider2D** (forma/tamanho/offset/sólido,
 * heightfield, add/remover) no array `fields` + registra handlers. Usado pela seção
 * **Física** (sub-tipo Estático) e pelo fallback Collider clássico. `allowEditLocked`:
 * quando `true`, um collider definido no código aparece **editável** (a edição grava
 * no overlay, que vence o código) em vez de read-only.
 */
function describeColliderFields(
  api: ColliderApi,
  obj: Object3D,
  fid: (suffix: string) => string,
  fields: InspectorField[],
  handlers: HandlerMap,
  allowEditLocked: boolean,
): void {
  const cs = obj.name ? api.get(obj) : null;

  if (!obj.name) {
    fields.push({ kind: 'note', id: fid('cldNoName'), text: 'Dê um nome ao objeto pra poder adicionar um collider.', tone: 'muted' });
    return;
  }
  if (cs === null) {
      fields.push(
        { kind: 'button', id: fid('cldAdd'), label: '+ Adicionar collider' },
        { kind: 'button', id: fid('cldAutoHf'), label: '⤓ Auto-traçar chão (heightfield)' },
        { kind: 'button', id: fid('cldDrawHf'), label: '✎ Desenhar chão (heightfield)' },
      );
      handlers.set(fid('cldAdd'), () => {
        api.add(obj);
        return { rebuild: true };
      });
      handlers.set(fid('cldAutoHf'), () => {
        api.autoHeightfield(obj);
        return { rebuild: true };
      });
      handlers.set(fid('cldDrawHf'), () => api.startHeightfield(obj));
    } else if (cs.locked && !allowEditLocked) {
      const kind = cs.oneWay ? 'one-way' : cs.solid ? 'sólido' : 'não-sólido';
      const shp =
        cs.shape === 'circle' ? 'círculo'
        : cs.shape === 'capsule' ? 'cápsula'
        : cs.shape === 'heightfield' ? 'perfil'
        : 'caixa';
      fields.push(
        { kind: 'note', id: fid('cldInfo'), text: `${shp} ${cs.width.toFixed(2)}×${cs.height.toFixed(2)} · ${kind}`, tone: 'info' },
        { kind: 'note', id: fid('cldLocked'), text: 'definido no código', tone: 'muted' },
      );
    } else if (cs.shape === 'heightfield') {
      fields.push(
        { kind: 'note', id: fid('hfInfo'), text: `Perfil de chão — ${cs.pointCount} ponto(s).`, tone: 'info' },
        { kind: 'note', id: fid('hfHint'), text: 'No modo desenho: clique adiciona · arraste um ponto pra mover · Backspace desfaz · Enter finaliza.', tone: 'muted' },
        { kind: 'button', id: fid('hfEdit'), label: '✎ Editar / desenhar pontos' },
        { kind: 'button', id: fid('cldRemove'), label: 'Remover collider', variant: 'danger' },
      );
      handlers.set(fid('hfEdit'), () => api.startHeightfield(obj));
      handlers.set(fid('cldRemove'), () => {
        api.remove(obj);
        return { rebuild: true };
      });
    } else {
      fields.push({
        kind: 'select',
        id: fid('cldShape'),
        label: 'Forma',
        value: cs.shape,
        options: [
          { value: 'box', label: 'Caixa' },
          { value: 'circle', label: 'Círculo' },
          { value: 'capsule', label: 'Cápsula' },
        ],
      });
      handlers.set(fid('cldShape'), (v) => {
        api.update(obj, { shape: v as ColliderShape2D });
        return { rebuild: true }; // labels de tamanho mudam conforme a forma
      });

      fields.push({
        kind: 'number',
        id: fid('cldW'),
        label: cs.shape === 'box' ? 'Largura' : 'Diâmetro',
        value: cs.width,
        step: 0.1,
      });
      handlers.set(fid('cldW'), (v) => api.update(obj, { width: Math.max(0.01, v as number) }));

      if (cs.shape !== 'circle') {
        fields.push({ kind: 'number', id: fid('cldH'), label: 'Altura', value: cs.height, step: 0.1 });
        handlers.set(fid('cldH'), (v) => api.update(obj, { height: Math.max(0.01, v as number) }));
      }

      fields.push(
        { kind: 'number', id: fid('cldOx'), label: 'Offset X', value: cs.offsetX, step: 0.1 },
        { kind: 'number', id: fid('cldOy'), label: 'Offset Y', value: cs.offsetY, step: 0.1 },
        { kind: 'checkbox', id: fid('cldSolid'), label: 'Sólido', value: cs.solid },
        { kind: 'checkbox', id: fid('cldOneWay'), label: 'One-way', value: cs.oneWay },
        { kind: 'button', id: fid('cldRemove'), label: 'Remover collider', variant: 'danger' },
      );
      handlers.set(fid('cldOx'), (v) => api.update(obj, { offsetX: v as number }));
      handlers.set(fid('cldOy'), (v) => api.update(obj, { offsetY: v as number }));
      handlers.set(fid('cldSolid'), (v) => api.update(obj, { solid: v as boolean }));
      handlers.set(fid('cldOneWay'), (v) => api.update(obj, { oneWay: v as boolean }));
      handlers.set(fid('cldRemove'), () => {
        api.remove(obj);
        return { rebuild: true };
      });
    }
}
