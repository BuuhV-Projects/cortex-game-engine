import type { BakedChannel } from '../../electron/renderer/glbAnimations.js'
import type { RigNode } from './glbSkeleton.js'
import { quatConj, quatDot, quatFromEulerDeg, quatMul, quatNormalize, solveLinear, type Quat, type Vec3 } from './quat.js'

/**
 * Clipe base (ADR-0769, SPEC-0770): amostra um canal de um clipe que o GLB já tem nos instantes do clipe novo e soma
 * as poses-chave por cima dele.
 */

export type Blend = 'replace' | 'add'
export const MIN_BASE_SPEED = 0.1
export const MAX_BASE_SPEED = 10

const QUAT_FLOATS = 4
const VEC_FLOATS = 3
/** Vetores por quadro num canal CUBICSPLINE do glTF. */
const CUBIC_VECTORS = 3
/** Folga (em fração de ciclo) para considerar que o clipe novo cobre um número inteiro de voltas do base. */
const LOOP_TOLERANCE = 1e-3

/** Último instante com quadro em algum canal do clipe. */
export function channelsEnd(channels: readonly BakedChannel[]): number {
  let end = 0
  for (const ch of channels) for (const t of ch.times) end = Math.max(end, t)
  return end
}

/**
 * Instantes do base lidos pelo clipe novo: `t · speed`. Com `loop` dá a volta na duração do base; sem, para no fim.
 * @example baseTimes([0, 0.5, 1], 1, 0.8, true) // [0, 0.5, 0.2]
 */
export function baseTimes(times: readonly number[], speed: number, baseDuration: number, loop: boolean): number[] {
  return times.map((t) => {
    const at = t * speed
    if (!loop || baseDuration <= 0) return Math.min(at, baseDuration)
    return at % baseDuration
  })
}

/** O ciclo fecha sem tranco: o clipe novo cobre um número inteiro de voltas do base. */
export function loopsCleanly(duration: number, speed: number, baseDuration: number): boolean {
  if (baseDuration <= 0) return true
  const turns = (duration * speed) / baseDuration
  return Math.abs(turns - Math.round(turns)) < LOOP_TOLERANCE && Math.round(turns) >= 1
}

/** Valor do canal em cada instante (qualquer ordem). Fora dos quadros segura a ponta; STEP segura o quadro anterior. */
export function sampleChannel(channel: BakedChannel, times: readonly number[]): Float32Array {
  const size = channel.path === 'rotation' ? QUAT_FLOATS : VEC_FLOATS
  // CUBICSPLINE guarda 3 vetores por quadro (tangente de entrada, valor, tangente de saída) e a leitura do GLB os
  // devolve crus: lê só o valor e interpola linear entre eles (o tipo do canal assado não cita essa interpolação)
  const cubic = (channel.interpolation as string) === 'CUBICSPLINE'
  const stride = cubic ? size * CUBIC_VECTORS : size
  const offset = cubic ? size : 0
  const keys = channel.times
  if (channel.values.length < keys.length * stride) throw new Error(`canal ${channel.node}.${channel.path} do clipe base tem menos valores que quadros`)
  const out = new Float32Array(times.length * size)
  if (keys.length === 0) throw new Error(`canal ${channel.node}.${channel.path} do clipe base não tem quadro`)
  times.forEach((time, i) => {
    // busca binária do último quadro em ou antes de `time`
    let lo = 0
    let hi = keys.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (keys[mid]! <= time) lo = mid
      else hi = mid - 1
    }
    const next = Math.min(lo + 1, keys.length - 1)
    const span = keys[next]! - keys[lo]!
    const u = channel.interpolation === 'STEP' || span <= 0 || time <= keys[lo]! ? 0 : Math.min(1, (time - keys[lo]!) / span)
    const a = channel.values.subarray(lo * stride + offset, lo * stride + offset + size)
    const b = channel.values.subarray(next * stride + offset, next * stride + offset + size)
    // giro: pelo caminho curto (mesmo hemisfério) e normalizado
    const sign = size === QUAT_FLOATS && quatDot(a as unknown as Quat, b as unknown as Quat) < 0 ? -1 : 1
    const v = Array.from({ length: size }, (_, c) => a[c]! + (sign * b[c]! - a[c]!) * u)
    out.set(size === QUAT_FLOATS ? quatNormalize(v as Quat) : v, i * size)
  })
  return out
}

/** Deixa giros vizinhos no mesmo hemisfério, para a interpolação do player não dar a volta. */
export function alignQuats(values: Float32Array): Float32Array {
  for (let i = QUAT_FLOATS; i < values.length; i += QUAT_FLOATS) {
    const prev = values.subarray(i - QUAT_FLOATS, i) as unknown as Quat
    const cur = values.subarray(i, i + QUAT_FLOATS)
    if (quatDot(prev, cur as unknown as Quat) < 0) for (let c = 0; c < QUAT_FLOATS; c++) cur[c] = -cur[c]!
  }
  return values
}

/**
 * Soma as amostras das poses (eixos do modelo) por cima do canal do base, já amostrado nos mesmos instantes.
 * Giro: `local = (Wp⁻¹ · D · Wp) · base`; posição: soma no espaço do pai; escala: multiplica.
 */
export function addOverBase(node: RigNode, property: 'rot' | 'pos' | 'scale', samples: readonly Vec3[], under: Float32Array): Float32Array {
  const out = new Float32Array(under.length)
  if (property === 'rot') {
    const parent = node.parentWorldRotation
    const toParent = quatConj(parent)
    samples.forEach((deg, i) => {
      const delta = quatMul(quatMul(toParent, quatFromEulerDeg(deg)), parent)
      const base = [under[i * QUAT_FLOATS]!, under[i * QUAT_FLOATS + 1]!, under[i * QUAT_FLOATS + 2]!, under[i * QUAT_FLOATS + 3]!] as Quat
      out.set(quatNormalize(quatMul(delta, base)), i * QUAT_FLOATS)
    })
    return alignQuats(out)
  }
  samples.forEach((v, i) => {
    const at = i * VEC_FLOATS
    if (property === 'scale') {
      out.set([under[at]! * v[0], under[at + 1]! * v[1], under[at + 2]! * v[2]], at)
      return
    }
    const d = solveLinear(node.parentWorldMatrix, v)
    if (!d) throw new Error(`nó "${node.name}": um ancestral tem escala zero, não dá para deslocar`)
    out.set([under[at]! + d[0], under[at + 1]! + d[1], under[at + 2]! + d[2]], at)
  })
  return out
}
