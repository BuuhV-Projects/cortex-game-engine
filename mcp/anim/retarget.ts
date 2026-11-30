import type { BakedChannel, BakedClip } from '../../electron/renderer/glbAnimations.js'
import { alignQuats, channelsEnd, sampleChannel } from './baseClip.js'
import type { RigNode } from './glbSkeleton.js'
import { sampleTimes } from './keyposes.js'
import { IDENTITY, quatConj, quatMul, quatNormalize, solveLinear, type Quat, type Vec3 } from './quat.js'

/**
 * Retarget de um clipe entre dois esqueletos (ADR-0771, SPEC-0772 §3): o giro de mundo de cada osso da origem vai ao
 * osso de mesmo nome do destino, com um alinhamento que faz os dois apontarem para o mesmo lado no descanso.
 */

/** Amostras por segundo do clipe levado ao destino. */
export const RETARGET_FPS = 30
const QUAT_FLOATS = 4
const VEC_FLOATS = 3
/** Abaixo disto (m) dois ossos estão no mesmo ponto: não há direção, ou é um osso auxiliar do irmão. */
const SAME_POINT_M = 1e-3
/** Produto escalar a partir do qual duas direções são opostas (o menor giro não é único). */
const OPPOSITE_DOT = -0.999999
const SOURCE_PREFIX = /^mixamorig/
/**
 * Ossos cuja direção de descanso é alinhada entre os dois esqueletos: os longos de braço e perna (Arm, ForeArm,
 * UpLeg, Leg) e as falanges dos dedos (Thumb1–3 … Pinky1–3, SPEC-0800: a base do dedão muda de um rig para outro e
 * o dedo saía torto). Ancorado no fim do nome para um nó como `Armature` ou `Legacy` não entrar.
 */
const LIMB = /(arm|leg)$|(thumb|index|middle|ring|pinky)[1-3]$/
const HALF = 0.5

export interface RetargetOptions {
  /** Tira o deslocamento horizontal do quadril (fica o sobe e desce). */
  inPlace?: boolean
}

export interface RetargetResult {
  clip: BakedClip
  /** Quantos ossos do destino receberam o giro de um osso da origem. */
  paired: number
  /** Juntas do destino sem par na origem (as auxiliares, que seguem o irmão, não entram). */
  unpaired: string[]
}

/** Nome do osso para casar os dois esqueletos: sem caixa, sem pontuação e sem o prefixo do Mixamo. */
export function boneKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(SOURCE_PREFIX, '')
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const length = (v: Vec3): number => Math.hypot(v[0], v[1], v[2])

/** O menor giro que leva a direção `from` à direção `to`. */
export function quatBetween(from: Vec3, to: Vec3): Quat {
  const a = from.map((v) => v / length(from)) as Vec3
  const b = to.map((v) => v / length(to)) as Vec3
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  if (dot < OPPOSITE_DOT) {
    // opostas: meia-volta em torno de qualquer eixo perpendicular
    const axis: Vec3 = Math.abs(a[0]) < HALF ? [0, -a[2], a[1]] : [-a[1], a[0], 0]
    const n = length(axis)
    return [axis[0] / n, axis[1] / n, axis[2] / n, 0]
  }
  return quatNormalize([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + dot])
}

/** Os nós com o pai sempre antes do filho; entre irmãos, quem está em `first` vem antes. */
function parentFirst(rig: readonly RigNode[], first: ReadonlySet<number>): RigNode[] {
  const children = new Map<number | null, RigNode[]>()
  for (const n of rig) children.set(n.parent, [...(children.get(n.parent) ?? []), n])
  const out: RigNode[] = []
  const walk = (parent: number | null): void => {
    const list = [...(children.get(parent) ?? [])].sort((a, b) => Number(first.has(b.index)) - Number(first.has(a.index)))
    for (const n of list) {
      out.push(n)
      walk(n.index)
    }
  }
  walk(null)
  return out
}

const quatAt = (values: Float32Array, i: number): Quat => [values[i * QUAT_FLOATS]!, values[i * QUAT_FLOATS + 1]!, values[i * QUAT_FLOATS + 2]!, values[i * QUAT_FLOATS + 3]!]

/** Giro de mundo de cada nó da origem em cada amostra (FK só de giro: a escala do armature não muda a direção). */
function sourceWorld(rig: readonly RigNode[], clip: BakedClip, times: readonly number[]): Map<number, Float32Array> {
  const byName = new Map(rig.map((n) => [n.name, n.index]))
  const local = new Map<number, Float32Array>()
  for (const ch of clip.channels) {
    const index = ch.index ?? byName.get(ch.node)
    if (ch.path === 'rotation' && index !== undefined) local.set(index, sampleChannel(ch, times))
  }
  const world = new Map<number, Float32Array>()
  for (const n of parentFirst(rig, new Set())) {
    const out = new Float32Array(times.length * QUAT_FLOATS)
    const up = n.parent === null ? undefined : world.get(n.parent)
    const own = local.get(n.index)
    for (let i = 0; i < times.length; i++) {
      const q = own ? quatAt(own, i) : n.rest.rotation
      out.set(up ? quatNormalize(quatMul(quatAt(up, i), q)) : q, i * QUAT_FLOATS)
    }
    world.set(n.index, out)
  }
  return world
}

/** Pares destino → origem pelo nome. No destino só as juntas do skin (ou todos os nós com nome, sem skin). */
function pairBones(source: readonly RigNode[], target: readonly RigNode[]): Map<number, RigNode> {
  const byKey = new Map<string, RigNode>()
  for (const n of source) if (n.name !== '' && !byKey.has(boneKey(n.name))) byKey.set(boneKey(n.name), n)
  const skinned = target.some((n) => n.joint)
  const pairs = new Map<number, RigNode>()
  for (const n of target) {
    if (n.name === '' || (skinned && !n.joint)) continue
    const match = byKey.get(boneKey(n.name))
    if (match) pairs.set(n.index, match)
  }
  return pairs
}

/** Parte 3×3 de uma matriz 4×4 column-major vezes um vetor. */
const mulLinear = (m: readonly number[], v: Vec3): Vec3 => [
  m[0]! * v[0] + m[4]! * v[1] + m[8]! * v[2],
  m[1]! * v[0] + m[5]! * v[1] + m[9]! * v[2],
  m[2]! * v[0] + m[6]! * v[1] + m[10]! * v[2],
]

/**
 * Leva `clip` (do esqueleto `source`) ao esqueleto `target`. Devolve um clipe com o giro de cada osso que casou e a
 * posição do quadril, amostrado a `RETARGET_FPS`.
 * @throws Error se nenhum osso casar pelo nome.
 */
export function retargetClip(clip: BakedClip, source: readonly RigNode[], target: readonly RigNode[], opts: RetargetOptions = {}): RetargetResult {
  const pairs = pairBones(source, target)
  if (pairs.size === 0) throw new Error('retarget: nenhum osso do destino tem o nome de um osso da origem')
  const order = parentFirst(target, new Set(pairs.keys()))
  const times = sampleTimes(Math.max(channelsEnd(clip.channels), 1 / RETARGET_FPS), RETARGET_FPS)
  const world = sourceWorld(source, clip, times)

  // alinhamento de cada par: o osso de destino passa a apontar como o de origem no descanso
  const align = new Map<number, Quat>()
  for (const node of order) {
    const from = pairs.get(node.index)
    if (!from) continue
    const inherited = (): Quat => {
      for (let up = node.parent; up !== null; up = target[up]?.parent ?? null) if (align.has(up)) return align.get(up)!
      return [...IDENTITY]
    }
    // ponytail: só braço, perna e dedos, pelo nome (Arm, ForeArm, UpLeg, Leg, falanges). Na coluna, no pescoço e no pé a direção do
    // osso muda de um rig para outro por onde a junta foi posta, não pela pose: alinhar ali inclina o corpo. Um mapa
    // de ossos por rig substitui o nome quando houver esqueleto que não seja humanoide.
    const child = LIMB.test(boneKey(node.name))
      ? order.find((c) => c.parent === node.index && pairs.has(c.index) && length(sub(c.worldPosition, node.worldPosition)) > SAME_POINT_M)
      : undefined
    const toChild = child ? sub(pairs.get(child.index)!.worldPosition, from.worldPosition) : null
    align.set(node.index, child && toChild && length(toChild) > SAME_POINT_M ? quatBetween(sub(child.worldPosition, node.worldPosition), toChild) : inherited())
  }

  const posed = new Map<number, Float32Array>() // giro de mundo do destino, já posado
  const locals = new Map<number, Float32Array>()
  const unpaired: string[] = []
  for (const node of order) {
    const from = pairs.get(node.index)
    const up = node.parent === null ? undefined : posed.get(node.parent)
    const out = new Float32Array(times.length * QUAT_FLOATS)
    const local = new Float32Array(times.length * QUAT_FLOATS)
    // osso auxiliar: sem par, no mesmo ponto de um irmão com par → metade do giro local do irmão
    const sibling = from ? undefined : order.find((s) => s.parent === node.parent && pairs.has(s.index) && length(sub(s.worldPosition, node.worldPosition)) < SAME_POINT_M)
    const fixed = from ? quatMul(quatMul(quatConj(from.worldRotation), align.get(node.index)!), node.worldRotation) : null
    for (let i = 0; i < times.length; i++) {
      const parent = up ? quatAt(up, i) : ([...IDENTITY] as Quat)
      let q = node.rest.rotation
      if (from && fixed) {
        // W_dst(t) = W_org(t) · W_org_descanso⁻¹ · A · W_dst_descanso;  local = W_pai(t)⁻¹ · W_dst(t)
        q = quatNormalize(quatMul(quatConj(parent), quatMul(quatAt(world.get(from.index)!, i), fixed)))
      } else if (sibling) {
        const delta = quatMul(quatConj(sibling.rest.rotation), quatAt(locals.get(sibling.index)!, i))
        const near = delta[3] < 0 ? (delta.map((v) => -v) as Quat) : delta
        q = quatNormalize(quatMul(node.rest.rotation, quatNormalize([near[0] * HALF, near[1] * HALF, near[2] * HALF, (near[3] + 1) * HALF])))
      }
      local.set(q, i * QUAT_FLOATS)
      out.set(quatNormalize(quatMul(parent, q)), i * QUAT_FLOATS)
    }
    posed.set(node.index, out)
    if (from || sibling) locals.set(node.index, local)
    else if (node.joint) unpaired.push(node.name)
  }

  const stamp = new Float32Array(times)
  const channels: BakedChannel[] = [...locals].map(([index, values]) => ({ node: target[index]!.name, index, path: 'rotation', interpolation: 'LINEAR', times: stamp, values: alignQuats(values) }))

  // quadril: o deslocamento da origem, na proporção das alturas dos dois quadris
  const hips = order.find((n) => pairs.has(n.index))!
  const from = pairs.get(hips.index)!
  const moved = clip.channels.find((ch) => ch.path === 'translation' && (ch.index ?? source.find((n) => n.name === ch.node)?.index) === from.index)
  if (moved) {
    const samples = sampleChannel(moved, times)
    const ratio = Math.abs(from.worldPosition[1]) > SAME_POINT_M ? hips.worldPosition[1] / from.worldPosition[1] : 1
    const values = new Float32Array(times.length * VEC_FLOATS)
    for (let i = 0; i < times.length; i++) {
      const at = i * VEC_FLOATS
      const delta = mulLinear(from.parentWorldMatrix, [samples[at]! - from.rest.translation[0], samples[at + 1]! - from.rest.translation[1], samples[at + 2]! - from.rest.translation[2]])
      const model: Vec3 = [opts.inPlace ? 0 : delta[0] * ratio, delta[1] * ratio, opts.inPlace ? 0 : delta[2] * ratio]
      const d = solveLinear(hips.parentWorldMatrix, model)
      if (!d) throw new Error(`retarget: um ancestral de "${hips.name}" tem escala zero`)
      values.set([hips.rest.translation[0] + d[0], hips.rest.translation[1] + d[1], hips.rest.translation[2] + d[2]], at)
    }
    channels.push({ node: hips.name, index: hips.index, path: 'translation', interpolation: 'LINEAR', times: stamp, values })
  }
  return { clip: { name: clip.name, channels }, paired: pairs.size, unpaired }
}
