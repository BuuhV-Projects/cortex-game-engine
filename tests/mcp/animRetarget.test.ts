/**
 * Retarget de clipe entre dois esqueletos (SPEC-0772 §3): origem em pose T com os nomes do Mixamo, destino em pose A,
 * com metade da altura, um osso auxiliar de cotovelo e um osso de dedo sem par.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildGlb, readAnimations, type BakedChannel, type BakedClip } from '../../electron/renderer/glbAnimations.js'
import { readRig, type RigNode } from '../../mcp/anim/glbSkeleton.js'
import { quatFromEulerDeg, quatMul, rotateVec, type Quat, type Vec3 } from '../../mcp/anim/quat.js'
import { boneKey, quatBetween, retargetClip } from '../../mcp/anim/retarget.js'
import { animWriteClipTool } from '../../mcp/tools/anim.js'
import type { ToolContext } from '../../mcp/toolDef.js'

const PRECISION = 4
const SRC = { hips: 0, arm: 3, forearm: 5 }
const DST = { hips: 1, spine: 2, arm: 4, forearm: 6, helper: 7 }
const HEIGHT_RATIO = 0.5

const sourceJson = {
  asset: { version: '2.0' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [
    { name: 'mixamorig:Hips', translation: [0, 1, 0], children: [1, 2] },
    { name: 'mixamorig:Spine', translation: [0, 0.2, 0], children: [3] },
    { name: 'mixamorig:LeftUpLeg', translation: [0.1, 0, 0], children: [4] },
    { name: 'mixamorig:LeftArm', translation: [0.2, 0.3, 0], children: [5] },
    { name: 'mixamorig:LeftLeg', translation: [0, -0.5, 0] },
    { name: 'mixamorig:LeftForeArm', translation: [0.3, 0, 0] },
  ],
}
const targetJson = {
  asset: { version: '2.0' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [
    { name: 'Root', children: [1] },
    { name: 'Hips', translation: [0, 0.5, 0], children: [2, 3] },
    { name: 'Spine', translation: [0, 0.1, 0.05], children: [4] },
    { name: 'LeftUpLeg', translation: [0.05, 0, 0], children: [5] },
    { name: 'LeftArm', translation: [0.1, 0.15, 0], children: [6, 7] },
    { name: 'LeftLeg', translation: [0, -0.25, 0] },
    { name: 'LeftForeArm', translation: [0.1, -0.1, 0], children: [8] },
    { name: 'LeftElbowHelper', translation: [0.1, -0.1, 0] },
    { name: 'LeftHandThumb', translation: [0.05, -0.05, 0] },
  ],
  skins: [{ joints: [1, 2, 3, 4, 5, 6, 7, 8] }],
}
const source = (): RigNode[] => readRig(sourceJson)
const target = (): RigNode[] => readRig(targetJson)
const TIMES = new Float32Array([0, 1])
const still = (q: Quat, index: number): BakedChannel => ({ node: '', index, path: 'rotation', interpolation: 'LINEAR', times: TIMES, values: new Float32Array([...q, ...q]) })
const clipOf = (...channels: BakedChannel[]): BakedClip => ({ name: 'mocap', channels })
const REST = clipOf(still([0, 0, 0, 1], SRC.arm))

const quatOf = (clip: BakedClip, index: number, sample = 0): Quat => {
  const ch = clip.channels.find((c) => c.index === index && c.path === 'rotation')!
  return [ch.values[sample * 4]!, ch.values[sample * 4 + 1]!, ch.values[sample * 4 + 2]!, ch.values[sample * 4 + 3]!]
}
/** Giro de mundo de um nó do destino (os descansos do rig sintético são identidade: basta multiplicar os locais). */
const worldOf = (clip: BakedClip, ...chain: number[]): Quat => chain.map((i) => quatOf(clip, i)).reduce((acc, q) => quatMul(acc, q))
const unit = (v: Vec3): number[] => v.map((x) => Number((x / Math.hypot(...v)).toFixed(PRECISION)) + 0)
const angleDeg = (q: Quat): number => (2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180) / Math.PI

describe('retarget: pares e alinhamento', () => {
  it('casa os ossos pelo nome sem prefixo, caixa ou pontuação', () => {
    expect(boneKey('mixamorig:LeftArm')).toBe('leftarm')
    expect(boneKey('mixamorigLeftArm')).toBe('leftarm')
    expect(boneKey('Left_Arm')).toBe('leftarm')
  })

  it('quatBetween leva uma direção à outra, inclusive a oposta', () => {
    expect(unit(rotateVec(quatBetween([1, -1, 0], [2, 0, 0]), [1, -1, 0]))).toEqual([1, 0, 0])
    expect(unit(rotateVec(quatBetween([0, 1, 0], [0, -1, 0]), [0, 1, 0]))).toEqual([0, -1, 0])
  })

  it('no descanso da origem (pose T) o braço do destino (pose A) fica na horizontal', () => {
    const { clip, paired, unpaired } = retargetClip(REST, source(), target())
    const arm = worldOf(clip, DST.hips, DST.spine, DST.arm)
    expect(unit(rotateVec(arm, [0.1, -0.1, 0]))).toEqual([1, 0, 0])
    expect(paired).toBe(6)
    expect(unpaired).toEqual(['LeftHandThumb'])
  })

  it('a coluna não é alinhada: junta posta em outro lugar não inclina o corpo', () => {
    const { clip } = retargetClip(REST, source(), target())
    expect(angleDeg(quatOf(clip, DST.spine))).toBeCloseTo(0, PRECISION)
  })

  it('o braço do destino acompanha o giro de mundo do braço da origem', () => {
    const up = quatFromEulerDeg([0, 0, 90])
    const { clip } = retargetClip(clipOf(still(up, SRC.arm)), source(), target())
    expect(unit(rotateVec(worldOf(clip, DST.hips, DST.spine, DST.arm), [0.1, -0.1, 0]))).toEqual([0, 1, 0])
  })

  it('o osso auxiliar recebe metade do giro local do irmão no mesmo ponto', () => {
    const bend = quatFromEulerDeg([0, 0, 60])
    const { clip } = retargetClip(clipOf(still(bend, SRC.forearm)), source(), target())
    expect(angleDeg(quatOf(clip, DST.forearm))).toBeCloseTo(60, 2)
    expect(angleDeg(quatOf(clip, DST.helper))).toBeCloseTo(30, 2)
  })

  it('só nome que termina em arm ou leg é alinhado: um nó "Armature" com par não é', () => {
    const rename = (json: typeof sourceJson, to: string): typeof sourceJson => ({ ...json, nodes: json.nodes.map((n) => (n.name.endsWith('LeftArm') ? { ...n, name: to } : n)) })
    const src = readRig(rename(sourceJson, 'Armature'))
    const dst = readRig({ ...targetJson, nodes: targetJson.nodes.map((n) => (n.name === 'LeftArm' ? { ...n, name: 'Armature' } : n)) })
    const { clip } = retargetClip(clipOf(still([0, 0, 0, 1], SRC.arm)), src, dst)
    expect(angleDeg(quatOf(clip, DST.arm))).toBeCloseTo(0, PRECISION)
  })

  it('as falanges são alinhadas: o polegar com outro descanso aponta como o da origem (SPEC-0800)', () => {
    const hand = (thumb: number[]): Parameters<typeof readRig>[0] => ({
      asset: { version: '2.0' },
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [
        { name: 'Hips', children: [1] },
        { name: 'RightHand', translation: [0, 1, 0], children: [2] },
        { name: 'RightHandThumb1', translation: [0.02, 0, 0.02], children: [3] },
        { name: 'RightHandThumb2', translation: thumb },
      ],
      skins: [{ joints: [0, 1, 2, 3] }],
    })
    const THUMB1 = 2
    const { clip } = retargetClip(clipOf(still([0, 0, 0, 1], 1)), readRig(hand([0.03, 0, 0])), readRig(hand([0, 0, 0.03])))
    expect(unit(rotateVec(worldOf(clip, 0, 1, THUMB1), [0, 0, 0.03]))).toEqual([1, 0, 0])
  })

  it('recusa quando nenhum osso casa', () => {
    const other = readRig({ nodes: [{ name: 'Tail' }] })
    expect(() => retargetClip(REST, source(), other)).toThrow(/nenhum osso do destino/)
  })
})

describe('retarget: quadril', () => {
  const walk = (): BakedClip => clipOf({ node: '', index: SRC.hips, path: 'translation', interpolation: 'LINEAR', times: TIMES, values: new Float32Array([0, 1, 0, 0.4, 1.2, 0.2]) })
  const last = (clip: BakedClip): number[] => {
    const ch = clip.channels.find((c) => c.path === 'translation')!
    expect(ch.index).toBe(DST.hips)
    return [...ch.values].slice(-3).map((v) => Number(v.toFixed(PRECISION)))
  }

  it('o deslocamento vai na proporção das alturas dos quadris', () => {
    expect(last(retargetClip(walk(), source(), target()).clip)).toEqual([0.4 * HEIGHT_RATIO, 0.5 + 0.2 * HEIGHT_RATIO, 0.2 * HEIGHT_RATIO])
  })

  it('inPlace tira o deslocamento horizontal e mantém o sobe e desce', () => {
    expect(last(retargetClip(walk(), source(), target(), { inPlace: true }).clip)).toEqual([0, 0.5 + 0.2 * HEIGHT_RATIO, 0])
  })

  it('só o quadril recebe posição', () => {
    const { clip } = retargetClip(walk(), source(), target())
    expect(clip.channels.filter((c) => c.path === 'translation')).toHaveLength(1)
  })
})

describe('anim_write_clip com baseGlb', () => {
  let root: string
  let ctx: ToolContext
  const text = (r: { content: Array<{ type: string; text?: string }> }): string => r.content[0]!.text ?? ''
  type Args = Parameters<typeof animWriteClipTool.handler>[0]
  const moved: Args = { glb: 'npc.glb', name: 'salute', base: 'mocap', baseGlb: 'lib.glb' }

  beforeAll(async () => {
    root = mkdtempSync(join(tmpdir(), 'cortex-anim-retarget-'))
    ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
    writeFileSync(join(root, 'lib.glb'), buildGlb(sourceJson, new Uint8Array(0)))
    writeFileSync(join(root, 'npc.glb'), buildGlb(targetJson, new Uint8Array(0)))
    await animWriteClipTool.handler({ glb: 'lib.glb', name: 'mocap', duration: 1, keys: [{ t: 0, bones: { mixamorigLeftArm: { rot: [0, 0, 0] } } }, { t: 1, bones: { mixamorigLeftArm: { rot: [0, 0, 90] } } }] }, ctx)
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))

  it('grava no personagem o clipe da biblioteca, sem poses, e diz o que casou', async () => {
    const out = text(await animWriteClipTool.handler(moved, ctx))
    expect(out).toContain('Clipe "salute" criado em npc.glb: 1 s')
    expect(out).toContain('Retarget de "lib.glb": 6 osso(s) casados; sem par: LeftHandThumb.')
    const clip = readAnimations(new Uint8Array(readFileSync(join(root, 'npc.glb')))).find((c) => c.name === 'salute')!
    expect(clip.channels.map((c) => c.node)).toContain('LeftElbowHelper')
  })

  it('as poses continuam valendo por cima do clipe levado', async () => {
    const out = text(await animWriteClipTool.handler({ ...moved, name: 'saluteNod', blend: 'add', keys: [{ t: 0, bones: { Spine: { rot: [10, 0, 0] } } }] }, ctx))
    expect(out).toContain('Base "mocap" (add)')
  })

  it('recusa clipe que a biblioteca não tem, baseGlb sem base e baseInPlace sem baseGlb', async () => {
    await expect(animWriteClipTool.handler({ ...moved, name: 'x', base: 'run' }, ctx)).rejects.toThrow(/"lib.glb" não tem o clipe base "run" \(há: mocap\)/)
    await expect(animWriteClipTool.handler({ ...moved, name: 'x', base: undefined, duration: 1 }, ctx)).rejects.toThrow(/só valem com base/)
    await expect(animWriteClipTool.handler({ glb: 'npc.glb', name: 'x', duration: 1, baseInPlace: true, keys: [] }, ctx)).rejects.toThrow(/baseInPlace só vale com baseGlb/)
  })
})
