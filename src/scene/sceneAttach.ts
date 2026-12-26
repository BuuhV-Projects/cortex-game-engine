/** Encaixe de nós por socket do kit (ADR-0053, SPEC-0830). */
import { type Object3D } from 'three';
import { kitAssetFor, resolveAttachTransform, type KitManifest } from './Kit.js';
import { debug } from '../core/debug.js';
import { type SceneNode } from './SceneDefinition.js';

/**
 * Resolve os nós com `attach` (encaixe por socket, ADR-0053 §2): em ordem de
 * dependência (alvo antes do dependente), computa a pose que faz os sockets
 * coincidirem (via {@link resolveAttachTransform}) e aplica no `Object3D`.
 *
 * Falha ALTO (lança) em: nó/alvo sem entrada no kit, socket inexistente, alvo
 * ausente, alvo que não é `model`, ou ciclo de attach — nunca silencia numa
 * pose chutada. O override do editor (`overlay.objects[id]`) VENCE o attach:
 * nó movido à mão no editor não é re-encaixado.
 */
export function resolveAttachments(
  placed: SceneNode[],
  byId: Map<string, Object3D>,
  kits: KitManifest | KitManifest[] | undefined,
  overrides: Record<string, unknown>,
): void {
  const pending = placed.filter(
    (n): n is SceneNode & { attach: { socket: string; to: string; toSocket: string } } =>
      typeof (n as { attach?: unknown }).attach === 'object' && (n as { attach?: unknown }).attach !== null,
  );
  if (pending.length === 0) return;

  const nodesById = new Map(placed.map((n) => [n.id, n]));
  const resolved = new Set<string>();
  const visiting = new Set<string>();

  const anchorsDe = (url: string, quem: string) => {
    const asset = kitAssetFor(kits, url);
    if (!asset) {
      throw new Error(
        `buildScene: attach — ${quem} ("${url}") não tem entrada no kit. Passe o kit.json em options.kit (parseKit).`,
      );
    }
    return asset.anchors ?? {};
  };

  const resolve = (node: (typeof pending)[number]): void => {
    if (resolved.has(node.id)) return;
    if (visiting.has(node.id)) throw new Error(`buildScene: ciclo de attach envolvendo "${node.id}"`);
    visiting.add(node.id);

    // Nó movido no editor: a pose salva é final — não re-encaixa.
    if (overrides[node.id]) {
      visiting.delete(node.id);
      resolved.add(node.id);
      return;
    }
    if (node.type !== 'model') {
      throw new Error(`buildScene: attach em "${node.id}" requer nó \`model\` com entrada no kit (tipo: ${node.type})`);
    }
    const targetNode = nodesById.get(node.attach.to);
    if (!targetNode) {
      throw new Error(`buildScene: attach de "${node.id}" aponta pra nó inexistente/deletado "${node.attach.to}"`);
    }
    if (targetNode.type !== 'model') {
      throw new Error(`buildScene: attach de "${node.id}" — alvo "${targetNode.id}" não é nó \`model\` (tipo: ${targetNode.type})`);
    }
    const targetAttach = (targetNode as { attach?: unknown }).attach;
    if (targetAttach) resolve(targetNode as (typeof pending)[number]);

    const obj = byId.get(node.id);
    const targetObj = byId.get(targetNode.id);
    if (!obj || !targetObj) {
      throw new Error(`buildScene: attach de "${node.id}" — objeto não instanciado (nó ou alvo "${targetNode.id}")`);
    }

    const ownAnchors = anchorsDe(node.url, `o nó "${node.id}"`);
    const targetAnchors = anchorsDe(targetNode.url, `o alvo "${targetNode.id}"`);
    const ownAnchor = ownAnchors[node.attach.socket];
    if (!ownAnchor) {
      throw new Error(
        `buildScene: attach — socket "${node.attach.socket}" não existe em "${node.id}" (disponíveis: ${Object.keys(ownAnchors).join(', ') || 'nenhum'})`,
      );
    }
    const targetAnchor = targetAnchors[node.attach.toSocket];
    if (!targetAnchor) {
      throw new Error(
        `buildScene: attach — socket "${node.attach.toSocket}" não existe no alvo "${targetNode.id}" (disponíveis: ${Object.keys(targetAnchors).join(', ') || 'nenhum'})`,
      );
    }

    const pose = resolveAttachTransform(
      {
        position: [targetObj.position.x, targetObj.position.y, targetObj.position.z],
        rotationY: targetObj.rotation.y,
        scale: [targetObj.scale.x, targetObj.scale.y, targetObj.scale.z],
      },
      targetAnchor,
      ownAnchor,
      { rotationY: obj.rotation.y, scale: [obj.scale.x, obj.scale.y, obj.scale.z] },
    );
    obj.position.set(pose.position[0], pose.position[1], pose.position[2]);
    obj.rotation.y = pose.rotationY;
    debug('scene', 'attach:', node.id, `(${node.attach.socket})`, '→', targetNode.id, `(${node.attach.toSocket})`, '=>', pose);

    visiting.delete(node.id);
    resolved.add(node.id);
  };

  for (const n of pending) resolve(n);
}
