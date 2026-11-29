import type { Vec3 } from './quat.js'

/**
 * Os ossos que o `anim_rig` recebe (SPEC-0768): validação e a cauda de quem não a declarou. Puro; o Blender só
 * recebe a lista já resolvida, com o pai antes do filho.
 */

/** Um osso como o Claude o descreve. Posições em metros no espaço do modelo (o do glTF). */
export interface RigBoneInput {
  name: string
  /** Nome do osso pai; sem ele, é raiz. */
  parent?: string
  /** Onde o osso começa: a junta. */
  head: Vec3
  /** Onde termina. Sem ele: a cabeça do filho (a média, com mais de um) ou a continuação do pai. */
  tail?: Vec3
}

export interface RigBone {
  name: string
  parent: string | null
  head: Vec3
  tail: Vec3
}

export const MAX_BONES = 128
/** Abaixo disto o osso não tem direção (o bone heat quebra nele). */
const MIN_BONE_LENGTH_M = 1e-4
/** Osso sem filho: continua a direção do pai com esta fração do comprimento dele. */
const LEAF_LENGTH_RATIO = 0.5
/** Raiz sem filho e sem cauda: sobe isto. */
const LONE_ROOT_LENGTH_M = 0.1

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const length = (v: Vec3): number => Math.hypot(v[0], v[1], v[2])

/** Cauda de um osso que não a declarou. */
function defaultTail(bone: RigBoneInput, parent: RigBoneInput | undefined, children: readonly RigBoneInput[]): Vec3 {
  if (children.length) {
    const sum = children.reduce<Vec3>((acc, c) => [acc[0] + c.head[0], acc[1] + c.head[1], acc[2] + c.head[2]], [0, 0, 0])
    return [sum[0] / children.length, sum[1] / children.length, sum[2] / children.length]
  }
  if (!parent) return [bone.head[0], bone.head[1] + LONE_ROOT_LENGTH_M, bone.head[2]]
  const along = sub(bone.head, parent.head)
  return [bone.head[0] + along[0] * LEAF_LENGTH_RATIO, bone.head[1] + along[1] * LEAF_LENGTH_RATIO, bone.head[2] + along[2] * LEAF_LENGTH_RATIO]
}

/**
 * Valida os ossos e completa as caudas. Devolve na ordem pai antes do filho.
 * @throws Error com lista vazia ou grande demais, nome repetido, pai que não existe, ciclo ou osso sem comprimento.
 * @example resolveBones([{ name: 'Root', head: [0, 0, 0] }, { name: 'Tip', parent: 'Root', head: [0, 1, 0] }])
 */
export function resolveBones(input: readonly RigBoneInput[]): RigBone[] {
  if (input.length === 0) throw new Error('bones: a lista está vazia')
  if (input.length > MAX_BONES) throw new Error(`bones: ${input.length} ossos (o limite é ${MAX_BONES})`)
  const byName = new Map<string, RigBoneInput>()
  for (const b of input) {
    if (byName.has(b.name)) throw new Error(`osso "${b.name}" repetido`)
    byName.set(b.name, b)
  }
  const children = new Map<string, RigBoneInput[]>()
  for (const b of input) {
    if (b.parent === undefined) continue
    if (!byName.has(b.parent)) throw new Error(`osso "${b.name}": o pai "${b.parent}" não existe`)
    children.set(b.parent, [...(children.get(b.parent) ?? []), b])
  }

  // das raízes para as pontas; quem não é alcançado está num ciclo
  const out: RigBone[] = []
  const queue = input.filter((b) => b.parent === undefined)
  for (let i = 0; i < queue.length; i++) {
    const b = queue[i]!
    const kids = children.get(b.name) ?? []
    const tail = b.tail ?? defaultTail(b, b.parent === undefined ? undefined : byName.get(b.parent), kids)
    if (length(sub(tail, b.head)) < MIN_BONE_LENGTH_M) throw new Error(`osso "${b.name}" sem comprimento: declare o tail (a cabeça dele coincide com a do filho ou a do pai)`)
    out.push({ name: b.name, parent: b.parent ?? null, head: b.head, tail })
    queue.push(...kids)
  }
  if (out.length < input.length) {
    const reached = new Set(out.map((b) => b.name))
    throw new Error(`ossos em ciclo (nenhum é raiz): ${input.filter((b) => !reached.has(b.name)).map((b) => b.name).join(', ')}`)
  }
  return out
}
