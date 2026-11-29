import type { SceneDefinition, SceneNode } from './SceneDefinition.js';
import { pbrTuningOf } from './pbrTuning.js';

/**
 * **Padrão PBR da cena** (SPEC-0781): resolve o `materialDefaults` de cada
 * definição nos nós `model` (`.glb`) dela que não declaram `material` — eles
 * passam a ter `{ type: 'standard', ...materialDefaults }`. O `material` do nó
 * vence, e o overlay do editor (`data.material[id]`) vence os dois no
 * `buildScene` (`overlay ?? nó`). Sem `materialDefaults` (ou sem campo), a
 * definição volta como está.
 *
 * Roda ANTES do `buildScene`: o material tem de estar no nó quando o build o
 * aplica, antes da fusão estática e do pré-aquecimento (no host nativo a fusão
 * agrupa por material — ajustar depois não alcançaria as malhas fundidas).
 *
 * @example
 * ```ts
 * const defs = withMaterialDefaults([level] as unknown as SceneDefinition[]);
 * await buildScene(game.scene, defs, { overlay, renderer: game.renderer, world: game.world });
 * ```
 */
export function withMaterialDefaults(defs: readonly SceneDefinition[]): SceneDefinition[] {
  return defs.map((def) => {
    const tuning = def.materialDefaults ? pbrTuningOf(def.materialDefaults) : null;
    if (!tuning) return def;
    const nodes = def.nodes.map((node): SceneNode =>
      node.type === 'model' && !node.material ? { ...node, material: { type: 'standard', ...tuning } } : node,
    );
    return { ...def, nodes };
  });
}
