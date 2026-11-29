import { z } from 'zod'
import type { CatalogClip, LibraryCatalog } from '../anim/libraryCatalog.js'
import { POSTURES, postureOf, readCatalog, searchCatalog, type Posture } from '../anim/librarySearch.js'
import { defineTool, textResult } from '../toolDef.js'
import { NO_LIBRARY, defaultLibrary, resolveSourceGlb } from './anim.js'

/**
 * `anim_library` (SPEC-0776): procura um movimento na biblioteca de clipes (a de um pacote de animações instalado, ou
 * um GLB do projeto) pelo catálogo que acompanha o GLB.
 */

export const DEFAULT_LIMIT = 12
export const MAX_LIMIT = 100
/** Abaixo disto (m) o clipe é "no lugar". */
const IN_PLACE_M = 0.3
const DECIMALS = 2
const POSTURE_LABEL: Record<Posture, string> = { standing: 'em pé', low: 'sentado/agachado', ground: 'no chão' }

/** Como seguir quando nenhum clipe serve: o caminho por poses (SPEC-0776 §3). */
export const NO_MOCAP_HINT =
  'Se nenhum clipe serve, crie o movimento por poses: anim_write_clip com keys e base no "idle" do próprio GLB ' +
  '(blend: "add"), para o corpo seguir com o movimento capturado; sem idle, as poses vão sobre a pose de descanso.'

/** Linha da tabela de um clipe. */
export function clipRow(c: CatalogClip): string {
  const posture = postureOf(c)
  const moves = c.travel === undefined ? '—' : c.travel < IN_PLACE_M ? 'no lugar' : `anda ${c.travel.toFixed(DECIMALS)} m`
  return `| ${c.name} | ${c.type || '—'} | ${c.duration.toFixed(DECIMALS)} | ${posture ? POSTURE_LABEL[posture] : '—'} | ${moves} |`
}

/** Tipos do catálogo com a contagem: `Gestos (6), Sentado (6)`. */
export function typeCounts(catalog: LibraryCatalog): string {
  const count = new Map<string, number>()
  for (const c of catalog.clips) count.set(c.type || '(sem tipo)', (count.get(c.type || '(sem tipo)') ?? 0) + 1)
  return [...count].map(([type, n]) => `${type} (${n})`).join(', ')
}

export const animLibraryTool = defineTool({
  name: 'anim_library',
  description:
    'Procura um movimento na biblioteca de clipes de captura de movimento do projeto: a de um pacote de animações ' +
    'instalado pelo cortex.json (conversa, gestos, sentado, briga, tiro, morte, veículo…) ou um .glb do projeto. USE ANTES de ' +
    'animar por poses: movimento capturado sai natural, pose escrita do zero sai dura. Busque em INGLÊS (os nomes vêm ' +
    'do Mixamo): "wave", "rifle reload", "sit talk". Sem query, lista os tipos. A resposta traz nome, tipo, duração, ' +
    'postura (em pé, sentado/agachado, no chão) e se o clipe anda. Depois: anim_write_clip { base: "<nome>", baseGlb }, ' +
    'ou direto anim_write_clip { baseSearch: "<palavras>" }.',
  scope: 'project',
  schema: {
    query: z.string().optional().describe('Palavras do movimento, em inglês. Sem isso, lista os tipos e os clipes.'),
    type: z.string().optional().describe('Só um tipo do catálogo (ex.: Gestos, BrigaAtaque).'),
    posture: z.enum(POSTURES as [Posture, ...Posture[]]).optional().describe('standing (em pé), low (sentado ou agachado) ou ground (no chão).'),
    library: z.string().optional().describe('package:<id> (pacote de animações instalado) ou um .glb do projeto. Padrão: a primeira biblioteca de pacote de animações instalada.'),
    limit: z.number().int().min(1).max(MAX_LIMIT).optional().describe(`Quantos resultados. Padrão ${DEFAULT_LIMIT}.`),
  },
  handler: async ({ query, type, posture, library, limit }, ctx) => {
    const ref = library ?? (await defaultLibrary(ctx))
    // projeto sem pacote de animações: diz como instalar e o caminho que resta
    if (!ref) return textResult(`${NO_LIBRARY[0]!.toUpperCase()}${NO_LIBRARY.slice(1)}. Com o pacote instalado, esta busca passa a listar os clipes dele.\n\n${NO_MOCAP_HINT}`)
    const catalog = await readCatalog(await resolveSourceGlb(ref, ctx))
    const found = searchCatalog(catalog, query ?? '', { type, posture, limit: limit ?? DEFAULT_LIMIT })
    const types = `Tipos em ${ref}: ${typeCounts(catalog)}.`
    if (found.length === 0) {
      return textResult(`Nenhum clipe de ${ref} casa com ${query ? `"${query}"` : 'esses filtros'}. ${types}\n\n${NO_MOCAP_HINT}`)
    }
    const partial = Boolean(query) && !found[0]!.complete
    const header = ['| Clipe | Tipo | Duração (s) | Postura | Deslocamento |', '| --- | --- | --- | --- | --- |']
    return textResult(
      `${found.length} clipe(s) de ${ref}${query ? ` para "${query}"` : ''}${partial ? ' (nenhum casa todas as palavras: estes casam parte)' : ''}.\n\n` +
        `${[...header, ...found.map((m) => clipRow(m.clip))].join('\n')}\n\n${types}\n\n` +
        `Para usar: anim_write_clip { glb, name, base: "<Clipe>", baseGlb: "${ref}" } e confira com anim_preview. ${NO_MOCAP_HINT}`,
    )
  },
})
