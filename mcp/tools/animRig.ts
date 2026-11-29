import { z } from 'zod'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { parseGlb } from '../../electron/renderer/glbAnimations.js'
import { MAX_BONES, resolveBones } from '../anim/rigBones.js'
import { buildRigScript, type RigReport } from '../anim/rigScript.js'
import { runBlender } from '../assets/renderThumbnails.js'
import { isInside } from '../context.js'
import { defineTool, textResult } from '../toolDef.js'
import { readGlb, resolveGlb } from './anim.js'

/**
 * `anim_rig` (ADR-0767, SPEC-0768): cria o esqueleto e o skin de um GLB que não tem, com as juntas dadas pelo
 * Claude. O Blender headless monta o `Armature`, pesa por bone heat e exporta um GLB novo.
 */

const vec3 = z.tuple([z.number(), z.number(), z.number()])
const RIGGED_SUFFIX = '-rigged.glb'
const GLB_EXTENSION = /\.glb$/i
/** Acima desta fração de vértices sem peso do bone heat, a resposta avisa que a deformação pode sair dura. */
const FALLBACK_WARNING_RATIO = 0.5

export const animRigTool = defineTool({
  name: 'anim_rig',
  description:
    'Cria o esqueleto e o skin de um .glb SEM esqueleto (NPC, animal, cauda, bandeira, corda: malha que precisa ' +
    'deformar). Peça rígida (porta, tampa, roda) não precisa: anime o nó com anim_write_clip. Cada osso é ' +
    '{ name, parent?, head, tail? } com posições em metros no espaço do modelo (X esquerda do modelo, Y cima, Z ' +
    'frente): head é a junta; sem tail, o osso vai até o filho. Veja a malha e as medidas com anim_preview (sem clip) ' +
    'antes, e confira o resultado com anim_preview { skeleton: true }. Os pesos são bone heat do Blender, até 4 ossos ' +
    'por vértice. Em humanoide, use os nomes do Mixamo (Hips, Spine, Spine1, Spine2, Neck, Head, LeftShoulder, ' +
    'LeftArm, LeftForeArm, LeftHand, LeftUpLeg, LeftLeg, LeftFoot, LeftToeBase e os Right). Em malha que ondula, uma ' +
    'cadeia de ossos ao longo dela. Grava um GLB novo (<nome>-rigged.glb ao lado, ou out); o original fica como está. ' +
    'Requer Blender.',
  scope: 'project',
  schema: {
    glb: z.string().min(1).describe('Caminho do .glb sem esqueleto, relativo à raiz do projeto.'),
    bones: z
      .array(
        z.object({
          name: z.string().min(1).describe('Nome do osso, único.'),
          parent: z.string().min(1).optional().describe('Nome do osso pai; sem ele, é raiz.'),
          head: vec3.describe('Onde o osso começa (a junta), [x, y, z] em metros no espaço do modelo.'),
          tail: vec3.optional().describe('Onde termina. Sem ele: a cabeça do filho, ou a continuação do pai.'),
        }),
      )
      .min(1)
      .max(MAX_BONES),
    out: z.string().optional().describe('Onde gravar o GLB com rig (termina em .glb). Padrão: <nome>-rigged.glb ao lado.'),
    overwrite: z.boolean().optional().describe('Troca o arquivo de saída se ele já existe.'),
  },
  handler: async ({ glb, bones, out, overwrite }, ctx) => {
    const source = resolveGlb(glb, ctx)
    const { json } = parseGlb(await readGlb(source))
    if ((json.skins ?? []).length) throw new Error(`"${glb}" já tem esqueleto: anime com anim_write_clip`)
    if (!(json.meshes ?? []).length) throw new Error(`"${glb}" não tem malha para rigar`)
    const resolved = resolveBones(bones)

    const target = out ? (isAbsolute(out) ? out : resolve(ctx.projectRoot, out)) : source.replace(GLB_EXTENSION, RIGGED_SUFFIX)
    if (!isInside(ctx.projectRoot, target)) throw new Error(`"${out}" fica fora do projeto`)
    if (!GLB_EXTENSION.test(target)) throw new Error(`"${out}" precisa terminar em .glb`)
    const shown = relative(ctx.projectRoot, target).replace(/\\/g, '/')
    if (existsSync(target) && !overwrite) throw new Error(`"${shown}" já existe: passe overwrite: true para trocar, ou outro out`)

    const work = await mkdtemp(join(tmpdir(), 'cortex_rig_'))
    // o Blender grava ao lado do destino e o arquivo é renomeado por cima: uma falha não deixa um GLB pela metade
    const staged = `${target}.tmp-${process.pid}.glb`
    try {
      const script = join(work, 'rig.py')
      const reportPath = join(work, 'report.json')
      await mkdir(dirname(target), { recursive: true })
      await writeFile(script, buildRigScript(source, staged, reportPath, resolved), 'utf-8')
      await runBlender(ctx.blenderBin, script)
      if (!existsSync(staged) || !existsSync(reportPath)) throw new Error('o Blender rodou mas não gravou o GLB com rig')
      const report = JSON.parse(await readFile(reportPath, 'utf-8')) as RigReport
      await rename(staged, target)
      const warning =
        report.vertices > 0 && report.fallbackVertices / report.vertices > FALLBACK_WARNING_RATIO
          ? ' ATENÇÃO: o bone heat não resolveu a maior parte da malha (em ilhas ou não manifold); os pesos vieram da distância aos ossos e a dobra pode sair dura.'
          : ''
      return textResult(
        `Rig criado em ${shown}: ${report.bones} osso(s), ${report.meshes} malha(s), ${report.vertices} vértices ` +
          `(${report.fallbackVertices} com peso pela distância).${warning} Confira com anim_preview { glb: "${shown}", skeleton: true } e anime com anim_write_clip.`,
      )
    } finally {
      await rm(staged, { force: true }).catch(() => undefined)
      await rm(work, { recursive: true, force: true }).catch(() => undefined)
    }
  },
})
