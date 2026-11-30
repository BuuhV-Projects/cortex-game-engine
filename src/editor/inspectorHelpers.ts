import type { Object3D, Mesh } from 'three';

/** Gera o id de campo do Inspector a partir de um sufixo (`<objId>:<sufixo>`). */
export type FieldIdFn = (suffix: string) => string;

/** Primeira malha de `obj` (ou dele mesmo), em ordem de travessia. */
export function firstMesh(obj: Object3D): Mesh | null {
  let found: Mesh | null = null;
  obj.traverse((child) => {
    if (!found && (child as Mesh).isMesh) found = child as Mesh;
  });
  return found;
}
