/**
 * GLB sintético das ferramentas de animação (SPEC-0766): um `Armature` em escala 0,01 girado 90° em X (como o
 * Mixamo exportado pelo Blender), com `Hips` → `Spine` → `Arm`, um skin com as três juntas, um nó `Prop`
 * fora dele e um segundo nó `Hips` fora do
 * skin (a malha com o nome do osso, como nos kits de terceiros).
 */
import { buildGlb } from '../../electron/renderer/glbAnimations.js'

export const ARMATURE_SCALE = 0.01
/** 90° em torno de X. */
export const X_90: [number, number, number, number] = [Math.SQRT1_2, 0, 0, Math.SQRT1_2]

export function rigGlb(animations?: object[]): Uint8Array {
  const json: Record<string, unknown> = {
    asset: { version: '2.0', generator: 'teste' },
    scene: 0,
    scenes: [{ nodes: [0, 4, 5] }],
    nodes: [
      { name: 'Armature', rotation: X_90, scale: [ARMATURE_SCALE, ARMATURE_SCALE, ARMATURE_SCALE], children: [1] },
      { name: 'Hips', translation: [0, 0, -100], children: [2] },
      { name: 'Spine', translation: [0, 0, -20], children: [3] },
      { name: 'Right Arm', translation: [-20, 0, -20] },
      { name: 'Prop', translation: [1, 0, 0] },
      { name: 'Hips' },
    ],
    skins: [{ joints: [1, 2, 3] }],
  }
  if (animations) json['animations'] = animations
  return buildGlb(json, new Uint8Array(0))
}
