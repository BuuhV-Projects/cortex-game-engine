import { sanitizeNodeName } from '../../electron/renderer/glbAnimations.js'
import { mat4Identity, mat4Mul, nodeMatrix, type GltfNode, type Mat4 } from '../assets/measureGlb.js'
import { IDENTITY, matScale, quatFromMat, quatMul, rotateVec, type Quat, type Vec3 } from './quat.js'

/**
 * Os nós de um GLB com a pose de descanso no espaço do modelo (SPEC-0764): o que o `anim_skeleton` mostra e o que
 * o assar das poses usa para levar um giro dos eixos do modelo para o local do nó.
 */

/** Um nó do GLB na pose de descanso. */
export interface RigNode {
  index: number
  /** Nome como o three o guarda nas faixas (`sanitizeNodeName`); '' sem nome. */
  name: string
  /** Índice do pai, ou `null` na raiz. */
  parent: number | null
  /** É junta de algum skin. */
  joint: boolean
  rest: { translation: Vec3; rotation: Quat; scale: Vec3 }
  /** Posição no espaço do modelo (m). */
  worldPosition: Vec3
  /** Giro no espaço do modelo. */
  worldRotation: Quat
  parentWorldRotation: Quat
  /** Escala de mundo do pai (a média dos eixos: a conta assume escala uniforme). */
  parentWorldScale: number
}

interface RigJson {
  nodes?: GltfNode[]
  skins?: Array<{ joints?: number[] }>
}

const AXES = 3
const TRANSLATION_COLUMN = 12

/** TRS de descanso do nó (o `matrix`, quando é ele que vem, é decomposto). */
function restOf(n: GltfNode): RigNode['rest'] {
  if (n.matrix) {
    const m = n.matrix
    return { translation: [m[TRANSLATION_COLUMN]!, m[TRANSLATION_COLUMN + 1]!, m[TRANSLATION_COLUMN + 2]!], rotation: quatFromMat(m), scale: matScale(m) }
  }
  return {
    translation: (n.translation ?? [0, 0, 0]) as Vec3,
    rotation: (n.rotation ?? IDENTITY) as Quat,
    scale: (n.scale ?? [1, 1, 1]) as Vec3,
  }
}

/** Lê todos os nós do GLB (na ordem do arquivo), com a pose de descanso acumulada a partir das raízes. */
export function readRig(json: RigJson): RigNode[] {
  const nodes = json.nodes ?? []
  const parents = new Array<number | null>(nodes.length).fill(null)
  nodes.forEach((n, i) => {
    for (const c of n.children ?? []) if (c < nodes.length) parents[c] = i
  })
  const joints = new Set<number>()
  for (const s of json.skins ?? []) for (const j of s.joints ?? []) joints.add(j)

  const out = new Array<RigNode>(nodes.length)
  const walk = (index: number, matrix: Mat4, rotation: Quat, scale: number, seen: Set<number>): void => {
    const n = nodes[index]
    if (!n || seen.has(index)) return // filho citado duas vezes ou ciclo: o glTF proíbe, o arquivo pode trazer
    seen.add(index)
    const rest = restOf(n)
    const world = mat4Mul(matrix, nodeMatrix(n))
    const worldRotation = quatMul(rotation, rest.rotation)
    out[index] = {
      index,
      name: sanitizeNodeName(n.name ?? ''),
      parent: parents[index] ?? null,
      joint: joints.has(index),
      rest,
      worldPosition: [world[TRANSLATION_COLUMN]!, world[TRANSLATION_COLUMN + 1]!, world[TRANSLATION_COLUMN + 2]!],
      worldRotation,
      parentWorldRotation: rotation,
      parentWorldScale: scale,
    }
    const own = (Math.abs(rest.scale[0]) + Math.abs(rest.scale[1]) + Math.abs(rest.scale[2])) / AXES
    for (const c of n.children ?? []) walk(c, world, worldRotation, scale * own, seen)
  }
  const seen = new Set<number>()
  parents.forEach((p, i) => {
    if (p === null) walk(i, mat4Identity(), [...IDENTITY], 1, seen)
  })
  return out.filter((n): n is RigNode => n !== undefined)
}

/** Os nós que o `anim_skeleton` lista: as juntas; sem skin, os que têm nome; `all` = todos com nome. */
export function animatableNodes(rig: readonly RigNode[], all = false): RigNode[] {
  const named = rig.filter((n) => n.name !== '')
  if (all || !named.some((n) => n.joint)) return named
  return named.filter((n) => n.joint)
}

/** Para onde aponta, no espaço do modelo, cada eixo local do nó na pose de descanso. */
export function localAxes(node: RigNode): { x: Vec3; y: Vec3; z: Vec3 } {
  return { x: rotateVec(node.worldRotation, [1, 0, 0]), y: rotateVec(node.worldRotation, [0, 1, 0]), z: rotateVec(node.worldRotation, [0, 0, 1]) }
}
