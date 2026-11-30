import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { buildGlb, parseGlb, readAnimations } from '../../electron/renderer/glbAnimations.js'
import { runBlender } from '../assets/renderThumbnails.js'
import { buildPreviewScript } from './previewScript.js'
import type { Vec3 } from './quat.js'

/**
 * Folha de quadros de um GLB (SPEC-0766, SPEC-0768): o Blender headless desenha uma linha por vista e uma coluna
 * por instante do clipe, ou só a pose de descanso. É o que o Claude olha para posicionar juntas e corrigir poses.
 */

export type ClipView = 'front' | 'side' | 'back' | 'top' | 'eye'
export const CLIP_VIEWS: readonly ClipView[] = ['front', 'side', 'back', 'top', 'eye']
/** Vistas ortográficas: as que têm medida no espaço do modelo. A `eye` é perspectiva, do olho (SPEC-0798). */
export type OrthoView = Exclude<ClipView, 'eye'>

export const DEFAULT_FRAMES = 6
export const MIN_FRAMES = 2
export const MAX_FRAMES = 12
export const DEFAULT_CELL_PX = 256
export const MIN_CELL_PX = 128
export const MAX_CELL_PX = 512

export interface ClipSheetOptions {
  frames?: number
  views?: readonly ClipView[]
  /** Lado de cada quadro, em px. */
  size?: number
  /** Desenha os ossos por cima da malha translúcida. */
  skeleton?: boolean
  /** Pasta do GLB original: as imagens externas dele (URI relativa) são achadas a partir dela. */
  baseDir?: string
  /** Nós que não aparecem: nome exato ou prefixo terminado em `*` (SPEC-0798). */
  hide?: readonly string[]
  /** Vista `eye`: deslocamento da câmera a partir do olho, em metros, eixos do modelo [direita, cima, trás]. */
  eyeOffset?: Vec3
  blenderBin: string
}

/** Um eixo da imagem: qual eixo do modelo ele mostra e o valor (m) em cada borda. */
export interface AxisSpan {
  axis: 'X' | 'Y' | 'Z'
  /** Na borda esquerda (horizontal) ou de baixo (vertical). */
  from: number
  /** Na borda direita (horizontal) ou de cima (vertical). */
  to: number
}

export interface ViewExtent {
  horizontal: AxisSpan
  vertical: AxisSpan
}

export interface ClipSheet {
  png: Buffer
  /** Instante (s) de cada coluna. */
  times: number[]
  views: ClipView[]
  duration: number
  /** O que cada vista ortográfica enquadra, no espaço do modelo (na primeira coluna, se a câmera acompanha). */
  extents: Partial<Record<OrthoView, ViewExtent>>
  /** Deslocamento da câmera por coluna quando ela acompanha o personagem; vazio se ficou parada. */
  travel: ColumnTravel[]
}

/** O que o script grava sobre o enquadramento: centro no espaço do Blender e o lado da vista ortográfica (m). */
export interface Framing {
  center: Vec3
  scale: number
  /** Quanto a câmera de cada coluna foi deslocada para acompanhar o personagem, no espaço do Blender (SPEC-0773). */
  travel?: Vec3[]
}

/** Quanto a câmera andou num quadro da folha, em metros, nos eixos X e Z do glTF. */
export interface ColumnTravel {
  x: number
  z: number
}

/** Casas decimais do deslocamento (m) na resposta da ferramenta. */
const TRAVEL_DECIMALS = 2

/** O deslocamento de cada quadro por extenso: `quadro 1: x=0.00, z=0.00; quadro 2: …`. */
export function travelText(travel: readonly ColumnTravel[]): string {
  return travel.map((t, i) => `quadro ${i + 1}: x=${t.x.toFixed(TRAVEL_DECIMALS)}, z=${t.z.toFixed(TRAVEL_DECIMALS)}`).join('; ')
}

/**
 * O deslocamento da câmera de cada coluna no espaço do modelo, ou vazio se a câmera ficou parada.
 * Blender (x, y) → glTF (x, −y).
 */
export function columnTravel(framing: Framing): ColumnTravel[] {
  const travel = framing.travel ?? []
  if (!travel.some((t) => t[0] !== 0 || t[1] !== 0)) return []
  return travel.map((t) => ({ x: t[0], z: t[1] === 0 ? 0 : -t[1] }))
}

const animationName = (a: { name?: string }, i: number): string => a.name ?? `animation_${i}`

const URI_SCHEME = /^[a-z][a-z0-9+.-]*:/i

/**
 * A cópia que vai para o Blender fica numa pasta temporária: a imagem externa do GLB (URI relativa) passa a apontar
 * para o arquivo de verdade, senão a prévia sai sem textura.
 */
export function absoluteImages(glb: Uint8Array, baseDir: string): Uint8Array {
  const { json, bin } = parseGlb(glb)
  const images = (json.images ?? []) as Array<{ uri?: string }>
  if (!images.some((i) => i.uri && !URI_SCHEME.test(i.uri) && !isAbsolute(i.uri))) return glb
  const fixed = images.map((i) => (i.uri && !URI_SCHEME.test(i.uri) && !isAbsolute(i.uri) ? { ...i, uri: resolve(baseDir, decodeURIComponent(i.uri)).replace(/\\/g, '/') } : i))
  return buildGlb({ ...json, images: fixed }, bin)
}

/** Cópia do GLB só com o clipe `name`: o JSON com uma animação, o BIN igual (o que sobra nele fica sem uso). */
export function soloClipGlb(glb: Uint8Array, name: string): Uint8Array {
  const { json, bin } = parseGlb(glb)
  const animations = (json.animations ?? []) as Array<{ name?: string }>
  const index = animations.findIndex((a, i) => animationName(a, i) === name)
  if (index < 0) throw new Error(`clipe "${name}" não existe no GLB (há: ${animations.map(animationName).join(', ') || 'nenhum'})`)
  return buildGlb({ ...json, animations: [animations[index]] }, bin)
}

/** O nó casa com o padrão: nome exato, ou prefixo quando o padrão termina em `*`. */
const matchesNode = (name: string, pattern: string): boolean =>
  pattern.endsWith('*') ? name.startsWith(pattern.slice(0, -1)) : name === pattern

/**
 * Cópia do GLB sem a malha dos nós `patterns` e dos descendentes deles: a arma que o jogo não liga, a cabeça na frente
 * da câmera do olho (SPEC-0798). Tira `mesh` e `skin` em vez de zerar a escala: malha com skin ignora o nó dela.
 * @throws Error se um padrão não casa com nenhum nó.
 */
export function hideNodes(glb: Uint8Array, patterns: readonly string[]): Uint8Array {
  if (!patterns.length) return glb
  const { json, bin } = parseGlb(glb)
  const nodes = (json.nodes ?? []) as Array<{ name?: string; mesh?: number; skin?: number; children?: number[] }>
  const names = nodes.map((n, i) => n.name ?? `node_${i}`)
  const unknown = patterns.filter((p) => !names.some((n) => matchesNode(n, p)))
  if (unknown.length) throw new Error(`hide: nenhum nó casa com ${unknown.map((p) => `"${p}"`).join(', ')} (há: ${names.join(', ')})`)
  const hidden = new Set<number>()
  const stack = names.flatMap((n, i) => (patterns.some((p) => matchesNode(n, p)) ? [i] : []))
  while (stack.length) {
    const i = stack.pop()!
    if (hidden.has(i)) continue
    hidden.add(i)
    stack.push(...(nodes[i]?.children ?? []))
  }
  const out = nodes.map((n, i) => {
    if (!hidden.has(i)) return n
    const { mesh: _mesh, skin: _skin, ...rest } = n
    return rest
  })
  return buildGlb({ ...json, nodes: out }, bin)
}

/** Cópia do GLB sem animação: o que o Blender importa fica na pose de descanso. */
export function restGlb(glb: Uint8Array): Uint8Array {
  const { json, bin } = parseGlb(glb)
  const { animations: _animations, ...rest } = json
  return buildGlb(rest, bin)
}

/** Duração do clipe: o maior tempo entre os canais. */
export function clipDuration(glb: Uint8Array, name: string): number {
  const clip = readAnimations(glb).find((c) => c.name === name)
  if (!clip) throw new Error(`clipe "${name}" não existe no GLB`)
  let end = 0
  for (const ch of clip.channels) for (const t of ch.times) end = Math.max(end, t)
  return end
}

/**
 * O que a vista enquadra no espaço do modelo (o do glTF), a partir do centro no Blender (Z cima, −Y frente) e do
 * lado da vista ortográfica. As direções seguem a câmera de cada vista do script (SPEC-0768).
 */
export function viewExtent(view: OrthoView, framing: Framing): ViewExtent {
  const half = framing.scale / 2
  // Blender (x, y, z) → glTF (x, z, −y)
  const [x, y, z] = [framing.center[0], framing.center[2], -framing.center[1]]
  const rising = (axis: AxisSpan['axis'], c: number): AxisSpan => ({ axis, from: c - half, to: c + half })
  const falling = (axis: AxisSpan['axis'], c: number): AxisSpan => ({ axis, from: c + half, to: c - half })
  switch (view) {
    case 'front':
      return { horizontal: rising('X', x), vertical: rising('Y', y) }
    case 'back':
      return { horizontal: falling('X', x), vertical: rising('Y', y) }
    case 'side':
      return { horizontal: falling('Z', z), vertical: rising('Y', y) }
    case 'top':
      return { horizontal: rising('X', x), vertical: falling('Z', z) }
  }
}

/**
 * Renderiza a folha: os quadros do clipe `clip`, ou a pose de descanso com `clip` nulo.
 * @throws Error sem o clipe, sem Blender ou se o Blender não gravar a folha.
 */
export async function renderClipSheet(glb: Uint8Array, clip: string | null, opts: ClipSheetOptions): Promise<ClipSheet> {
  const frames = clip === null ? 1 : (opts.frames ?? DEFAULT_FRAMES)
  const views = [...(opts.views?.length ? opts.views : (['front', 'side'] as const))]
  const duration = clip === null ? 0 : clipDuration(glb, clip)
  const stripped = clip === null ? restGlb(glb) : soloClipGlb(glb, clip)
  const shown = hideNodes(stripped, opts.hide ?? [])
  const source = opts.baseDir ? absoluteImages(shown, opts.baseDir) : shown
  const work = await mkdtemp(join(tmpdir(), 'cortex_anim_'))
  try {
    const glbPath = join(work, 'clip.glb')
    const outPng = join(work, 'sheet.png')
    const framingPath = join(work, 'framing.json')
    const script = join(work, 'preview.py')
    await writeFile(glbPath, source)
    await writeFile(script, buildPreviewScript({ glbPath, outPng, framingPath, workDir: work, frames, views, size: opts.size ?? DEFAULT_CELL_PX, animated: clip !== null, skeleton: opts.skeleton ?? false, eyeOffset: opts.eyeOffset ?? [0, 0, 0] }), 'utf-8')
    await runBlender(opts.blenderBin, script)
    if (!existsSync(outPng) || !existsSync(framingPath)) throw new Error('o Blender rodou mas não gravou a folha de quadros')
    const framing = JSON.parse(await readFile(framingPath, 'utf-8')) as Framing
    const times = Array.from({ length: frames }, (_, i) => (frames > 1 ? (duration * i) / (frames - 1) : 0))
    const ortho = views.filter((v): v is OrthoView => v !== 'eye')
    const extents = Object.fromEntries(ortho.map((v) => [v, viewExtent(v, framing)])) as Partial<Record<OrthoView, ViewExtent>>
    return { png: await readFile(outPng), times, views, duration, extents, travel: columnTravel(framing) }
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => undefined)
  }
}
