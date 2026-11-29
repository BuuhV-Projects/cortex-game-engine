import { z } from 'zod'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'
import { parseGlb, readAnimations, replaceAnimations, type BakedClip } from '../../electron/renderer/glbAnimations.js'
import { readRig } from '../anim/glbSkeleton.js'
import { buildImportScript, type ImportJob, type ImportReport } from '../anim/importScript.js'
import { catalogClip, clipType, slimClip, type LibraryCatalog } from '../anim/libraryCatalog.js'
import { restGlb } from '../anim/renderClip.js'
import { runBlender } from '../assets/renderThumbnails.js'
import { isInside } from '../context.js'
import { defineTool, textResult } from '../toolDef.js'
import { readGlb } from './anim.js'

/**
 * `anim_import_fbx` (ADR-0771, SPEC-0772 §1): monta uma biblioteca de clipes (um GLB com esqueleto e um clipe por
 * animação) a partir de uma pasta de FBX, como os do Mixamo baixados sem skin.
 */

export const MAX_FBX_FILES = 400
const FBX_EXT = '.fbx'
const GLB_EXT = '.glb'
const TIME_DECIMALS = 2

/** Os `.fbx` da pasta e das subpastas, em ordem de nome. */
export async function listFbx(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...(await listFbx(path)))
    else if (extname(entry.name).toLowerCase() === FBX_EXT) out.push(path)
  }
  return out.sort()
}

/** Nome do clipe de cada arquivo (o nome sem a extensão). Dois arquivos com o mesmo nome: erro com os dois caminhos. */
export function clipNames(files: readonly string[]): Map<string, string> {
  const byName = new Map<string, string>()
  for (const file of files) {
    const name = basename(file, extname(file))
    const other = byName.get(name)
    if (other) throw new Error(`dois arquivos viram o clipe "${name}": ${other} e ${file}`)
    byName.set(name, file)
  }
  return byName
}

/** Junta os clipes num GLB: `first` dá o esqueleto e cada clipe entra casando os nós pelo nome. */
export function mergeLibrary(first: Uint8Array, clips: ReadonlyArray<{ file: string; clip: BakedClip }>): Uint8Array {
  try {
    // uma chamada só (cada uma reescreve o GLB inteiro). Sem o índice: o nó é o de mesmo nome no esqueleto da biblioteca
    return replaceAnimations(
      restGlb(first),
      clips.map(({ clip }) => ({ name: clip.name, channels: clip.channels.map(({ index: _index, ...ch }) => ch) })),
    )
  } catch (err) {
    // a cirurgia cita o clipe ("clipe <nome>: …"): devolve o arquivo dele
    const message = (err as Error).message
    const culprit = clips.find(({ clip }) => message.startsWith(`clipe ${clip.name}:`))
    throw new Error(`${culprit ? culprit.file : 'biblioteca'}: o esqueleto não casa com o da biblioteca (${message})`)
  }
}

/** Uma linha por arquivo pulado: o caminho dentro da pasta de origem e o motivo. */
export function skippedLines(skipped: ReadonlyMap<string, string>, dir: string): string[] {
  return [...skipped].map(([file, reason]) => `- ${relative(dir, file).replace(/\\/g, '/')}: ${reason}`)
}

export const animImportFbxTool = defineTool({
  name: 'anim_import_fbx',
  description:
    'Monta uma biblioteca de clipes de animação: lê os .fbx de uma pasta (e subpastas), como os do Mixamo baixados sem ' +
    'skin, e grava UM .glb com o esqueleto e um clipe por arquivo (o nome do clipe é o do arquivo). Precisa do Blender. ' +
    'Grava também um catálogo .json ao lado (tipo = subpasta, duração, altura mínima do quadril e deslocamento) e deixa de fora o canal que não se mexe. ' +
    'Depois liste os clipes com anim_skeleton e use um deles em qualquer personagem com anim_write_clip { base, baseGlb }.',
  scope: 'project',
  schema: {
    dir: z.string().min(1).describe('Pasta com os .fbx, relativa à raiz do projeto.'),
    out: z.string().min(1).describe('Caminho do .glb de saída, relativo à raiz do projeto.'),
    overwrite: z.boolean().optional().describe('Troca a saída que já existe.'),
  },
  handler: async ({ dir, out, overwrite }, ctx) => {
    const source = isAbsolute(dir) ? dir : resolve(ctx.projectRoot, dir)
    const target = isAbsolute(out) ? out : resolve(ctx.projectRoot, out)
    if (!isInside(ctx.projectRoot, source)) throw new Error(`"${dir}" fica fora do projeto`)
    if (!isInside(ctx.projectRoot, target)) throw new Error(`"${out}" fica fora do projeto`)
    if (extname(target).toLowerCase() !== GLB_EXT) throw new Error(`"${out}" não é um .glb`)
    if (existsSync(target) && !overwrite) throw new Error(`"${out}" já existe: passe overwrite: true para trocar`)
    if (!existsSync(source)) throw new Error(`a pasta "${dir}" não existe`)
    const names = clipNames(await listFbx(source))
    if (names.size === 0) throw new Error(`nenhum .fbx em "${dir}"`)
    if (names.size > MAX_FBX_FILES) throw new Error(`arquivos demais: ${names.size} (o limite é ${MAX_FBX_FILES})`)

    const work = await mkdtemp(join(tmpdir(), 'cortex-anim-import-'))
    const tmp = `${target}.tmp-${process.pid}`
    const tmpCatalog = `${target}.catalog.tmp-${process.pid}`
    try {
      const jobs: Array<ImportJob & { name: string }> = [...names].map(([name, fbx], i) => ({ name, fbx, glb: join(work, `${i}${GLB_EXT}`) }))
      const script = join(work, 'import.py')
      const reportPath = join(work, 'report.json')
      await writeFile(script, buildImportScript(jobs.map(({ fbx, glb }) => ({ fbx, glb })), reportPath))
      await runBlender(ctx.blenderBin, script)

      // arquivo que o Blender não converteu é pulado e citado na resposta
      const report = JSON.parse(await readFile(reportPath, 'utf8')) as ImportReport
      const skipped = new Map(report.failed.map((f) => [f.fbx, f.reason]))
      const clips: Array<{ file: string; clip: BakedClip }> = []
      const catalog: LibraryCatalog = { clips: [] }
      let skeleton: Uint8Array | undefined
      for (const job of jobs) {
        if (skipped.has(job.fbx)) continue
        const bytes = await readGlb(job.glb)
        const [read] = readAnimations(bytes)
        if (!read) {
          skipped.set(job.fbx, 'o Blender não exportou animação')
          continue
        }
        skeleton ??= bytes
        const rig = readRig(parseGlb(bytes).json)
        const clip = { name: job.name, channels: read.channels }
        // o catálogo mede o clipe inteiro; o GLB leva só os canais que se mexem (SPEC-0775)
        catalog.clips.push(catalogClip(clip, clipType(job.fbx, source), rig))
        clips.push({ file: job.fbx, clip: slimClip(clip, rig) })
      }
      if (!skeleton) throw new Error(`nenhum .fbx de "${dir}" virou clipe:\n${skippedLines(skipped, source).join('\n')}`)
      const library = mergeLibrary(skeleton, clips)
      await mkdir(dirname(target), { recursive: true })
      const catalogPath = `${target.slice(0, -GLB_EXT.length)}.json`
      // os dois gravados em temporários antes de qualquer troca: falha de ESCRITA não troca nada. As duas trocas de
      // nome não são atômicas entre si: se a segunda falhar, rodar de novo conserta (SPEC-0775 §2)
      await writeFile(tmp, library)
      await writeFile(tmpCatalog, `${JSON.stringify(catalog, null, 1)}\n`)
      await rename(tmpCatalog, catalogPath)
      await rename(tmp, target)
      const lines = catalog.clips.map((c) => `- ${c.name}${c.type ? ` [${c.type}]` : ''}: ${c.duration.toFixed(TIME_DECIMALS)} s`)
      return textResult(
        `Biblioteca gravada em ${relative(ctx.projectRoot, target).replace(/\\/g, '/')}: ${clips.length} clipe(s), com o catálogo em ${relative(ctx.projectRoot, catalogPath).replace(/\\/g, '/')}.\n${lines.join('\n')}\n\n` +
          (skipped.size ? `Pulados (${skipped.size}):\n${skippedLines(skipped, source).join('\n')}\n\n` : '') +
          'Use em um personagem com anim_write_clip { base: "<clipe>", baseGlb: "<esta biblioteca>" }.',
      )
    } finally {
      await rm(tmp, { force: true }).catch(() => undefined)
      await rm(tmpCatalog, { force: true }).catch(() => undefined)
      await rm(work, { recursive: true, force: true }).catch(() => undefined)
    }
  },
})
