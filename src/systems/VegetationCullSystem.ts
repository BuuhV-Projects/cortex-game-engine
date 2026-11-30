import { Vector3, type Camera } from 'three';
import { System } from '../ecs/System.js';
import type { Entity } from '../ecs/Entity.js';
import { updateVegetationCulls } from '../scene/vegetationCull.js';

/**
 * **Corte por distância da vegetação** (SPEC-0806, ADR-0805): a cada tick passa a posição de mundo da câmera às
 * vegetações com corte ligado (campo `cull` do nó `vegetation` ou `Vegetation.setDistanceCull`). Opcional: sem este
 * sistema a vegetação com corte desenha tudo, como antes. Custo zero quando nenhuma tem corte.
 *
 * Aceita a câmera ou uma função que a devolve a cada tick: assim o corte segue a câmera que desenha o quadro (a do
 * editor no F2, a de inspeção numa captura).
 *
 * @example
 * game.world.addSystem(new VegetationCullSystem(game.camera))
 * game.world.addSystem(new VegetationCullSystem(() => (game.inspect.active ? game.inspect.camera : game.renderCamera)))
 */
export class VegetationCullSystem extends System {
  static override requiredComponents = [];
  private readonly position = new Vector3();

  /** @param camera - A câmera de onde se mede a distância, ou uma função que a devolve a cada tick. */
  constructor(private readonly camera: Camera | (() => Camera)) {
    super();
  }

  update(_entities: Entity[], _deltaTime: number): void {
    const camera = typeof this.camera === 'function' ? this.camera() : this.camera;
    camera.getWorldPosition(this.position);
    updateVegetationCulls(this.position);
  }
}
