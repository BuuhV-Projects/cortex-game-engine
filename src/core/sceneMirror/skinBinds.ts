/**
 * Bind dos `SkinnedMesh` em dia com o `matrixWorld` do espelho (SPEC-0782).
 *
 * Com o espelho, o `matrixWorld` vem do C++ e o `SkinnedMesh.updateMatrixWorld`
 * do `three` não roda: o `bindMatrixInverse` (modo `attached`) ficaria com a
 * matriz do carregamento e o personagem sairia com translação e giro em dobro.
 * Este registro refaz, por quadro e só para as malhas skinadas visíveis, o
 * mesmo inverso que o `three` refaria.
 */
import { AttachedBindMode, type Matrix4, type Object3D } from 'three';

/** O pedaço do `SkinnedMesh` que o passo usa. */
interface SkinnedNode extends Object3D {
  isSkinnedMesh: true;
  bindMode: string;
  bindMatrixInverse: Matrix4;
}

function isSkinned(objeto: Object3D): objeto is SkinnedNode {
  return (objeto as Partial<SkinnedNode>).isSkinnedMesh === true;
}

export class SkinBindSync {
  /** Arrays paralelos (malha, slot): iteração por índice, sem iterador por quadro. */
  private readonly _meshes: SkinnedNode[] = [];
  private readonly _slots: number[] = [];
  private readonly _posicao = new Map<Object3D, number>();

  /** Quantas malhas skinadas estão registradas. */
  get size(): number {
    return this._meshes.length;
  }

  /** Registra o nó se ele for `SkinnedMesh` (O(1)). */
  track(objeto: Object3D, slot: number): void {
    if (!isSkinned(objeto) || this._posicao.has(objeto)) return;
    this._posicao.set(objeto, this._meshes.length);
    this._meshes.push(objeto);
    this._slots.push(slot);
  }

  /** Tira o nó do registro: troca com o último (O(1)). */
  untrack(objeto: Object3D): void {
    const i = this._posicao.get(objeto);
    if (i === undefined) return;
    this._posicao.delete(objeto);
    const ultimo = this._meshes.length - 1;
    if (i !== ultimo) {
      const movida = this._meshes[ultimo]!;
      this._meshes[i] = movida;
      this._slots[i] = this._slots[ultimo]!;
      this._posicao.set(movida, i);
    }
    this._meshes.pop();
    this._slots.pop();
  }

  clear(): void {
    this._meshes.length = 0;
    this._slots.length = 0;
    this._posicao.clear();
  }

  /**
   * Refaz `bindMatrixInverse = inverse(matrixWorld)` nas malhas `attached`
   * visíveis (própria e ancestrais, pelo contador do espelho).
   *
   * @param ocultoAcima - Ancestrais ocultos por slot (`MirrorSlots._ocultoAcima`).
   * @returns Quantas malhas foram acertadas.
   */
  sync(ocultoAcima: Uint16Array): number {
    let feitas = 0;
    const malhas = this._meshes;
    for (let i = 0; i < malhas.length; i++) {
      const malha = malhas[i]!;
      if (!malha.visible || ocultoAcima[this._slots[i]!]! > 0 || malha.bindMode !== AttachedBindMode) continue;
      malha.bindMatrixInverse.copy(malha.matrixWorld).invert();
      feitas++;
    }
    return feitas;
  }
}
