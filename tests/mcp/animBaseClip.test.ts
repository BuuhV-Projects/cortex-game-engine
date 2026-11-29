/**
 * Clipe base do `anim_write_clip` (SPEC-0770): leitura de um clipe que o GLB já tem nos instantes do clipe novo, e as
 * poses-chave no lugar dele (`replace`) ou somadas a ele (`add`).
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { parseGlb, readAnimations, type BakedChannel, type BakedClip } from '../../electron/renderer/glbAnimations.js'
import { baseTimes, loopsCleanly, sampleChannel } from '../../mcp/anim/baseClip.js'
import { readRig, type RigNode } from '../../mcp/anim/glbSkeleton.js'
import { bakeClip } from '../../mcp/anim/keyposes.js'
import { quatDot, quatFromEulerDeg, quatMul, type Quat } from '../../mcp/anim/quat.js'
import { animWriteClipTool } from '../../mcp/tools/anim.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

const PRECISION = 4
const FPS = 10
const GLB = 'npc.glb'
const SPINE = 2
const ARM = 3
const rig = (): RigNode[] => readRig(parseGlb(rigGlb()).json)
const node = (index: number): RigNode => rig().find((n) => n.index === index)!
const quatAt = (values: Float32Array, i: number): Quat => [values[i * 4]!, values[i * 4 + 1]!, values[i * 4 + 2]!, values[i * 4 + 3]!]
const sameRotation = (a: Quat, b: Quat): void => expect(Math.abs(quatDot(a, b))).toBeCloseTo(1, PRECISION)
const channel = (c: Partial<BakedChannel> & Pick<BakedChannel, 'path' | 'times' | 'values'>): BakedChannel => ({ node: '', interpolation: 'LINEAR', ...c })
const of = (clip: BakedClip, index: number, path: BakedChannel['path']): BakedChannel => clip.channels.find((c) => c.index === index && c.path === path)!

/** Base de 1 s: a coluna gira 0 → 40° em Z (local) e o braço anda 0 → 10 unidades em X (local). */
const SPINE_END = quatFromEulerDeg([0, 0, 40])
const baseClip = (): BakedClip => ({
  name: 'idle',
  channels: [
    channel({ node: 'Spine', index: SPINE, path: 'rotation', times: new Float32Array([0, 1]), values: new Float32Array([0, 0, 0, 1, ...SPINE_END]) }),
    channel({ node: 'Right_Arm', index: ARM, path: 'translation', times: new Float32Array([0, 1]), values: new Float32Array([-20, 0, -20, -10, 0, -20]) }),
  ],
})
const spec = (bones: Record<string, object>, extra: object = {}) => ({ name: 'novo', duration: 1, fps: FPS, keys: [{ t: 0, bones }], ...extra })

describe('leitura do clipe base', () => {
  it('lê o base em t · speed; com loop dá a volta, sem loop para no fim', () => {
    expect(baseTimes([0, 0.5, 1], 1, 0.8, true).map((t) => Number(t.toFixed(PRECISION)))).toEqual([0, 0.5, 0.2])
    expect(baseTimes([0, 0.5, 1], 1, 0.8, false)).toEqual([0, 0.5, 0.8])
    expect(baseTimes([0, 0.25], 2, 1, false)).toEqual([0, 0.5])
  })

  it('o ciclo só fecha com um número inteiro de voltas do base', () => {
    expect(loopsCleanly(2, 1, 1)).toBe(true)
    expect(loopsCleanly(1, 2, 1)).toBe(true)
    expect(loopsCleanly(1.5, 1, 1)).toBe(false)
    expect(loopsCleanly(0.5, 1, 1)).toBe(false)
  })

  it('posição: interpola entre os quadros e segura as pontas', () => {
    const ch = channel({ path: 'translation', times: new Float32Array([1, 2]), values: new Float32Array([0, 0, 0, 10, 4, -2]) })
    expect([...sampleChannel(ch, [0, 1.5, 3])]).toEqual([0, 0, 0, 5, 2, -1, 10, 4, -2])
  })

  it('STEP segura o quadro anterior', () => {
    const ch = channel({ path: 'scale', interpolation: 'STEP', times: new Float32Array([0, 1]), values: new Float32Array([1, 1, 1, 2, 2, 2]) })
    expect([...sampleChannel(ch, [0.9, 1])]).toEqual([1, 1, 1, 2, 2, 2])
  })

  it('CUBICSPLINE: lê só o valor de cada quadro (ignora as tangentes) e recusa canal com valores de menos', () => {
    const tangent = [99, 99, 99]
    const values = new Float32Array([...tangent, 0, 0, 0, ...tangent, ...tangent, 10, 4, -2, ...tangent])
    const ch = channel({ path: 'translation', interpolation: 'CUBICSPLINE' as BakedChannel['interpolation'], times: new Float32Array([0, 1]), values })
    expect([...sampleChannel(ch, [0, 0.5, 1])]).toEqual([0, 0, 0, 5, 2, -1, 10, 4, -2])
    expect(() => sampleChannel({ ...ch, values: values.subarray(0, 9) }, [0])).toThrow(/menos valores que quadros/)
  })

  it('giro: meio do caminho pelo lado curto, mesmo com o sinal do quaternion trocado', () => {
    const end = SPINE_END.map((v) => -v)
    const ch = channel({ path: 'rotation', times: new Float32Array([0, 1]), values: new Float32Array([0, 0, 0, 1, ...end]) })
    sameRotation(quatAt(sampleChannel(ch, [0.5]), 0), quatFromEulerDeg([0, 0, 20]))
  })
})

describe('bakeClip com base', () => {
  it('sem pose nenhuma, o clipe novo é o base reamostrado', () => {
    const clip = bakeClip({ name: 'copia', duration: 1, fps: FPS, keys: [] }, rig(), { clip: baseClip() })
    expect(clip.channels).toHaveLength(2)
    expect(of(clip, SPINE, 'rotation').times).toHaveLength(FPS + 1)
    sameRotation(quatAt(of(clip, SPINE, 'rotation').values, FPS), SPINE_END)
    expect(of(clip, ARM, 'translation').values[(FPS / 2) * 3]).toBeCloseTo(-15, PRECISION)
  })

  it('baseSpeed 2: o base inteiro cabe em metade do tempo', () => {
    const clip = bakeClip({ name: 'rapido', duration: 0.5, fps: FPS, keys: [] }, rig(), { clip: baseClip(), speed: 2 })
    sameRotation(quatAt(of(clip, SPINE, 'rotation').values, FPS / 2), SPINE_END)
  })

  it('replace: o canal citado é o das poses (relativo ao descanso) e o resto segue o base', () => {
    const bones = { Spine: { rot: [0, 30, 0] } }
    const alone = bakeClip(spec(bones), rig())
    const clip = bakeClip(spec(bones), rig(), { clip: baseClip() })
    expect([...of(clip, SPINE, 'rotation').values]).toEqual([...alone.channels[0]!.values])
    expect(of(clip, ARM, 'translation').values[FPS * 3]).toBeCloseTo(-10, PRECISION)
  })

  it('add com giro zero devolve o base', () => {
    const clip = bakeClip(spec({ Spine: { rot: [0, 0, 0] } }), rig(), { clip: baseClip(), blend: 'add' })
    sameRotation(quatAt(of(clip, SPINE, 'rotation').values, FPS), SPINE_END)
  })

  it('add: o giro pedido entra nos eixos do modelo, por cima do movimento do base', () => {
    const asked = quatFromEulerDeg([0, 30, 0])
    const clip = bakeClip(spec({ Spine: { rot: [0, 30, 0] } }), rig(), { clip: baseClip(), blend: 'add' })
    const parent = node(SPINE).parentWorldRotation
    // no mundo: novo = pedido · (mundo do pai · base)
    sameRotation(quatMul(parent, quatAt(of(clip, SPINE, 'rotation').values, FPS)), quatMul(asked, quatMul(parent, SPINE_END)))
  })

  it('add na posição: o deslocamento soma ao valor do base', () => {
    const bones = { Right_Arm: { pos: [0, 0.05, 0] } }
    const rest = node(ARM).rest.translation
    const offset = [...bakeClip(spec(bones), rig()).channels[0]!.values].slice(0, 3).map((v, axis) => v - rest[axis]!)
    const clip = bakeClip(spec(bones), rig(), { clip: baseClip(), blend: 'add' })
    const last = [...of(clip, ARM, 'translation').values].slice(FPS * 3)
    ;[-10, 0, -20].forEach((base, axis) => expect(last[axis]).toBeCloseTo(base + offset[axis]!, PRECISION))
  })

  it('add em nó que o base não anima cai na conta do replace', () => {
    const bones = { Hips: { rot: [10, 0, 0] } }
    const clip = bakeClip(spec(bones), rig(), { clip: baseClip(), blend: 'add' })
    expect(clip.channels).toHaveLength(3)
    expect([...clip.channels.at(-1)!.values]).toEqual([...bakeClip(spec(bones), rig()).channels[0]!.values])
  })
})

describe('anim_write_clip com base', () => {
  let root: string
  let ctx: ToolContext
  const text = (r: { content: Array<{ type: string; text?: string }> }): string => r.content[0]!.text ?? ''
  const onDisk = (): Uint8Array => new Uint8Array(readFileSync(join(root, GLB)))
  type Args = Parameters<typeof animWriteClipTool.handler>[0]
  const idle: Args = { glb: GLB, name: 'idle', duration: 2, fps: FPS, keys: [{ t: 0, bones: { Spine: { rot: [0, 0, 0] } } }, { t: 2, bones: { Spine: { rot: [0, 0, 40] } } }] }
  const wave = (extra: Partial<Args> = {}): Args => ({ glb: GLB, name: 'wave', base: 'idle', fps: FPS, keys: [{ t: 0, bones: { Right_Arm: { rot: [0, 0, -70] } } }], ...extra })

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'cortex-anim-base-'))
    ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
  })
  beforeEach(async () => {
    writeFileSync(join(root, GLB), rigGlb())
    await animWriteClipTool.handler(idle, ctx)
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('copia os canais do base, soma os citados e herda a duração', async () => {
    const out = text(await animWriteClipTool.handler(wave(), ctx))
    expect(out).toContain('Clipe "wave" criado em npc.glb: 2 s, 2 canal(is), 21 amostras. Base "idle" (replace): 1 canal(is) copiados.')
    const clip = readAnimations(onDisk()).find((c) => c.name === 'wave')!
    expect(clip.channels.map((c) => `${c.node}.${c.path}`).sort()).toEqual(['Right_Arm.rotation', 'Spine.rotation'])
  })

  it('baseSpeed encurta a duração herdada', async () => {
    expect(text(await animWriteClipTool.handler(wave({ baseSpeed: 2 }), ctx))).toContain(': 1 s,')
  })

  it('avisa quando o ciclo não fecha com o base', async () => {
    expect(text(await animWriteClipTool.handler(wave({ loop: true, duration: 3 }), ctx))).toContain('ATENÇÃO: o ciclo não fecha')
    expect(text(await animWriteClipTool.handler(wave({ loop: true, duration: 4, overwrite: true }), ctx))).not.toContain('ATENÇÃO')
  })

  it('o base pode ser o próprio clipe trocado', async () => {
    const out = text(await animWriteClipTool.handler(wave({ name: 'idle', blend: 'add', overwrite: true }), ctx))
    expect(out).toContain('Clipe "idle" trocado')
    expect(readAnimations(onDisk())[0]!.channels).toHaveLength(2)
  })

  it('recusa base que não existe, blend sem base e falta de duração sem base', async () => {
    const before = onDisk()
    await expect(animWriteClipTool.handler(wave({ base: 'run' }), ctx)).rejects.toThrow(/não tem o clipe base "run" \(há: idle\)/)
    await expect(animWriteClipTool.handler(wave({ base: undefined, duration: 1, blend: 'add' }), ctx)).rejects.toThrow(/só valem com base/)
    await expect(animWriteClipTool.handler(wave({ base: undefined }), ctx)).rejects.toThrow(/duration: obrigatória sem base/)
    expect(onDisk()).toEqual(before)
  })
})
