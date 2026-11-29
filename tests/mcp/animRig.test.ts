/**
 * Auto-rig pelo MCP (SPEC-0768): os padrões da cauda e as recusas dos ossos, a medida de cada vista da prévia, a
 * cópia sem animação e as recusas do `anim_rig` antes de chamar o Blender. O rig em si (Blender) fica fora do teste.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { animationNames, buildGlb, parseGlb } from '../../electron/renderer/glbAnimations.js'
import { resolveBones, MAX_BONES, type RigBoneInput } from '../../mcp/anim/rigBones.js'
import { buildPreviewScript } from '../../mcp/anim/previewScript.js'
import { absoluteImages, columnTravel, restGlb, travelText, viewExtent } from '../../mcp/anim/renderClip.js'
import { buildRigScript } from '../../mcp/anim/rigScript.js'
import { animRigTool } from '../../mcp/tools/animRig.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

const STATIC = 'fish.glb'
const SPINE: RigBoneInput[] = [
  { name: 'Root', head: [0, 0, 0] },
  { name: 'Mid', parent: 'Root', head: [0, 0, -1] },
  { name: 'Tip', parent: 'Mid', head: [0, 0, -2] },
]
const tailOf = (bones: RigBoneInput[], name: string): number[] => resolveBones(bones).find((b) => b.name === name)!.tail

/** GLB com malha e sem skin: o bastante para as recusas, que vêm antes do Blender. */
const staticGlb = (): Uint8Array => buildGlb({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'Fish', mesh: 0 }], meshes: [{ primitives: [] }] }, new Uint8Array(0))

describe('resolveBones', () => {
  it('sem tail, o osso vai até a cabeça do filho', () => {
    expect(tailOf(SPINE, 'Root')).toEqual([0, 0, -1])
    expect(tailOf(SPINE, 'Mid')).toEqual([0, 0, -2])
  })

  it('com mais de um filho, vai até a média das cabeças', () => {
    const fork: RigBoneInput[] = [{ name: 'Hips', head: [0, 1, 0] }, { name: 'L', parent: 'Hips', head: [1, 2, 0] }, { name: 'R', parent: 'Hips', head: [-1, 2, 0] }]
    expect(tailOf(fork, 'Hips')).toEqual([0, 2, 0])
  })

  it('osso sem filho continua a direção do pai com metade do comprimento', () => {
    expect(tailOf(SPINE, 'Tip')).toEqual([0, 0, -2.5])
  })

  it('raiz sozinha sobe 10 cm; tail declarado vale como veio', () => {
    expect(tailOf([{ name: 'Only', head: [1, 1, 1] }], 'Only')).toEqual([1, 1.1, 1])
    expect(tailOf([{ name: 'Only', head: [0, 0, 0], tail: [0, 0, 3] }], 'Only')).toEqual([0, 0, 3])
  })

  it('devolve o pai antes do filho, na ordem que vier', () => {
    const reversed = [...SPINE].reverse()
    expect(resolveBones(reversed).map((b) => `${b.name}<${b.parent}`)).toEqual(['Root<null', 'Mid<Root', 'Tip<Mid'])
  })

  it('recusa lista vazia, grande demais, nome repetido e pai que não existe', () => {
    expect(() => resolveBones([])).toThrow(/vazia/)
    const many = Array.from({ length: MAX_BONES + 1 }, (_, i) => ({ name: `b${i}`, head: [0, i, 0] as [number, number, number] }))
    expect(() => resolveBones(many)).toThrow(/limite é 128/)
    expect(() => resolveBones([SPINE[0]!, SPINE[0]!])).toThrow(/"Root" repetido/)
    expect(() => resolveBones([{ name: 'A', parent: 'Ghost', head: [0, 0, 0] }])).toThrow(/pai "Ghost" não existe/)
  })

  it('recusa ciclo e osso sem comprimento', () => {
    const loop: RigBoneInput[] = [{ name: 'A', parent: 'B', head: [0, 0, 0] }, { name: 'B', parent: 'A', head: [0, 1, 0] }]
    expect(() => resolveBones(loop)).toThrow(/ciclo.*A, B/)
    const flat: RigBoneInput[] = [{ name: 'A', head: [0, 0, 0] }, { name: 'B', parent: 'A', head: [0, 0, 0] }]
    expect(() => resolveBones(flat)).toThrow(/"A" sem comprimento/)
  })
})

describe('prévia: medida das vistas e pose de descanso', () => {
  it('cada vista enquadra o centro ± metade do lado, nos eixos do modelo', () => {
    // centro no Blender (x, y, z) = (1, 2, 3) → modelo (1, 3, −2); lado 2 m
    const framing = { center: [1, 2, 3] as [number, number, number], scale: 2 }
    expect(viewExtent('front', framing)).toEqual({ horizontal: { axis: 'X', from: 0, to: 2 }, vertical: { axis: 'Y', from: 2, to: 4 } })
    expect(viewExtent('back', framing).horizontal).toEqual({ axis: 'X', from: 2, to: 0 })
    expect(viewExtent('side', framing)).toEqual({ horizontal: { axis: 'Z', from: -1, to: -3 }, vertical: { axis: 'Y', from: 2, to: 4 } })
    expect(viewExtent('top', framing)).toEqual({ horizontal: { axis: 'X', from: 0, to: 2 }, vertical: { axis: 'Z', from: -1, to: -3 } })
  })

  it('clipe que anda: o deslocamento da câmera por coluna vem nos eixos do modelo; câmera parada não lista nada', () => {
    const framing = { center: [0, 0, 1] as [number, number, number], scale: 2 }
    expect(columnTravel(framing)).toEqual([])
    expect(columnTravel({ ...framing, travel: [[0, 0, 0], [0, 0, 0]] })).toEqual([])
    // Blender (x, y) → modelo (x, −y): andar para −Y no Blender é andar para a frente (+Z)
    expect(columnTravel({ ...framing, travel: [[0, 0, 0], [0.5, -2, 0]] })).toEqual([{ x: 0, z: 0 }, { x: 0.5, z: 2 }])
  })

  it('o deslocamento vai por extenso, um quadro numerado de cada vez', () => {
    expect(travelText([{ x: 0, z: 0 }, { x: -0.234, z: 1.2 }])).toBe('quadro 1: x=0.00, z=0.00; quadro 2: x=-0.23, z=1.20')
  })

  it('o script acompanha pela média das juntas, só acima do limiar, e soma o pulo ao quadro', () => {
    const script = buildPreviewScript({ glbPath: 'a.glb', outPng: 'a.png', framingPath: 'f.json', workDir: 'w', frames: 6, views: ['front'], size: 256, animated: true, skeleton: false })
    expect(script).toContain('FOLLOW_MIN = 0.15')
    expect(script).toContain('extent += rise')
    expect(script).toContain("'travel': [[t.x, t.y, t.z] for t in travel]")
    expect(script).toContain('cam.location = center + travel[i]')
  })

  it('restGlb tira as animações e deixa os nós', () => {
    const animated = rigGlb([{ name: 'idle', channels: [], samplers: [] }])
    expect(animationNames(animated)).toEqual(['idle'])
    const rest = restGlb(animated)
    expect(animationNames(rest)).toEqual([])
    expect(parseGlb(rest).json.nodes).toEqual(parseGlb(animated).json.nodes)
  })

  it('imagem externa da cópia aponta para o arquivo de verdade; embutida e com esquema ficam como estão', () => {
    const images = [{ uri: 'Textures/color%20map.png' }, { uri: 'data:image/png;base64,AAAA' }, { bufferView: 0 }, { uri: 'https://exemplo.test/a.png' }]
    const glb = buildGlb({ asset: { version: '2.0' }, images }, new Uint8Array(0))
    const fixed = parseGlb(absoluteImages(glb, join(tmpdir(), 'kit'))).json.images
    expect(fixed[0].uri).toBe(join(tmpdir(), 'kit', 'Textures', 'color map.png').replace(/\\/g, '/'))
    expect(fixed.slice(1)).toEqual(images.slice(1))
    const embedded = buildGlb({ asset: { version: '2.0' }, images: [{ bufferView: 0 }] }, new Uint8Array(0))
    expect(absoluteImages(embedded, tmpdir())).toBe(embedded)
  })

  it('o script do rig leva os ossos resolvidos e os limites dos pesos', () => {
    const script = buildRigScript('in.glb', 'out.glb', 'report.json', resolveBones(SPINE))
    expect(script).toContain('MAX_INFLUENCES = 4')
    expect(script).toContain('\\"name\\":\\"Tip\\",\\"parent\\":\\"Mid\\"')
    expect(script).toContain("parent_set(type='ARMATURE_AUTO')")
    expect(script).toContain('remove_doubles')
  })
})

describe('anim_rig: recusas antes do Blender', () => {
  let root: string
  let ctx: ToolContext
  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'cortex-rig-'))
    ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
    writeFileSync(join(root, STATIC), staticGlb())
    writeFileSync(join(root, 'npc.glb'), rigGlb())
    writeFileSync(join(root, 'taken.glb'), staticGlb())
  })
  afterAll(() => rmSync(root, { recursive: true, force: true }))
  const rig = (args: Partial<Parameters<typeof animRigTool.handler>[0]> = {}): Promise<unknown> => animRigTool.handler({ glb: STATIC, bones: SPINE, ...args }, ctx)

  it('GLB que já tem esqueleto e GLB sem malha', async () => {
    await expect(rig({ glb: 'npc.glb' })).rejects.toThrow(/já tem esqueleto/)
    writeFileSync(join(root, 'empty.glb'), buildGlb({ asset: { version: '2.0' }, nodes: [{ name: 'N' }] }, new Uint8Array(0)))
    await expect(rig({ glb: 'empty.glb' })).rejects.toThrow(/não tem malha/)
  })

  it('ossos inválidos', async () => {
    await expect(rig({ bones: [{ name: 'A', parent: 'Ghost', head: [0, 0, 0] }] })).rejects.toThrow(/pai "Ghost" não existe/)
  })

  it('saída fora do projeto, sem .glb, ou que já existe sem overwrite', async () => {
    await expect(rig({ out: '../fora.glb' })).rejects.toThrow(/fora do projeto/)
    await expect(rig({ out: 'rig.png' })).rejects.toThrow(/precisa terminar em \.glb/)
    await expect(rig({ out: 'taken.glb' })).rejects.toThrow(/já existe.*overwrite/)
    await expect(rig({ out: STATIC })).rejects.toThrow(/já existe.*overwrite/)
  })

  it('nenhuma recusa deixa arquivo novo no projeto', () => {
    expect(readdirSync(root).sort()).toEqual(['empty.glb', STATIC, 'npc.glb', 'taken.glb'].sort())
  })
})
