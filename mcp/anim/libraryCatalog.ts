import { relative, sep } from 'node:path'
import type { BakedChannel, BakedClip } from '../../electron/renderer/glbAnimations.js'
import { channelsEnd } from './baseClip.js'
import type { RigNode } from './glbSkeleton.js'
import { boneKey } from './retarget.js'

/**
 * Biblioteca de clipes (ADR-0774, SPEC-0775): o catálogo que acompanha o GLB e o enxugamento dos canais que não se
 * mexem.
 */

export interface CatalogClip {
  name: string
  /** A subpasta do arquivo de origem, sem o prefixo numérico; '' na raiz. */
  type: string
  /** Duração em segundos. */
  duration: number
  /** Menor altura do quadril no clipe, como fração da altura no descanso (≈1 em pé, ≈0,6 sentado, <0,4 no chão). */
  hipsMin?: number
  /** Maior deslocamento horizontal do quadril em relação ao começo do clipe, em metros. */
  travel?: number
}

export interface LibraryCatalog {
  clips: CatalogClip[]
}

const QUAT_FLOATS = 4
const VEC_FLOATS = 3
/** Diferença abaixo da qual dois valores de um canal são o mesmo. */
const SAME_VALUE = 1e-5
const HIPS_KEY = 'hips'
const TYPE_PREFIX = /^\d+[_\-\s]*/
const DECIMALS = 100
const round = (v: number): number => Math.round(v * DECIMALS) / DECIMALS

/** Tipo do clipe: a primeira subpasta do arquivo dentro de `dir`, sem o prefixo numérico (`02_Gestos` → `Gestos`). */
export function clipType(file: string, dir: string): string {
  const parts = relative(dir, file).split(sep)
  return parts.length > 1 ? parts[0]!.replace(TYPE_PREFIX, '') : ''
}

const restOf = (node: RigNode, path: BakedChannel['path']): readonly number[] => (path === 'rotation' ? node.rest.rotation : path === 'translation' ? node.rest.translation : node.rest.scale)

/** Os dois valores são o mesmo; num giro, `q` e `−q` são o mesmo. */
function same(a: ArrayLike<number>, b: ArrayLike<number>, size: number): boolean {
  let direct = true
  let flipped = size === QUAT_FLOATS
  for (let i = 0; i < size; i++) {
    if (Math.abs(a[i]! - b[i]!) > SAME_VALUE) direct = false
    if (Math.abs(a[i]! + b[i]!) > SAME_VALUE) flipped = false
  }
  return direct || flipped
}

/**
 * Tira do clipe o canal que fica parado no valor de descanso do nó, e reduz a dois quadros o que fica parado em
 * outro valor. O clipe nunca fica sem canal: se todos estão parados, o primeiro permanece.
 */
export function slimClip(clip: BakedClip, rig: readonly RigNode[]): BakedClip {
  const channels: BakedChannel[] = []
  for (const ch of clip.channels) {
    const size = ch.path === 'rotation' ? QUAT_FLOATS : VEC_FLOATS
    const node = ch.index === undefined ? rig.find((n) => n.name === ch.node) : rig[ch.index]
    const count = ch.times.length
    // CUBICSPLINE (3 vetores por quadro) e canal de um quadro só ficam como vieram
    if (!node || count < 2 || ch.values.length !== count * size) {
      channels.push(ch)
      continue
    }
    const first = ch.values.subarray(0, size)
    let still = true
    for (let i = 1; i < count && still; i++) still = same(first, ch.values.subarray(i * size, i * size + size), size)
    if (!still) channels.push(ch)
    else if (!same(first, restOf(node, ch.path), size)) {
      channels.push({ ...ch, times: new Float32Array([ch.times[0]!, ch.times[count - 1]!]), values: new Float32Array([...first, ...first]) })
    }
  }
  return { name: clip.name, channels: channels.length ? channels : clip.channels.slice(0, 1) }
}

/** Linha do catálogo de um clipe: tipo, duração e, se há quadril com posição animada, altura mínima e deslocamento. */
export function catalogClip(clip: BakedClip, type: string, rig: readonly RigNode[]): CatalogClip {
  const entry: CatalogClip = { name: clip.name, type, duration: round(channelsEnd(clip.channels)) }
  const hips = rig.find((n) => boneKey(n.name) === HIPS_KEY)
  const moved = hips && clip.channels.find((ch) => ch.path === 'translation' && (ch.index ?? rig.find((n) => n.name === ch.node)?.index) === hips.index)
  if (!hips || !moved || moved.values.length !== moved.times.length * VEC_FLOATS || Math.abs(hips.worldPosition[1]) < SAME_VALUE) return entry
  const m = hips.parentWorldMatrix
  // posição de mundo do quadril: a matriz do pai (4×4 column-major) vezes a posição local
  const world = (i: number): [number, number, number] => {
    const [x, y, z] = [moved.values[i * VEC_FLOATS]!, moved.values[i * VEC_FLOATS + 1]!, moved.values[i * VEC_FLOATS + 2]!]
    return [m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, m[2]! * x + m[6]! * y + m[10]! * z + m[14]!]
  }
  const start = world(0)
  let lowest = Infinity
  let farthest = 0
  for (let i = 0; i < moved.times.length; i++) {
    const p = world(i)
    lowest = Math.min(lowest, p[1] / hips.worldPosition[1])
    farthest = Math.max(farthest, Math.hypot(p[0] - start[0], p[2] - start[2]))
  }
  return { ...entry, hipsMin: round(lowest), travel: round(farthest) }
}
