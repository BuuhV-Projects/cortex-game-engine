/**
 * Biblioteca de clipes da engine (ADR-0774, SPEC-0775): a referência `engine:<nome>`, o catálogo, os canais parados
 * e a biblioteca que está em `kits/anim-library/`.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { animationNames, parseGlb, type BakedChannel, type BakedClip } from '../../electron/renderer/glbAnimations.js'
import { readRig, type RigNode } from '../../mcp/anim/glbSkeleton.js'
import { catalogClip, clipType, slimClip, type LibraryCatalog } from '../../mcp/anim/libraryCatalog.js'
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

describe('referência engine:', () => {
  let root: string
  let ctx: ToolContext
  const text = (r: { content: Array<{ type: string; text?: string }> }): string => r.content[0]!.text ?? ''

  beforeAll(async () => {
    root = mkdtempSync(join(tmpdir(), 'cortex-anim-engine-'))
    mkdirSync(join(root, 'kits', 'anim-library'), { recursive: true })
    mkdirSync(join(root, 'game'))
    ctx = { projectRoot: join(root, 'game'), kitsDir: join(root, 'kits'), docsDir: undefined, blenderBin: 'blender' }
    writeFileSync(join(root, 'game', 'npc.glb'), rigGlb())
    // a "biblioteca da engine" do teste: o mesmo esqueleto com um clipe gravado pela própria ferramenta
    writeFileSync(join(root, 'game', 'lib.glb'), rigGlb())
    await animWriteClipTool.handler({ glb: 'lib.glb', name: 'Salute', duration: 1, keys: [{ t: 0, bones: { Right_Arm: { rot: [0, 0, 0] } } }, { t: 1, bones: { Right_Arm: { rot: [0, 0, 90] } } }] }, ctx)
    writeFileSync(join(root, 'kits', 'anim-library', 'mocap.glb'), readFileSync(join(root, 'game', 'lib.glb')))
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('resolve para a pasta de kits e recusa nome com caminho, biblioteca que falta e servidor sem kits', () => {
    expect(resolveSourceGlb('engine:mocap', ctx)).toBe(join(root, 'kits', 'anim-library', 'mocap.glb'))
    expect(resolveSourceGlb('npc.glb', ctx)).toBe(join(root, 'game', 'npc.glb'))
    expect(() => resolveSourceGlb('engine:../npc', ctx)).toThrow(/só o nome da biblioteca/)
    expect(() => resolveSourceGlb('engine:outra', ctx)).toThrow(/a engine não tem a biblioteca/)
    expect(() => resolveSourceGlb('engine:mocap', { ...ctx, kitsDir: undefined })).toThrow(/não achou a pasta de kits/)
  })

  it('onde o GLB é gravado, engine: é recusado', async () => {
    expect(() => resolveGlb('engine:mocap', ctx)).toThrow(/só serve para ler/)
    await expect(animWriteClipTool.handler({ glb: 'engine:mocap', name: 'x', duration: 1, keys: [] }, ctx)).rejects.toThrow(/só serve para ler/)
  })

  it('anim_skeleton lista os clipes da biblioteca da engine', async () => {
    const out = text(await animSkeletonTool.handler({ glb: 'engine:mocap' }, ctx))
    expect(out).toContain('em engine:mocap.')
    expect(out).toContain('- Salute: 1.00 s')
  })

  it('anim_write_clip traz um clipe da biblioteca da engine para o personagem do projeto', async () => {
    const out = text(await animWriteClipTool.handler({ glb: 'npc.glb', name: 'salute', base: 'Salute', baseGlb: 'engine:mocap' }, ctx))
    expect(out).toContain('Clipe "salute" criado em npc.glb')
    expect(out).toContain('Retarget de "engine:mocap"')
  })
})

describe('kits/anim-library', () => {
  const dir = resolve(__dirname, '..', '..', 'kits', 'anim-library')

  it('o catálogo publicado lista exatamente os clipes do GLB publicado, todos com tipo e medidas', () => {
    const catalog = JSON.parse(readFileSync(join(dir, 'mixamo.json'), 'utf8')) as LibraryCatalog
    const glb = new Uint8Array(readFileSync(join(dir, 'mixamo.glb')))
    expect(catalog.clips.map((c) => c.name)).toEqual(animationNames(glb))
    expect(catalog.clips.every((c) => c.type !== '' && c.duration > 0 && c.hipsMin !== undefined && c.travel !== undefined)).toBe(true)
    expect(parseGlb(glb).json.meshes).toBeUndefined()
  })

  it('a pasta traz o aviso de origem e licença', () => {
    expect(readFileSync(join(dir, 'NOTICE.md'), 'utf8')).toMatch(/Mixamo[\s\S]*Adobe[\s\S]*ADR-0774/)
  })
})
