/**
 * `anim_import_fbx` (SPEC-0772 §1): o que não depende do Blender. Lista de arquivos, nomes dos clipes, junção dos
 * clipes na biblioteca e as recusas da ferramenta.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { animationNames, readAnimations, type BakedClip } from '../../electron/renderer/glbAnimations.js'
import { buildImportScript } from '../../mcp/anim/importScript.js'
import { animImportFbxTool, clipNames, listFbx, mergeLibrary, skippedLines } from '../../mcp/tools/animImport.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

let root: string
let ctx: ToolContext
const clip = (name: string, node: string): BakedClip => ({
  name,
  channels: [{ node, index: 99, path: 'rotation', interpolation: 'LINEAR', times: new Float32Array([0, 1]), values: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1]) }],
})

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'cortex-anim-import-test-'))
  ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
  mkdirSync(join(root, 'fbx', 'gestos'), { recursive: true })
  mkdirSync(join(root, 'vazia'))
  writeFileSync(join(root, 'fbx', 'Talking.fbx'), '')
  writeFileSync(join(root, 'fbx', 'gestos', 'Waving.FBX'), '')
  writeFileSync(join(root, 'fbx', 'gestos', 'leia.txt'), '')
  writeFileSync(join(root, 'pronta.glb'), rigGlb())
})
afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('arquivos e nomes', () => {
  it('lista os .fbx da pasta e das subpastas, sem os outros arquivos', async () => {
    const files = await listFbx(join(root, 'fbx'))
    expect(files.map((f) => f.replace(/\\/g, '/').split('/fbx/')[1])).toEqual(['Talking.fbx', 'gestos/Waving.FBX'])
  })

  it('o clipe leva o nome do arquivo; nome repetido em outra subpasta é erro', () => {
    expect([...clipNames(['a/Talking.fbx', 'b/Head Nod Yes.fbx']).keys()]).toEqual(['Talking', 'Head Nod Yes'])
    expect(() => clipNames(['a/Talking.fbx', 'b/Talking.fbx'])).toThrow(/dois arquivos viram o clipe "Talking": a\/Talking.fbx e b\/Talking.fbx/)
  })

  it('o script do Blender leva a lista de trabalhos e exporta com a animação amostrada', () => {
    const script = buildImportScript([{ fbx: 'C:/in/Talking.fbx', glb: 'C:/out/0.glb' }], 'C:/out/report.json')
    expect(script).toContain('"fbx":"C:/in/Talking.fbx"')
    expect(script).toContain('export_force_sampling=True')
  })

  it('arquivo que falha no Blender vai para o relatório em vez de derrubar o lote', () => {
    const script = buildImportScript([{ fbx: 'C:/in/a.fbx', glb: 'C:/out/0.glb' }], 'C:/out/report.json')
    expect(script).toContain('REPORT = "C:/out/report.json"')
    expect(script).toContain("failed.append({'fbx': job['fbx']")
    expect(skippedLines(new Map([[join(root, 'fbx', 'gestos', 'Ruim.fbx'), 'sem esqueleto']]), join(root, 'fbx'))).toEqual(['- gestos/Ruim.fbx: sem esqueleto'])
  })
})

describe('junção da biblioteca', () => {
  it('cada clipe entra pelo nome do nó, e a animação que o primeiro GLB trazia sai', () => {
    const first = rigGlb()
    const library = mergeLibrary(first, [{ file: 'a.fbx', clip: clip('Talking', 'Spine') }, { file: 'b.fbx', clip: clip('Waving', 'Right_Arm') }])
    expect(animationNames(library)).toEqual(['Talking', 'Waving'])
    expect(readAnimations(library)[1]!.channels[0]!.node).toBe('Right_Arm')
  })

  it('esqueleto que não casa é recusado com o nome do arquivo', () => {
    expect(() => mergeLibrary(rigGlb(), [{ file: 'outro.fbx', clip: clip('Run', 'Tail') }])).toThrow(/outro\.fbx: o esqueleto não casa.*"Tail"/)
  })
})

describe('recusas da ferramenta', () => {
  const run = (args: Parameters<typeof animImportFbxTool.handler>[0]): Promise<unknown> => animImportFbxTool.handler(args, ctx)

  it('pasta ou saída fora do projeto, saída que não é .glb e saída que já existe', async () => {
    await expect(run({ dir: '../fora', out: 'lib.glb' })).rejects.toThrow(/"\.\.\/fora" fica fora do projeto/)
    await expect(run({ dir: 'fbx', out: '../lib.glb' })).rejects.toThrow(/fica fora do projeto/)
    await expect(run({ dir: 'fbx', out: 'lib.gltf' })).rejects.toThrow(/não é um \.glb/)
    await expect(run({ dir: 'fbx', out: 'pronta.glb' })).rejects.toThrow(/já existe.*overwrite/)
  })

  it('pasta que não existe ou sem .fbx', async () => {
    await expect(run({ dir: 'nada', out: 'lib.glb' })).rejects.toThrow(/a pasta "nada" não existe/)
    await expect(run({ dir: 'vazia', out: 'lib.glb' })).rejects.toThrow(/nenhum \.fbx em "vazia"/)
  })
})
