/**
 * Ferramentas `anim_*` do MCP (SPEC-0766) num projeto temporário: ler o esqueleto, gravar e reler o clipe, as
 * recusas e a cópia de um clipe só que vai para o Blender. O render em si (Blender) fica fora do teste unitário.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { animationNames, parseGlb, readAnimations } from '../../electron/renderer/glbAnimations.js'
import { clipDuration, soloClipGlb } from '../../mcp/anim/renderClip.js'
import { animSkeletonTool, animWriteClipTool, animPreviewTool } from '../../mcp/tools/anim.js'
import type { KeyPose } from '../../mcp/anim/keyposes.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

const GLB = 'npc.glb'
const FPS = 10
/** Índices dos nós no GLB sintético (o `Hips` do skin, não o homônimo fora dele). */
const HIPS_JOINT = 1
const ARM_JOINT = 3
let root: string
let ctx: ToolContext

const text = (r: { content: Array<{ type: string; text?: string }> }): string => r.content[0]!.text ?? ''
const onDisk = (): Uint8Array => new Uint8Array(readFileSync(join(root, GLB)))
type WriteArgs = Parameters<typeof animWriteClipTool.handler>[0]
const KEYS: KeyPose[] = [
  { t: 0, bones: { Right_Arm: { rot: [0, 0, 0] } } },
  { t: 0.5, bones: { Right_Arm: { rot: [0, 0, -70] }, Hips: { pos: [0, 0.05, 0] } } },
]
const wave = (extra: Partial<WriteArgs> = {}): WriteArgs => ({ glb: GLB, name: 'wave', duration: 1, fps: FPS, keys: KEYS, ...extra })

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'cortex-anim-'))
  ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
})
beforeEach(() => writeFileSync(join(root, GLB), rigGlb()))
afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('anim_skeleton', () => {
  it('lista as juntas com posição no modelo e os eixos locais', async () => {
    const out = text(await animSkeletonTool.handler({ glb: GLB }, ctx))
    expect(out).toContain('3 nó(s) animável(is)')
    // Armature girado 90° em X e em 0,01: o Hips fica a 1 m de altura e o Z local dele aponta para baixo
    expect(out).toContain('| Hips | Armature | 0.000, 1.000, 0.000 | 1.00, 0.00, 0.00 | 0.00, 0.00, 1.00 | 0.00, -1.00, 0.00 |')
    expect(out).toContain('| Right_Arm | Spine | -0.200, 1.400, 0.000 |')
    expect(out).not.toContain('| Prop |')
    expect(out).toContain('- nenhum')
  })

  it('all lista também os nós fora do skin', async () => {
    const out = text(await animSkeletonTool.handler({ glb: GLB, all: true }, ctx))
    expect(out).toContain('| Prop | — | 1.000, 0.000, 0.000 |')
    expect(out).toContain('| Armature | — |')
  })

  it('recusa caminho fora do projeto e arquivo que não é .glb', async () => {
    await expect(animSkeletonTool.handler({ glb: '../fora.glb' }, ctx)).rejects.toThrow(/fora do projeto/)
    await expect(animSkeletonTool.handler({ glb: 'cena.json' }, ctx)).rejects.toThrow(/não é um \.glb/)
  })
})

describe('anim_write_clip', () => {
  it('grava o clipe no GLB sem tocar nos nós e sem deixar o temporário', async () => {
    const before = parseGlb(onDisk()).json
    const out = text(await animWriteClipTool.handler(wave(), ctx))
    expect(out).toContain('Clipe "wave" criado em npc.glb: 1 s, 2 canal(is), 11 amostras')
    const after = onDisk()
    expect(parseGlb(after).json.nodes).toEqual(before.nodes)
    expect(parseGlb(after).json.skins).toEqual(before.skins)
    const [clip] = readAnimations(after)
    expect(clip!.name).toBe('wave')
    expect(clip!.channels.map((c) => `${c.node}.${c.path}`).sort()).toEqual(['Hips.translation', 'Right_Arm.rotation'])
    expect(readdirSync(root)).toEqual([GLB])
  })

  it('nome repetido (malha com o nome do osso): o canal vai para a junta', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    const { json } = parseGlb(onDisk())
    const targets = json.animations[0].channels.map((c: { target: { node: number; path: string } }) => `${c.target.node}.${c.target.path}`).sort()
    expect(targets).toEqual([`${HIPS_JOINT}.translation`, `${ARM_JOINT}.rotation`].sort())
  })

  it('o esqueleto passa a listar o clipe com a duração', async () => {
    await animWriteClipTool.handler(wave({ loop: true }), ctx)
    expect(text(await animSkeletonTool.handler({ glb: GLB }, ctx))).toContain('- wave: 1.00 s, 2 canais')
  })

  it('não troca um clipe que já existe sem overwrite; com overwrite troca', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    const first = onDisk()
    await expect(animWriteClipTool.handler(wave({ duration: 2 }), ctx)).rejects.toThrow(/já tem o clipe "wave".*overwrite/)
    expect(onDisk()).toEqual(first)
    const out = text(await animWriteClipTool.handler(wave({ duration: 2, overwrite: true }), ctx))
    expect(out).toContain('trocado')
    expect(animationNames(onDisk())).toEqual(['wave'])
    expect(clipDuration(onDisk(), 'wave')).toBe(2)
  })

  it('clipe novo entra depois dos que já existem', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    await animWriteClipTool.handler(wave({ name: 'nod' }), ctx)
    expect(animationNames(onDisk())).toEqual(['wave', 'nod'])
  })

  it('erro nas poses não grava nada', async () => {
    const before = onDisk()
    const bad = wave({ keys: [{ t: 0, bones: { Tail: { rot: [0, 0, 0] } } }] })
    await expect(animWriteClipTool.handler(bad, ctx)).rejects.toThrow(/nó "Tail" não existe/)
    expect(onDisk()).toEqual(before)
    expect(readdirSync(root)).toEqual([GLB])
  })

  it('recusa caminho fora do projeto', async () => {
    await expect(animWriteClipTool.handler(wave({ glb: '../npc.glb' }), ctx)).rejects.toThrow(/fora do projeto/)
  })
})

describe('anim_preview — a cópia que vai para o Blender', () => {
  it('soloClipGlb deixa só o clipe pedido e o resto do JSON igual', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    await animWriteClipTool.handler(wave({ name: 'nod', duration: 2 }), ctx)
    const solo = soloClipGlb(onDisk(), 'nod')
    expect(animationNames(solo)).toEqual(['nod'])
    expect(parseGlb(solo).json.nodes).toEqual(parseGlb(onDisk()).json.nodes)
    expect(clipDuration(solo, 'nod')).toBe(2)
  })

  it('clipe que não existe: erro com os que existem, antes de chamar o Blender', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    await expect(animPreviewTool.handler({ glb: GLB, clip: 'run' }, ctx)).rejects.toThrow(/clipe "run" não existe/)
    expect(() => soloClipGlb(onDisk(), 'run')).toThrow(/há: wave/)
  })

  it('recusa gravar a folha fora do projeto', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    await expect(animPreviewTool.handler({ glb: GLB, clip: 'wave', file: '../folha.png' }, ctx)).rejects.toThrow(/fora do projeto/)
  })

  it('recusa destino que não é .png: a folha não sobrescreve um arquivo do jogo', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    const before = onDisk()
    await expect(animPreviewTool.handler({ glb: GLB, clip: 'wave', file: GLB }, ctx)).rejects.toThrow(/precisa terminar em \.png/)
    await expect(animPreviewTool.handler({ glb: GLB, clip: 'wave', file: 'level.json' }, ctx)).rejects.toThrow(/precisa terminar em \.png/)
    expect(onDisk()).toEqual(before)
  })

  it('fora de .cortex/ não sobrescreve um .png que já existe (pode ser textura do jogo)', async () => {
    await animWriteClipTool.handler(wave(), ctx)
    const texture = join(root, 'skin.png')
    writeFileSync(texture, 'textura')
    await expect(animPreviewTool.handler({ glb: GLB, clip: 'wave', file: 'skin.png' }, ctx)).rejects.toThrow(/já existe/)
    expect(readFileSync(texture, 'utf-8')).toBe('textura')
    rmSync(texture)
  })
})
