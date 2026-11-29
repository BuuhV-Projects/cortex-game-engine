import type { BakedChannel, BakedClip } from '../../electron/renderer/glbAnimations.js'
import { addOverBase, alignQuats, baseTimes, channelsEnd, sampleChannel, type Blend } from './baseClip.js'
import type { RigNode } from './glbSkeleton.js'
import { quatConj, quatDot, quatFromEulerDeg, quatMul, quatNormalize, solveLinear, type Quat, type Vec3 } from './quat.js'

/**
 * Poses-chave → clipe assado (SPEC-0766, ADR-0765). O giro vem em graus nos eixos do modelo na pose de descanso; a
 * faixa é interpolada nos ângulos (spline de Catmull-Rom ou linear), amostrada a `fps` e levada ao local do nó.
 */

/** O que uma pose diz de um nó. Tudo relativo à pose de descanso. */
export interface BonePose {
  /** Giro em graus, Euler XYZ, nos eixos do modelo. */
  rot?: Vec3
  /** Deslocamento em metros, nos eixos do modelo. */
  pos?: Vec3
  /** Fator sobre a escala de descanso, nos eixos locais. */
  scale?: Vec3
}

export interface KeyPose {
  /** Instante em segundos. */
  t: number
  bones: Record<string, BonePose>
}

export type Ease = 'smooth' | 'linear'

export interface ClipSpec {
  name: string
  /** Duração em segundos. */
  duration: number
  keys: KeyPose[]
  loop?: boolean
  ease?: Ease
  fps?: number
}

/** Clipe que o GLB já tem e do qual o clipe novo parte (SPEC-0770). */
export interface BaseLayer {
  clip: BakedClip
  /** Como as poses entram nos canais citados: no lugar do base (padrão) ou somadas a ele. */
  blend?: Blend
  /** Velocidade com que o base é lido. Padrão 1. */
  speed?: number
}

export const DEFAULT_FPS = 30
export const MIN_FPS = 1
export const MAX_FPS = 60
export const MAX_DURATION_S = 60
export const MAX_KEYS = 240

type Property = keyof BonePose
interface Key {
  t: number
  v: Vec3
}

const PROPERTIES: readonly Property[] = ['rot', 'pos', 'scale']
const PATH: Record<Property, BakedChannel['path']> = { rot: 'rotation', pos: 'translation', scale: 'scale' }
const AXES = 3
const QUAT_FLOATS = 4
/** Quantas chaves do outro lado do ciclo a spline enxerga em cada ponta. */
const LOOP_PAD = 2
/** Quantos nomes de nó a mensagem de erro lista. */
const MAX_NAMES_IN_ERROR = 40

/** Instantes das amostras: de 0 a `duration`, as duas pontas incluídas. */
export function sampleTimes(duration: number, fps: number): number[] {
  const steps = Math.max(1, Math.round(duration * fps))
  return Array.from({ length: steps + 1 }, (_, i) => (i * duration) / steps)
}

/** Ordena por tempo; duas chaves no mesmo instante: vale a última. */
function sortKeys(keys: readonly Key[]): Key[] {
  const byTime = new Map<number, Vec3>()
  for (const k of keys) byTime.set(k.t, k.v)
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([t, v]) => ({ t, v }))
}

/** No ciclo, a chave em `duration` é a mesma de 0: sai, e as pontas ganham as vizinhas do outro lado. */
function loopKeys(keys: Key[], duration: number): Key[] {
  const inside = keys.filter((k) => k.t < duration)
  const base = inside.length ? inside : [{ t: 0, v: keys[0]!.v }]
  const pad = Math.min(LOOP_PAD, base.length)
  const before = base.slice(-pad).map((k) => ({ t: k.t - duration, v: k.v }))
  const after = base.slice(0, pad).map((k) => ({ t: k.t + duration, v: k.v }))
  return [...before, ...base, ...after]
}

/** Inclinação de Catmull-Rom na chave `i` (diferença das vizinhas); nas pontas, zero: o movimento parte e chega parado. */
function tangent(keys: readonly Key[], i: number, axis: number): number {
  const prev = keys[i - 1]
  const next = keys[i + 1]
  if (!prev || !next) return 0
  return (next.v[axis]! - prev.v[axis]!) / (next.t - prev.t)
}

/**
 * Valor da faixa em cada instante. Fora das chaves segura o valor da ponta; com `loop` a faixa é periódica.
 * @example sampleTrack([{ t: 0, v: [0, 0, 0] }, { t: 1, v: [90, 0, 0] }], [0.5], { duration: 1 }) // [[45, 0, 0]]
 */
export function sampleTrack(keys: readonly Key[], times: readonly number[], opts: { duration: number; loop?: boolean; ease?: Ease }): Vec3[] {
  if (keys.length === 0) throw new Error('faixa sem chave')
  const sorted = opts.loop ? loopKeys(sortKeys(keys), opts.duration) : sortKeys(keys)
  const smooth = (opts.ease ?? 'smooth') === 'smooth'
  let at = 0
  return times.map((time) => {
    const first = sorted[0]!
    const last = sorted[sorted.length - 1]!
    if (time <= first.t) return [...first.v] as Vec3
    if (time >= last.t) return [...last.v] as Vec3
    while (sorted[at + 1]!.t < time) at++ // os instantes vêm em ordem: o cursor só anda
    const a = sorted[at]!
    const b = sorted[at + 1]!
    const span = b.t - a.t
    const u = (time - a.t) / span
    const out: Vec3 = [0, 0, 0]
    for (let axis = 0; axis < AXES; axis++) {
      if (!smooth) {
        out[axis] = a.v[axis]! + (b.v[axis]! - a.v[axis]!) * u
        continue
      }
      // Hermite cúbica entre as duas chaves
      const u2 = u * u
      const u3 = u2 * u
      out[axis] =
        (2 * u3 - 3 * u2 + 1) * a.v[axis]! +
        (u3 - 2 * u2 + u) * span * tangent(sorted, at, axis) +
        (-2 * u3 + 3 * u2) * b.v[axis]! +
        (u3 - u2) * span * tangent(sorted, at + 1, axis)
    }
    return out
  })
}

/** Leva as amostras (relativas ao descanso, nos eixos do modelo) ao valor local do nó que o glTF grava. */
function toLocal(node: RigNode, property: Property, samples: readonly Vec3[]): Float32Array {
  if (property === 'rot') {
    const out = new Float32Array(samples.length * QUAT_FLOATS)
    const world = node.worldRotation
    const toWorld = quatMul(node.rest.rotation, quatConj(world))
    let previous: Quat | null = null
    samples.forEach((deg, i) => {
      // local = descanso · W⁻¹ · D · W  (D = o giro pedido nos eixos do modelo)
      let q = quatNormalize(quatMul(quatMul(toWorld, quatFromEulerDeg(deg)), world))
      if (previous && quatDot(previous, q) < 0) q = [-q[0], -q[1], -q[2], -q[3]] // mesmo hemisfério: a interpolação não dá a volta
      previous = q
      out.set(q, i * QUAT_FLOATS)
    })
    return out
  }
  const out = new Float32Array(samples.length * AXES)
  samples.forEach((v, i) => {
    if (property === 'scale') {
      out.set([node.rest.scale[0] * v[0], node.rest.scale[1] * v[1], node.rest.scale[2] * v[2]], i * AXES)
      return
    }
    // o deslocamento do modelo vai ao espaço do pai pela inversa da matriz de mundo dele (giro e escala, mesmo desigual)
    const d = solveLinear(node.parentWorldMatrix, v)
    if (!d) throw new Error(`nó "${node.name}": um ancestral tem escala zero, não dá para deslocar`)
    out.set([node.rest.translation[0] + d[0], node.rest.translation[1] + d[1], node.rest.translation[2] + d[2]], i * AXES)
  })
  return out
}

/** O nó de nome `name`. Nome repetido (malha com o nome do osso): vale a junta, se for uma só. */
function findNode(rig: readonly RigNode[], name: string): RigNode {
  const matches = rig.filter((n) => n.name === name)
  if (matches.length === 1) return matches[0]!
  const joints = matches.filter((n) => n.joint)
  if (joints.length === 1) return joints[0]!
  if (matches.length > 1) throw new Error(`nó "${name}" aparece ${matches.length} vezes no GLB e não dá para escolher um (nenhum ou mais de um é junta)`)
  const names = rig.filter((n) => n.name !== '').map((n) => n.name)
  const shown = names.slice(0, MAX_NAMES_IN_ERROR).join(', ')
  throw new Error(`nó "${name}" não existe no GLB (há: ${shown}${names.length > MAX_NAMES_IN_ERROR ? ', …' : ''})`)
}

/**
 * Assa as poses-chave num clipe do GLB: um canal por propriedade citada de cada nó, amostrado a `fps`.
 * @throws Error com poses fora de `[0, duration]`, nó que não existe ou nenhuma propriedade citada.
 * @example bakeClip({ name: 'wave', duration: 1, loop: true, keys: [{ t: 0, bones: { RightArm: { rot: [0, 0, -70] } } }] }, rig)
 * Com `base`, o clipe leva todos os canais do clipe base e as poses mexem só nos citados (SPEC-0770).
 */
export function bakeClip(spec: ClipSpec, rig: readonly RigNode[], base?: BaseLayer): BakedClip {
  const fps = spec.fps ?? DEFAULT_FPS
  if (!(spec.duration > 0) || spec.duration > MAX_DURATION_S) throw new Error(`duration: use de 0 a ${MAX_DURATION_S} s`)
  if (!(fps >= MIN_FPS && fps <= MAX_FPS)) throw new Error(`fps: use de ${MIN_FPS} a ${MAX_FPS}`)
  if (spec.keys.length > MAX_KEYS) throw new Error(`poses demais: ${spec.keys.length} (o limite é ${MAX_KEYS})`)

  const tracks = new Map<string, Key[]>()
  for (const key of spec.keys) {
    if (!(key.t >= 0 && key.t <= spec.duration)) throw new Error(`pose em t=${key.t}: fora de 0 a ${spec.duration} s`)
    for (const [bone, pose] of Object.entries(key.bones)) {
      for (const property of PROPERTIES) {
        const v = pose[property]
        if (!v) continue
        const id = `${bone}\n${property}`
        const list = tracks.get(id) ?? []
        list.push({ t: key.t, v })
        tracks.set(id, list)
      }
    }
  }
  if (tracks.size === 0 && !base) throw new Error('nenhuma pose cita rot, pos ou scale de um nó')

  const times = sampleTimes(spec.duration, fps)
  // um canal por nó e propriedade: entram os do base e, por cima deles, os citados nas chaves
  const channels = new Map<string, BakedChannel>()
  const put = (node: RigNode, path: BakedChannel['path'], values: Float32Array): void => {
    channels.set(`${node.index}\n${path}`, { node: node.name, index: node.index, path, interpolation: 'LINEAR', times: new Float32Array(times), values })
  }
  if (base) {
    const at = baseTimes(times, base.speed ?? 1, channelsEnd(base.clip.channels), spec.loop ?? false)
    for (const ch of base.clip.channels) {
      const node = rig.find((n) => n.index === ch.index) ?? findNode(rig, ch.node)
      const values = sampleChannel(ch, at)
      put(node, ch.path, ch.path === 'rotation' ? alignQuats(values) : values)
    }
  }
  for (const [id, keys] of tracks) {
    const [bone, property] = id.split('\n') as [string, Property]
    const node = findNode(rig, bone)
    const samples = sampleTrack(keys, times, { duration: spec.duration, loop: spec.loop, ease: spec.ease })
    const under = base?.blend === 'add' ? channels.get(`${node.index}\n${PATH[property]}`)?.values : undefined
    put(node, PATH[property], under ? addOverBase(node, property, samples, under) : toLocal(node, property, samples))
  }
  return { name: spec.name, channels: [...channels.values()] }
}
