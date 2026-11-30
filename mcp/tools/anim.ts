import { z } from 'zod'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { animationNames, parseGlb, readAnimations, replaceAnimations } from '../../electron/renderer/glbAnimations.js'
import { animatableNodes, localAxes, readRig } from '../anim/glbSkeleton.js'
import { MAX_BASE_SPEED, MIN_BASE_SPEED, channelsEnd, loopsCleanly, type Blend } from '../anim/baseClip.js'
import { bestMatch, readCatalog, searchCatalog, words } from '../anim/librarySearch.js'
import { DEFAULT_FPS, MAX_DURATION_S, MAX_FPS, MAX_KEYS, MIN_FPS, bakeClip, type BaseLayer } from '../anim/keyposes.js'
import { CLIP_VIEWS, DEFAULT_CELL_PX, DEFAULT_FRAMES, MAX_CELL_PX, MAX_FRAMES, MIN_CELL_PX, MIN_FRAMES, renderClipSheet, travelText, type AxisSpan } from '../anim/renderClip.js'
import type { Vec3 } from '../anim/quat.js'
import { PACKAGE_PREFIX, listAnimLibraries, resolvePackageGlb } from '../anim/animPackages.js'
import { retargetClip } from '../anim/retarget.js'
import { isInside } from '../context.js'
import { defineTool, textResult, type ToolContext } from '../toolDef.js'

/**
 * Animação por poses-chave (ADR-0765, SPEC-0766): ler o esqueleto de um GLB, gravar um clipe descrito por poses e
 * ver a folha de quadros dele. Rodam em Node, sem o Studio aberto.
 */

const vec3 = z.tuple([z.number(), z.number(), z.number()])
/** Casas decimais da posição (m) e dos eixos na tabela do esqueleto. */
const POSITION_DECIMALS = 3
const AXIS_DECIMALS = 2
const TIME_DECIMALS = 2
/** Pasta padrão das folhas de quadros, dentro do projeto. */
const SHEET_DIR = join('.cortex', 'anim')
/** Pasta de artefatos do projeto: só nela a folha pode sobrescrever um arquivo que já existe. */
const SCRATCH_DIR = '.cortex'

/** Canais do clipe base que o clipe novo copia (weights, de morph, fica de fora: SPEC-0770). */
const BASE_PATHS = new Set(['rotation', 'translation', 'scale'])

/** Quantos ossos sem par a resposta do retarget lista. */
const MAX_UNPAIRED_SHOWN = 12
/** Quantos nós o `hide` do anim_preview aceita (SPEC-0798). */
const MAX_HIDDEN = 32

/** Nome da folha da pose de descanso (sem clipe). */
const REST_NAME = 'rest'

/** Caminho absoluto do GLB, recusando o que sai do projeto. */
export function resolveGlb(glb: string, ctx: ToolContext): string {
  if (glb.startsWith(PACKAGE_PREFIX)) throw new Error(`"${glb}": biblioteca de pacote só serve de leitura (anim_skeleton, baseGlb); aqui vai um .glb do projeto`)
  const file = isAbsolute(glb) ? glb : resolve(ctx.projectRoot, glb)
  if (!isInside(ctx.projectRoot, file)) throw new Error(`"${glb}" fica fora do projeto`)
  if (!file.toLowerCase().endsWith('.glb')) throw new Error(`"${glb}" não é um .glb`)
  return file
}

/**
 * GLB que só vai ser lido: um caminho do projeto, ou `package:<id>` (ou `package:<id>/<biblioteca>`) para a biblioteca
 * de clipes de um pacote de animações instalado em `assets/packages/` (ADR-0774, SPEC-0775 §2).
 */
export async function resolveSourceGlb(glb: string, ctx: ToolContext): Promise<string> {
  return glb.startsWith(PACKAGE_PREFIX) ? resolvePackageGlb(glb, ctx.projectRoot) : resolveGlb(glb, ctx)
}

export async function readGlb(file: string): Promise<Uint8Array> {
  try {
    return new Uint8Array(await readFile(file))
  } catch {
    throw new Error(`não consegui ler ${file}`)
  }
}

const fmt = (v: Vec3, decimals: number): string => v.map((n) => (Object.is(Number(n.toFixed(decimals)), -0) ? 0 : n).toFixed(decimals)).join(', ')

export const animSkeletonTool = defineTool({
  name: 'anim_skeleton',
  description:
    'Lê o esqueleto de um .glb para animar por poses-chave: cada nó animável (juntas do skin; num prop sem skin, os nós ' +
    'com nome) com o pai, a posição na pose de descanso (m, espaço do modelo: X esquerda do modelo, Y cima, Z frente) e para onde ' +
    'apontam os eixos locais dele. Lista também os clipes que o GLB já tem. Use antes de anim_write_clip.',
  scope: 'project',
  schema: {
    glb: z.string().min(1).describe('Caminho do .glb, relativo à raiz do projeto, ou package:<id> para a biblioteca de clipes de um pacote de animações instalado (ex.: package:cortex-mixamo-animations).'),
    all: z.boolean().optional().describe('Lista todos os nós com nome, não só as juntas.'),
  },
  handler: async ({ glb, all }, ctx) => {
    const file = await resolveSourceGlb(glb, ctx)
    const bytes = await readGlb(file)
    const rig = readRig(parseGlb(bytes).json)
    const nodes = animatableNodes(rig, all)
    const nameOf = new Map(rig.map((n) => [n.index, n.name]))
    const lines = ['| Nó | Pai | Posição (x, y, z) m | Eixo X local → | Eixo Y local → | Eixo Z local → |', '| --- | --- | --- | --- | --- | --- |']
    for (const n of nodes) {
      const axes = localAxes(n)
      const parent = n.parent === null ? '—' : nameOf.get(n.parent) || `#${n.parent}`
      lines.push(`| ${n.name} | ${parent} | ${fmt(n.worldPosition, POSITION_DECIMALS)} | ${fmt(axes.x, AXIS_DECIMALS)} | ${fmt(axes.y, AXIS_DECIMALS)} | ${fmt(axes.z, AXIS_DECIMALS)} |`)
    }
    const clips = readAnimations(bytes).map((c) => {
      let end = 0
      for (const ch of c.channels) for (const t of ch.times) end = Math.max(end, t)
      return `- ${c.name}: ${end.toFixed(TIME_DECIMALS)} s, ${c.channels.length} canais`
    })
    return textResult(
      `${nodes.length} nó(s) animável(is) em ${glb.startsWith(PACKAGE_PREFIX) ? glb : relative(ctx.projectRoot, file).replace(/\\/g, '/')}.\n\n${lines.join('\n')}\n\n` +
        `Clipes (${clips.length}):\n${clips.join('\n') || '- nenhum'}\n\n` +
        'O rot do anim_write_clip é nos eixos do MODELO (não nos locais do nó): giro positivo em X leva o que aponta ' +
        'para cima em direção à frente; em Y, a frente em direção à esquerda do modelo; em Z, o lado esquerdo em direção a cima (braço esquerdo sobe com Z positivo, o direito com Z negativo).',
    )
  },
})

/**
 * A biblioteca usada quando a chamada não cita uma (anim_library, baseSearch): a primeira de um pacote de animações
 * instalado no projeto (ADR-0774), ou nenhuma.
 */
export async function defaultLibrary(ctx: ToolContext): Promise<string | undefined> {
  return (await listAnimLibraries(ctx.projectRoot))[0]?.ref
}
/** O que dizer quando o projeto não tem nenhuma: a ferramenta segue só com as poses, ou orienta a instalar. */
export const NO_LIBRARY = 'o projeto não tem pacote de animações instalado (declare um em "packages" no cortex.json e abra o projeto no Studio)'
/** Clipe do personagem usado de base quando nenhum mocap casa com a busca. */
const OWN_IDLE = /^idle$/i
/** Quantos clipes próximos a resposta cita quando nenhum casa. */
const MAX_NEAR_SHOWN = 6

/** Os campos de base do anim_write_clip: o que o baseSearch lê da chamada e o que devolve resolvido. */
type BaseArgs = { base?: string; blend?: Blend; baseSpeed?: number; baseGlb?: string; baseInPlace?: boolean; keys?: unknown[] }

/**
 * Resolve o `baseSearch` (SPEC-0776). Com um clipe da biblioteca casando todas as palavras, ele vira a base. Sem
 * nenhum, a base vira o `idle` do personagem em `blend: add`, ou fica vazia (pose de descanso).
 * @throws Error quando nada casa e faltam as poses.
 */
async function pickBase(search: string, args: BaseArgs, ownClips: readonly string[], ctx: ToolContext): Promise<{ args: BaseArgs; note: string }> {
  // biblioteca pedida e não resolvida: erro. Sem pedido, vale a primeira de um pacote de animações instalado
  const library = args.baseGlb ?? (await defaultLibrary(ctx))
  let near: string[] = []
  let why = library ? `nenhum mocap de ${library} casa com "${search}"` : NO_LIBRARY
  if (library) {
    const file = await resolveSourceGlb(library, ctx)
    // catálogo ilegível ou malformado é erro com a causa, não "biblioteca indisponível"
    const catalog = await readCatalog(file)
    const hit = bestMatch(catalog, search)
    if (hit) return { args: { base: hit.name, baseGlb: library }, note: `Mocap "${hit.name}"${hit.type ? ` [${hit.type}]` : ''} de ${library} escolhido para "${search}".` }
    // sem palavra na busca não há "mais próximos": a busca vazia listaria o catálogo inteiro
    near = words(search).length ? searchCatalog(catalog, search, { limit: MAX_NEAR_SHOWN }).map((m) => m.clip.name) : []
  }
  const closest = near.length ? ` Mais próximos: ${near.join(', ')}.` : ''
  if (!args.keys?.length) throw new Error(`${why}.${closest} Tente outras palavras (anim_library lista os tipos) ou passe keys para criar o movimento por poses`)
  const idle = ownClips.find((n) => OWN_IDLE.test(n))
  const blend = args.blend ?? 'add'
  const over = idle ? `o "${idle}" do próprio GLB (${blend})` : 'a pose de descanso'
  // sem idle não há base: blend e baseSpeed pedidos ficam sem efeito, e a resposta avisa
  const dropped = !idle && (args.blend !== undefined || args.baseSpeed !== undefined) ? ' O GLB não tem idle: blend e baseSpeed foram ignorados.' : ''
  return {
    args: { base: idle, blend: idle ? blend : undefined, baseSpeed: idle ? args.baseSpeed : undefined, baseGlb: undefined, baseInPlace: undefined },
    note: `${why[0]!.toUpperCase()}${why.slice(1)}: movimento criado pelas poses sobre ${over}.${dropped}${closest}`,
  }
}

const bonePose = z.object({
  rot: vec3.optional().describe('Giro em graus [x, y, z] somado ao descanso, Euler XYZ nos eixos do modelo.'),
  pos: vec3.optional().describe('Deslocamento em metros [x, y, z] somado ao descanso, nos eixos do modelo.'),
  scale: vec3.optional().describe('Fator [x, y, z] sobre a escala de descanso, nos eixos locais.'),
})

export const animWriteClipTool = defineTool({
  name: 'anim_write_clip',
  description:
    'Cria (ou troca) um clipe de animação num .glb a partir de poses-chave e grava o GLB; malha, skin e os outros ' +
    'clipes ficam como estão. Cada pose é { t, bones: { <nó>: { rot?, pos?, scale? } } }, relativa à pose de descanso: ' +
    'rot em graus (Euler XYZ) nos eixos do MODELO (X esquerda do modelo, Y cima, Z frente), pos em metros nos mesmos eixos, scale ' +
    'como fator. Só cite o nó nas poses em que ele muda; nó não citado em nenhuma pose não é animado. A engine ' +
    'interpola por spline (ease smooth) e amostra a fps. loop fecha o ciclo sem tranco. Um clipe com o mesmo nome só é ' +
    'trocado com overwrite. Veja os nós com anim_skeleton e o resultado com anim_preview. PREFIRA partir de um clipe ' +
    'que o GLB já tem (base): o clipe novo copia o movimento capturado dele e as poses mexem só nos nós citados, ' +
    'trocando o movimento deles (blend replace, relativo ao descanso) ou somando o giro por cima do base (blend add). ' +
    'Ex.: apontar para um lugar = base idle + poses do braço; o resto do corpo segue respirando. O base também pode vir de OUTRO ' +
    '.glb (baseGlb: uma biblioteca montada pelo anim_import_fbx, ou outro personagem): o clipe é levado a este ' +
    'esqueleto pelo nome dos ossos. Liste os clipes da biblioteca com anim_skeleton.',
  scope: 'project',
  schema: {
    glb: z.string().min(1).describe('Caminho do .glb, relativo à raiz do projeto.'),
    name: z.string().min(1).describe('Nome do clipe.'),
    duration: z.number().positive().max(MAX_DURATION_S).optional().describe('Duração em segundos. Obrigatória sem base; com base, o padrão é a duração dele dividida por baseSpeed.'),
    base: z.string().min(1).optional().describe('Nome de um clipe do mesmo GLB do qual o clipe novo parte: todos os canais dele são copiados.'),
    blend: z.enum(['replace', 'add']).optional().describe('Só com base. replace (padrão): a pose citada entra no lugar do base, relativa ao descanso. add: o giro/deslocamento soma ao movimento do base.'),
    baseSpeed: z.number().min(MIN_BASE_SPEED).max(MAX_BASE_SPEED).optional().describe('Só com base. Velocidade com que o base é lido (2 = o dobro). Padrão 1.'),
    baseSearch: z.string().min(1).optional().describe('Palavras do movimento, em inglês (ex.: "wave", "rifle reload"), no lugar de base: a ferramenta procura na biblioteca (baseGlb, ou o pacote de animações instalado no projeto) e usa o clipe que casa todas as palavras. Sem nenhum, as poses de keys vão sobre o idle do próprio GLB (blend add) ou sobre o descanso; sem keys, erro com os clipes mais próximos.'),
    baseGlb: z.string().min(1).optional().describe('De onde vem o clipe base: package:<id> (a biblioteca de um pacote de animações instalado pelo cortex.json, ex.: package:cortex-mixamo-animations) ou outro .glb do projeto (uma biblioteca montada pelo anim_import_fbx, ou outro personagem). O clipe é adaptado ao esqueleto deste GLB (retarget, SPEC-0772).'),
    baseInPlace: z.boolean().optional().describe('Só com baseGlb. Tira o deslocamento horizontal do quadril (andar e correr que o jogo move).'),
    keys: z
      .array(z.object({ t: z.number().min(0).describe('Instante da pose, em segundos.'), bones: z.record(z.string(), bonePose) }))
      .max(MAX_KEYS)
      .optional()
      .describe('Poses-chave. Pode faltar quando há base: o clipe novo é o base, sem ajuste.'),
    loop: z.boolean().optional().describe('O clipe é um ciclo: o fim emenda no começo.'),
    ease: z.enum(['smooth', 'linear']).optional().describe('smooth (padrão): spline que passa pelas chaves sem parar; linear.'),
    fps: z.number().min(MIN_FPS).max(MAX_FPS).optional().describe(`Amostras por segundo. Padrão ${DEFAULT_FPS}.`),
    overwrite: z.boolean().optional().describe('Troca o clipe que já existe com esse nome.'),
  },
  handler: async ({ glb, overwrite, baseSearch, duration, keys, ...args }, ctx) => {
    const file = resolveGlb(glb, ctx)
    const bytes = await readGlb(file)
    if (baseSearch !== undefined && args.base !== undefined) throw new Error('use base (o nome exato do clipe) ou baseSearch (palavras), não os dois')
    // baseSearch: o mocap que casa com as palavras; sem nenhum, as poses vão sobre o idle do próprio GLB (SPEC-0776)
    const picked = baseSearch === undefined ? undefined : await pickBase(baseSearch, { ...args, keys }, animationNames(bytes), ctx)
    const { base, blend, baseSpeed, baseGlb, baseInPlace, ...rest } = { ...args, ...picked?.args }
    const exists = animationNames(bytes).includes(rest.name)
    if (exists && !overwrite) throw new Error(`o GLB já tem o clipe "${rest.name}": passe overwrite: true para trocar, ou use outro nome`)
    if (!base && (blend !== undefined || baseSpeed !== undefined || baseGlb !== undefined)) throw new Error('blend, baseSpeed e baseGlb só valem com base')
    if (!baseGlb && baseInPlace !== undefined) throw new Error('baseInPlace só vale com baseGlb')
    const rig = readRig(parseGlb(bytes).json)
    let layer: BaseLayer | undefined
    let baseDuration = 0
    let retarget = ''
    if (base) {
      const from = baseGlb ? await readGlb(await resolveSourceGlb(baseGlb, ctx)) : bytes
      const found = readAnimations(from).find((c) => c.name === base)
      if (!found) throw new Error(`${baseGlb ? `"${baseGlb}"` : 'o GLB'} não tem o clipe base "${base}" (há: ${animationNames(from).join(', ') || 'nenhum'})`)
      let clip = { name: found.name, channels: found.channels.filter((c) => BASE_PATHS.has(c.path)) }
      if (baseGlb) {
        const moved = retargetClip(clip, readRig(parseGlb(from).json), rig, { inPlace: baseInPlace })
        clip = moved.clip
        const shown = moved.unpaired.slice(0, MAX_UNPAIRED_SHOWN).join(', ')
        retarget = ` Retarget de "${baseGlb}": ${moved.paired} osso(s) casados` + (moved.unpaired.length ? `; sem par: ${shown}${moved.unpaired.length > MAX_UNPAIRED_SHOWN ? ', …' : ''}.` : '.')
      }
      layer = { clip, blend, speed: baseSpeed }
      baseDuration = channelsEnd(layer.clip.channels)
    }
    const length = duration ?? (baseDuration > 0 ? baseDuration / (baseSpeed ?? 1) : undefined)
    if (length === undefined) throw new Error(base ? `duration: o clipe base "${base}" não tem duração, informe uma` : 'duration: obrigatória sem base')
    if (length > MAX_DURATION_S) throw new Error(`duration: ${length.toFixed(TIME_DECIMALS)} s passa de ${MAX_DURATION_S} s`)
    const spec = { ...rest, keys: keys ?? [], duration: length }
    const clip = bakeClip(spec, rig, layer)
    const out = replaceAnimations(bytes, [clip])
    // grava ao lado e renomeia por cima: uma falha no meio não deixa o GLB do jogo pela metade
    const tmp = `${file}.tmp-${process.pid}`
    try {
      await writeFile(tmp, out)
      await rename(tmp, file)
    } catch (err) {
      await rm(tmp, { force: true }).catch(() => undefined) // não deixa o temporário ao lado do GLB
      throw err
    }
    const samples = clip.channels[0]?.times.length ?? 0
    return textResult(
      `Clipe "${spec.name}" ${exists ? 'trocado' : 'criado'} em ${relative(ctx.projectRoot, file).replace(/\\/g, '/')}: ` +
        `${Number(spec.duration.toFixed(TIME_DECIMALS))} s, ${clip.channels.length} canal(is), ${samples} amostras${spec.loop ? ', ciclo' : ''}.` +
        (picked ? ` ${picked.note}` : '') +
        (layer ? ` Base "${base}" (${blend ?? 'replace'}): ${layer.clip.channels.length} canal(is) copiados.` : '') +
        retarget +
        (layer && spec.loop && !loopsCleanly(spec.duration, baseSpeed ?? 1, baseDuration)
          ? ` ATENÇÃO: o ciclo não fecha, a duração não cobre um número inteiro de voltas do base (${baseDuration.toFixed(TIME_DECIMALS)} s).`
          : '') +
        ' Veja com anim_preview.',
    )
  },
})

export const animPreviewTool = defineTool({
  name: 'anim_preview',
  description:
    'Folha de quadros (PNG) de um .glb, renderizada no Blender: uma linha por vista (front, side, back, top; padrão ' +
    'front e side) e uma coluna por instante do clipe, do início ao fim. Sem clip, mostra a pose de descanso (use para ' +
    'ver a malha antes de anim_rig). Câmera ortográfica fixa; a resposta diz, em metros no espaço do modelo, o que ' +
    'cada vista enquadra, para ler coordenadas na imagem. Na vista side o modelo olha para a esquerda. skeleton ' +
    'desenha os ossos em vermelho por cima da malha translúcida (para conferir um rig). hide esconde nós (a arma que o ' +
    'jogo não liga, ex. weapon_rifle; prefixo com *, ex. head_*). A vista eye é a câmera de primeira pessoa: em ' +
    'perspectiva, no meio dos olhos, olhando para a frente do modelo (eyeOffset desloca, como o jogo; junte hide head_*). ' +
    'Grava em file (padrão ' +
    '.cortex/anim/<clipe>-<carimbo>.png) e devolve o caminho, os instantes e a imagem. Requer Blender.',
  scope: 'project',
  schema: {
    glb: z.string().min(1).describe('Caminho do .glb, relativo à raiz do projeto.'),
    clip: z.string().min(1).optional().describe('Nome do clipe. Sem ele, a pose de descanso.'),
    skeleton: z.boolean().optional().describe('Desenha os ossos por cima da malha translúcida.'),
    frames: z.number().int().min(MIN_FRAMES).max(MAX_FRAMES).optional().describe(`Quantos instantes. Padrão ${DEFAULT_FRAMES}.`),
    views: z.array(z.enum(CLIP_VIEWS as [string, ...string[]])).min(1).optional().describe('Linhas da folha. eye = do olho do personagem, em perspectiva (sem medida).'),
    hide: z.array(z.string().min(1)).max(MAX_HIDDEN).optional().describe('Nós que não aparecem: nome exato ou prefixo terminado em * (ex.: ["weapon_rifle", "head_*"]).'),
    eyeOffset: z.tuple([z.number(), z.number(), z.number()]).optional().describe('Só com a vista eye: deslocamento da câmera a partir do olho, em metros, eixos do modelo [direita, cima, trás].'),
    size: z.number().int().min(MIN_CELL_PX).max(MAX_CELL_PX).optional().describe(`Lado de cada quadro em px. Padrão ${DEFAULT_CELL_PX}.`),
    file: z.string().optional().describe('Onde salvar o PNG (absoluto ou relativo ao projeto; precisa terminar em .png; fora de .cortex/ não sobrescreve um arquivo que já existe).'),
  },
  handler: async ({ glb, clip, skeleton, frames, views, size, file, hide, eyeOffset }, ctx) => {
    if (eyeOffset && !views?.includes('eye')) throw new Error('eyeOffset só vale com a vista eye em views')
    const source = resolveGlb(glb, ctx)
    const out = file ? (isAbsolute(file) ? file : resolve(ctx.projectRoot, file)) : join(ctx.projectRoot, SHEET_DIR, `${(clip ?? REST_NAME).replace(/[^\w.-]/g, '_')}-${Date.now()}.png`)
    if (!isInside(ctx.projectRoot, out)) throw new Error(`"${file}" fica fora do projeto`)
    // o destino é sobrescrito: só um .png, para um erro de digitação não apagar um .glb ou uma cena do jogo
    if (!out.toLowerCase().endsWith('.png')) throw new Error(`"${file}" precisa terminar em .png`)
    // fora de .cortex/ um .png que já existe pode ser textura do jogo: não é trocado pela folha
    if (existsSync(out) && !isInside(join(ctx.projectRoot, SCRATCH_DIR), out)) throw new Error(`"${file}" já existe: escolha outro nome ou grave em ${SCRATCH_DIR}/`)
    const sheet = await renderClipSheet(await readGlb(source), clip ?? null, { frames, skeleton, baseDir: dirname(source), views: views as (typeof CLIP_VIEWS)[number][] | undefined, size, hide, eyeOffset, blenderBin: ctx.blenderBin })
    await mkdir(dirname(out), { recursive: true })
    await writeFile(out, sheet.png)
    const times = sheet.times.map((t) => t.toFixed(TIME_DECIMALS)).join(', ')
    const span = (s: AxisSpan): string => `${s.axis} de ${s.from.toFixed(TIME_DECIMALS)} a ${s.to.toFixed(TIME_DECIMALS)} m`
    const framing = sheet.views.map((v) => {
      const e = v === 'eye' ? undefined : sheet.extents[v]
      return e ? `- ${v}: da esquerda para a direita, ${span(e.horizontal)}; de baixo para cima, ${span(e.vertical)}` : `- ${v}: do olho, em perspectiva (sem medida)`
    })
    const columns = clip ? `Colunas (s): ${times}. Duração ${sheet.duration.toFixed(TIME_DECIMALS)} s.` : 'Pose de descanso.'
    // o clipe anda: a câmera acompanhou, e o quanto ele andou só aparece aqui (SPEC-0773)
    const follow = sheet.travel.length
      ? '\nO personagem anda: a câmera acompanha o deslocamento horizontal dele, e as medidas acima valem no primeiro quadro da folha. ' +
        `Deslocamento em cada quadro, em metros: ${travelText(sheet.travel)}`
      : ''
    return {
      content: [
        { type: 'text', text: `${out}\nLinhas (de cima para baixo): ${sheet.views.join(', ')}. ${columns}\nCada quadro enquadra:\n${framing.join('\n')}${follow}` },
        { type: 'image', data: sheet.png.toString('base64'), mimeType: 'image/png' },
      ],
    }
  },
})

export const animTools = [animSkeletonTool, animWriteClipTool, animPreviewTool]
