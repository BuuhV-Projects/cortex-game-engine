import { Vector3, type Camera, type Object3D } from 'three';
import { System } from '../ecs/System.js';
import type { Entity } from '../ecs/Entity.js';
import { applyVegetationCulls, updateVegetationCulls, vegetationGeneration } from '../scene/vegetationCull.js';

/**
 * **Corte por distância da vegetação** (SPEC-0806, ADR-0805): a cada tick passa a posição de mundo da câmera às
 * vegetações com corte ligado (campo `cull` do nó `vegetation` ou `Vegetation.setDistanceCull`). Opcional: sem este
 * sistema a vegetação com corte desenha tudo, como antes. Custo zero quando nenhuma tem corte.
 *
 * Aceita a câmera ou uma função que a devolve a cada tick: assim o corte segue a câmera que desenha o quadro (a do
 * editor no F2, a de inspeção numa captura). Com `root` (a cena), liga sozinho o `cull` dos nós `vegetation` montados
 * pelo `buildScene` — e de novo quando uma vegetação nasce ou é descartada.
 *
 * @example
 * game.world.addSystem(new VegetationCullSystem(game.camera, game.scene.getThreeScene()))
 * game.world.addSystem(new VegetationCullSystem(() => (game.inspect.active ? game.inspect.camera : game.renderCamera)))
 */
export class VegetationCullSystem extends System {
  static override requiredComponents = [];
  override readonly profileLabel = 'VegetationCullSystem';
  private readonly position = new Vector3();
  /** Geração das vegetações na última aplicação dos nós (−1 = ainda não aplicou). */
  private appliedGeneration = -1;

  /**
   * @param camera - A câmera de onde se mede a distância, ou uma função que a devolve a cada tick.
   * @param root - Opcional: a cena; os nós `vegetation` com `cull` dentro dela são ligados automaticamente.
   */
  constructor(
    private readonly camera: Camera | (() => Camera),
    private readonly root: Object3D | null = null,
  ) {
    super();
  }

  update(_entities: Entity[], _deltaTime: number): void {
    // reaplica quando uma vegetação nasce ou é descartada em qualquer ponto da árvore (aninhada num grupo inclusive)
    if (this.root && vegetationGeneration() !== this.appliedGeneration) {
      applyVegetationCulls(this.root);
      this.appliedGeneration = vegetationGeneration();
    }
    const camera = typeof this.camera === 'function' ? this.camera() : this.camera;
    camera.getWorldPosition(this.position);
    updateVegetationCulls(this.position);
  }
}
