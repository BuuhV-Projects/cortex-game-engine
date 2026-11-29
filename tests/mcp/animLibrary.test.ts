/**
 * Biblioteca de clipes como pacote (ADR-0774, SPEC-0775): o catálogo, os canais parados e a referência
 * `package:<id>` à biblioteca de um pacote de animações instalado no projeto.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { BakedChannel, BakedClip } from '../../electron/renderer/glbAnimations.js'
import { readRig, type RigNode } from '../../mcp/anim/glbSkeleton.js'
import { listAnimLibraries } from '../../mcp/anim/animPackages.js'
import { catalogClip, clipType, slimClip } from '../../mcp/anim/libraryCatalog.js'
import { retargetClip } from '../../mcp/anim/retarget.js'
import { animSkeletonTool, animWriteClipTool, resolveGlb, resolveSourceGlb } from '../../mcp/tools/anim.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

const HIPS = 0
const ARM = 1
/** Nós do rig sintético (o 0 é o armature). */
const HIPS_NODE = HIPS + 1
const ARM_NODE = ARM + 1
/** Quadril a 1 m, dentro de um pai em escala 0,01 (como o armature do Mixamo): a posição local vem em centímetros. */
const full = (): RigNode[] =>
  readRig({
    nodes: [
      { name: 'Armature', scale: [0.01, 0.01, 0.01], children: [HIPS_NODE] },
      { name: 'mixamorig:Hips', translation: [0, 100, 0], children: [ARM_NODE] },
      { name: 'mixamorig:LeftArm', translation: [20, 40, 0], rotation: [0, 0, 0.7071068, 0.7071068] },
    ],
  })
const channel = (index: number, path: BakedChannel['path'], values: number[], times = [0, 0.5, 1]): BakedChannel => ({ node: '', index: index + 1, path, interpolation: 'LINEAR', times: new Float32Array(times), values: new Float32Array(values) })
const clipOf = (...channels: BakedChannel[]): BakedClip => ({ name: 'Walk', channels })

describe('catálogo', () => {
  it('o tipo é a primeira subpasta, sem o prefixo numérico', () => {
    expect(clipType(join('lib', '02_Gestos', 'Waving.fbx'), 'lib')).toBe('Gestos')
    expect(clipType(join('lib', 'Briga', 'socos', 'Jab.fbx'), 'lib')).toBe('Briga')
    expect(clipType(join('lib', 'Idle.fbx'), 'lib')).toBe('')
  })

  it('mede a menor altura do quadril e o deslocamento horizontal, em metros', () => {
    // quadril: 100 cm → 60 cm de altura, andando 150 cm para a frente e 200 cm para o lado
    const walk = clipOf(channel(HIPS, 'translation', [0, 100, 0, 150, 60, 0, 150, 80, 200]))
    expect(catalogClip(walk, 'Locomocao', full())).toEqual({ name: 'Walk', type: 'Locomocao', duration: 1, hipsMin: 0.6, travel: 2.5 })
  })

  it('sem quadril com posição animada, só tipo e duração', () => {
    expect(catalogClip(clipOf(channel(ARM, 'rotation', [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1])), '', full())).toEqual({ name: 'Walk', type: '', duration: 1 })
  })
})

describe('canais parados', () => {
  const restArm = [0, 0, 0.7071068, 0.7071068]
  const moving = channel(HIPS, 'translation', [0, 100, 0, 0, 90, 0, 0, 100, 0])

  it('canal parado no descanso sai; o que se mexe fica como veio', () => {
    const slim = slimClip(clipOf(moving, channel(ARM, 'rotation', [...restArm, ...restArm, ...restArm]), channel(ARM, 'scale', [1, 1, 1, 1, 1, 1, 1, 1, 1])), full())
    expect(slim.channels).toEqual([moving])
  })

  it('giro parado no descanso com o sinal trocado também sai', () => {
    const flipped = restArm.map((v) => -v)
    expect(slimClip(clipOf(moving, channel(ARM, 'rotation', [...flipped, ...flipped, ...flipped])), full()).channels).toHaveLength(1)
  })

  it('canal parado fora do descanso fica com dois quadros', () => {
    const [kept] = slimClip(clipOf(channel(ARM, 'translation', [20, 50, 0, 20, 50, 0, 20, 50, 0])), full()).channels
    expect([...kept!.times]).toEqual([0, 1])
    expect([...kept!.values]).toEqual([20, 50, 0, 20, 50, 0])
  })

  it('o retarget do clipe enxuto é igual ao do clipe inteiro', () => {
    // o que a SPEC-0775 afirma: tirar canal parado no descanso não muda o resultado no personagem
    const turn = [0, 0, 0, 1, 0, 0.3826834, 0, 0.9238795, 0, 0.7071068, 0, 0.7071068]
    const whole = clipOf(moving, channel(HIPS, 'rotation', turn), channel(ARM, 'rotation', [...restArm, ...restArm, ...restArm]), channel(ARM, 'scale', [1, 1, 1, 1, 1, 1, 1, 1, 1]), channel(ARM, 'translation', [20, 40, 0, 20, 40, 0, 20, 40, 0]))
    const slim = slimClip(whole, full())
    expect(slim.channels).toHaveLength(2)
    const target = readRig({ nodes: [{ name: 'Hips', translation: [0, 0.5, 0], children: [1] }, { name: 'LeftArm', translation: [0.1, 0.2, 0], children: [2] }, { name: 'LeftForeArm', translation: [0.1, -0.1, 0] }] })
    const flat = (clip: BakedClip): number[][] => retargetClip(clip, full(), target).clip.channels.map((c) => [...c.values].map((v) => Number(v.toFixed(5)) + 0))
    expect(flat(slim)).toEqual(flat(whole))
  })

  it('clipe todo parado mantém um canal', () => {
    expect(slimClip(clipOf(channel(ARM, 'rotation', [...restArm, ...restArm, ...restArm])), full()).channels).toHaveLength(1)
  })
})

describe('referência package:', () => {
  let root: string
  let ctx: ToolContext
  const ID = 'cortex-mocap-animations'
  const text = (r: { content: Array<{ type: string; text?: string }> }): string => r.content[0]!.text ?? ''
  const manifest = (extra: object = {}): object => ({
    schema: 1, id: ID, kind: 'animations', name: 'Mocap de teste', version: '1.0.0',
    license: { spdx: 'CC0-1.0', redistributable: true },
    animations: [{ id: 'base', name: 'Base', glb: 'base.glb' }, { id: 'luta', name: 'Luta', glb: 'luta/luta.glb' }],
    ...extra,
  })
  /** Instala um pacote na pasta do projeto, como o Studio faz ao abrir o projeto (SPEC-0641 §4). */
  const install = (id: string, body: object, files: Record<string, Uint8Array> = {}): void => {
    const dir = join(root, 'assets', 'packages', id)
    mkdirSync(join(dir, 'luta'), { recursive: true })
    writeFileSync(join(dir, 'cortex-package.json'), JSON.stringify(body))
    for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dir, name), bytes)
  }

  beforeAll(async () => {
    root = mkdtempSync(join(tmpdir(), 'cortex-anim-package-'))
    ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
    writeFileSync(join(root, 'npc.glb'), rigGlb())
    // a biblioteca do pacote: o mesmo esqueleto com um clipe gravado pela própria ferramenta
    writeFileSync(join(root, 'lib.glb'), rigGlb())
    await animWriteClipTool.handler({ glb: 'lib.glb', name: 'Salute', duration: 1, keys: [{ t: 0, bones: { Right_Arm: { rot: [0, 0, 0] } } }, { t: 1, bones: { Right_Arm: { rot: [0, 0, 90] } } }] }, ctx)
    const library = new Uint8Array(readFileSync(join(root, 'lib.glb')))
    install(ID, manifest(), { 'base.glb': library, 'luta/luta.glb': library })
    install('cortex-ground-textures', { schema: 1, id: 'cortex-ground-textures', kind: 'textures', name: 'Chão', version: '1.0.0', license: { spdx: 'CC0-1.0', redistributable: true }, materials: [] })
    install('cortex-sem-arquivo', manifest({ id: 'cortex-sem-arquivo', animations: [{ id: 'base', name: 'Base', glb: 'falta.glb' }] }))
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('package:<id> é a primeira biblioteca do pacote; package:<id>/<biblioteca> escolhe pelo id', async () => {
    const dir = join(root, 'assets', 'packages', ID)
    expect(await resolveSourceGlb(`package:${ID}`, ctx)).toBe(join(dir, 'base.glb'))
    expect(await resolveSourceGlb(`package:${ID}/luta`, ctx)).toBe(join(dir, 'luta', 'luta.glb'))
    expect(await resolveSourceGlb('npc.glb', ctx)).toBe(join(root, 'npc.glb'))
  })

  it('cada falha diz a causa: não instalado, outro tipo, biblioteca que falta, arquivo que falta, referência malformada', async () => {
    await expect(resolveSourceGlb('package:cortex-outro', ctx)).rejects.toThrow(/o pacote "cortex-outro" não está instalado.*"packages" no cortex\.json.*abra o projeto no Studio/)
    await expect(resolveSourceGlb('package:cortex-ground-textures', ctx)).rejects.toThrow(/é de textures, não de animações/)
    await expect(resolveSourceGlb(`package:${ID}/tiro`, ctx)).rejects.toThrow(/não tem a biblioteca "tiro" \(há: base, luta\)/)
    await expect(resolveSourceGlb('package:cortex-sem-arquivo', ctx)).rejects.toThrow(/cita falta\.glb, que não está na pasta/)
    await expect(resolveSourceGlb('package:../npc', ctx)).rejects.toThrow(/use package:<id do pacote>/)
    await expect(resolveSourceGlb(`package:${ID}/a/b`, ctx)).rejects.toThrow(/use package:<id do pacote>/)
  })

  it('lista as bibliotecas dos pacotes de animação instalados, só as que têm o arquivo', async () => {
    expect((await listAnimLibraries(root)).map((l) => l.ref)).toEqual([`package:${ID}/base`, `package:${ID}/luta`])
    expect(await listAnimLibraries(join(root, 'assets'))).toEqual([])
  })

  it('onde o GLB é gravado, package: é recusado', async () => {
    expect(() => resolveGlb(`package:${ID}`, ctx)).toThrow(/só serve de leitura/)
    await expect(animWriteClipTool.handler({ glb: `package:${ID}`, name: 'x', duration: 1, keys: [] }, ctx)).rejects.toThrow(/só serve de leitura/)
  })

  it('anim_skeleton lista os clipes da biblioteca do pacote', async () => {
    const out = text(await animSkeletonTool.handler({ glb: `package:${ID}` }, ctx))
    expect(out).toContain(`em package:${ID}.`)
    expect(out).toContain('- Salute: 1.00 s')
  })

  it('anim_write_clip traz um clipe da biblioteca do pacote para o personagem do projeto', async () => {
    const out = text(await animWriteClipTool.handler({ glb: 'npc.glb', name: 'salute', base: 'Salute', baseGlb: `package:${ID}` }, ctx))
    expect(out).toContain('Clipe "salute" criado em npc.glb')
    expect(out).toContain(`Retarget de "package:${ID}"`)
  })
})
