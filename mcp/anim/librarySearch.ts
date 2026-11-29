import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { readAnimations } from '../../electron/renderer/glbAnimations.js'
import { channelsEnd } from './baseClip.js'
import type { CatalogClip, LibraryCatalog } from './libraryCatalog.js'

/**
 * Busca na biblioteca de clipes (SPEC-0776): casa as palavras da busca com o nome e o tipo de cada clipe do catálogo
 * e ordena por quanto casou, pela postura e pelo nome mais enxuto.
 */

export type Posture = 'standing' | 'low' | 'ground'
export const POSTURES: readonly Posture[] = ['standing', 'low', 'ground']

/** A partir desta fração da altura de descanso o quadril está em pé; abaixo de `LOW_MIN`, no chão. */
const STANDING_MIN = 0.72
const LOW_MIN = 0.4
/** Menor raiz aceita: abaixo disso a palavra fica inteira (`die` não vira `di`). */
const MIN_STEM = 3
/** Do maior para o menor: vale o primeiro que deixa uma raiz aceita (`dies` perde só o `s`). */
const SUFFIXES = ['ing', 'ed', 'es', 'e', 's']
/** Consoante dobrada no fim da raiz (`hitt`, `runn`, `jogg`). */
const DOUBLED_END = /([b-df-hj-np-tv-z])\1$/
/** Palavras da busca que dizem a postura: com uma delas, em pé deixa de ser a preferência. */
const POSTURE_WORDS: Record<string, Posture> = {
  sit: 'low', sitting: 'low', seated: 'low', crouch: 'low', crouched: 'low', crouching: 'low', kneel: 'low', kneeling: 'low',
  prone: 'ground', lying: 'ground', ground: 'ground', death: 'ground', dying: 'ground', knocked: 'ground', fall: 'ground', falling: 'ground',
}
const DURATION_DECIMALS = 100

export interface Match {
  clip: CatalogClip
  /** Quantas palavras da busca casaram. */
  matched: number
  /** Todas as palavras da busca casaram. */
  complete: boolean
}

export interface SearchOptions {
  type?: string
  posture?: Posture
  limit?: number
}

/** Postura do clipe pela menor altura do quadril; indefinida quando o catálogo não a mediu. */
export function postureOf(clip: CatalogClip): Posture | undefined {
  if (clip.hipsMin === undefined) return undefined
  return clip.hipsMin >= STANDING_MIN ? 'standing' : clip.hipsMin >= LOW_MIN ? 'low' : 'ground'
}

/** Palavras de um texto: sem caixa, só letras e números. */
export function words(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
}

/** Raiz da palavra: sem o sufixo e sem a consoante dobrada que ele deixa (`hitting` → `hit`, `waving` → `wav`). */
const stem = (word: string): string => {
  for (const suffix of SUFFIXES) {
    if (!word.endsWith(suffix)) continue
    const cut = word.slice(0, -suffix.length).replace(DOUBLED_END, '$1')
    if (cut.length >= MIN_STEM) return cut
  }
  return word
}

/**
 * Duas palavras casam quando têm a mesma raiz: `wave` e `Waving`, `hit` e `Hitting`, `punch` e `Punches`. Começo
 * igual não basta: `run` não casa `runway`, nem `head` casa `Headbutt`.
 */
export function sameWord(a: string, b: string): boolean {
  return a === b || stem(a) === stem(b)
}

/**
 * Os clipes do catálogo que casam com a busca, do melhor para o pior. Sem busca, todos os que passam nos filtros, na
 * ordem do catálogo.
 * @example searchCatalog(catalog, 'rifle reload', { posture: 'standing' })
 */
export function searchCatalog(catalog: LibraryCatalog, query: string, opts: SearchOptions = {}): Match[] {
  const asked = words(query)
  const wanted = opts.posture ?? asked.map((w) => POSTURE_WORDS[w]).find(Boolean) ?? 'standing'
  const pool = catalog.clips.filter((c) => (!opts.type || c.type.toLowerCase() === opts.type.toLowerCase()) && (!opts.posture || postureOf(c) === opts.posture))
  if (asked.length === 0) return pool.slice(0, opts.limit).map((clip) => ({ clip, matched: 0, complete: true }))
  const scored = pool
    .map((clip) => {
      const own = [...words(clip.name), ...words(clip.type)]
      const matched = asked.filter((w) => own.some((o) => sameWord(w, o))).length
      const spare = words(clip.name).filter((o) => !asked.some((w) => sameWord(w, o))).length
      return { clip, matched, complete: matched === asked.length, spare, off: postureOf(clip) === wanted ? 0 : 1 }
    })
    .filter((m) => m.matched > 0)
  scored.sort((a, b) => Number(b.complete) - Number(a.complete) || b.matched - a.matched || a.off - b.off || a.spare - b.spare)
  return scored.slice(0, opts.limit).map(({ clip, matched, complete }) => ({ clip, matched, complete }))
}

/** O melhor clipe que casa TODAS as palavras da busca, ou `null`. */
export function bestMatch(catalog: LibraryCatalog, query: string): CatalogClip | null {
  // busca sem nenhuma palavra ("!!!", "..."): `searchCatalog` devolveria o catálogo inteiro, e o primeiro clipe não foi pedido
  if (words(query).length === 0) return null
  const [top] = searchCatalog(catalog, query, { limit: 1 })
  return top?.complete ? top.clip : null
}

/**
 * Catálogo de uma biblioteca: o `.json` ao lado do GLB; sem ele, os clipes do próprio GLB só com nome e duração.
 */
export async function readCatalog(glbFile: string): Promise<LibraryCatalog> {
  const beside = glbFile.replace(/\.glb$/i, '.json')
  if (existsSync(beside)) {
    // um .json ao lado pode ser outra coisa (a config de skin de um personagem): só é catálogo se tem a lista `clips`
    let parsed: Partial<LibraryCatalog> | null = null
    try {
      parsed = JSON.parse(await readFile(beside, 'utf8')) as Partial<LibraryCatalog>
    } catch {
      parsed = null
    }
    if (parsed && Array.isArray(parsed.clips)) {
      const optionalNumber = (v: unknown): boolean => v === undefined || (typeof v === 'number' && Number.isFinite(v))
      const bad = parsed.clips.findIndex(
        (c) => typeof c?.name !== 'string' || typeof c.duration !== 'number' || (c.type !== undefined && typeof c.type !== 'string') || !optionalNumber(c.hipsMin) || !optionalNumber(c.travel),
      )
      if (bad >= 0) throw new Error(`catálogo ${beside} inválido: o clipe ${bad + 1} precisa de name (texto), duration (número) e type (texto); hipsMin e travel, se vierem, são números`)
      return { clips: parsed.clips.map((c) => ({ ...c, type: c.type ?? '' })) }
    }
  }
  const bytes = await readFile(glbFile).catch(() => {
    throw new Error(`não consegui ler ${glbFile}`)
  })
  const clips = readAnimations(new Uint8Array(bytes))
  return { clips: clips.map((c) => ({ name: c.name, type: '', duration: Math.round(channelsEnd(c.channels) * DURATION_DECIMALS) / DURATION_DECIMALS })) }
}
