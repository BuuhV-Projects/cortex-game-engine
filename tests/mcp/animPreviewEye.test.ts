/**
 * `anim_preview` com nós escondidos e a vista do olho (SPEC-0798): a cópia que vai para o Blender e o script. O render
 * em si (Blender) fica fora do teste unitário.
 */
import { describe, expect, it } from 'vitest'
import { buildGlb, parseGlb } from '../../electron/renderer/glbAnimations.js'
import { hideNodes } from '../../mcp/anim/renderClip.js'
import { buildPreviewScript, type PreviewScriptOptions } from '../../mcp/anim/previewScript.js'
import { animPreviewTool } from '../../mcp/tools/anim.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

type Node = { name?: string; mesh?: number; skin?: number; translation?: number[]; children?: number[] }
const nodeOf = (glb: Uint8Array, name: string): Node => (parseGlb(glb).json.nodes as Node[]).find((n) => n.name === name)!
/** O GLB sintético com malha (e skin) nos nós Spine, Right Arm e Prop, para o hide ter o que tirar. */
function withMeshes(glb: Uint8Array): Uint8Array {
  const { json, bin } = parseGlb(glb)
  const nodes = (json.nodes as Node[]).map((n) => (['Spine', 'Right Arm', 'Prop'].includes(n.name ?? '') ? { ...n, mesh: 0, skin: 0 } : n))
  return buildGlb({ ...json, nodes }, bin)
}

const SCRIPT: PreviewScriptOptions = {
  glbPath: 'c.glb', outPng: 'o.png', framingPath: 'f.json', workDir: 'w', frames: 2, views: ['front'], size: 128,
  animated: true, skeleton: false, eyeOffset: [0, 0, 0],
}

describe('anim_preview: hide e vista eye', () => {
  it('hideNodes tira a malha do nó exato, dos que casam com o prefixo e dos descendentes; o resto fica igual', () => {
    const glb = withMeshes(rigGlb())
    const out = hideNodes(glb, ['Spine'])
    // Spine e o filho dele (Right Arm) perdem a malha e o skin; Hips (o pai) não
    expect(nodeOf(out, 'Spine')).toEqual({ name: 'Spine', translation: [0, 0, -20], children: [3] })
    expect(nodeOf(out, 'Right Arm').mesh).toBeUndefined()
    expect(nodeOf(out, 'Right Arm').skin).toBeUndefined()
    expect(nodeOf(out, 'Prop')).toEqual(nodeOf(glb, 'Prop'))
    expect(nodeOf(hideNodes(glb, ['Pro*']), 'Prop').mesh).toBeUndefined()
    expect(hideNodes(glb, [])).toBe(glb)
  })

  it('hideNodes recusa nome que não casa com nenhum nó, listando os que existem', () => {
    expect(() => hideNodes(rigGlb(), ['weapon_rifle'])).toThrow(/"weapon_rifle".*há: Armature/)
  })

  it('o script monta a câmera do olho só quando a vista eye é pedida, com o deslocamento passado', () => {
    const eye = buildPreviewScript({ ...SCRIPT, views: ['side', 'eye'], eyeOffset: [-0.15, 0.06, 0.2] })
    // a câmera nasce sob `if 'eye' in VIEWS`: a vista decide em tempo de execução
    expect(eye).toMatch(/if 'eye' in VIEWS:\n {4}eye_data = bpy\.data\.cameras\.new/)
    expect(eye).toContain('VIEWS = ["side","eye"]')
    expect(eye).toContain('EYE_OFFSET = [-0.15,0.06,0.2]')
    // sobrancelha, pálpebra e alvo de olhar têm "eye" no nome e deslocariam o ponto médio
    for (const skip of ['lash', 'brow', 'lid', 'target', 'look']) expect(eye).toMatch(new RegExp(`EYE_SKIP = \\(.*'${skip}'`))
    expect(buildPreviewScript(SCRIPT)).toContain('VIEWS = ["front"]')
  })

  it('eyeOffset sem a vista eye é erro antes de chamar o Blender', async () => {
    const ctx: ToolContext = { projectRoot: '.', kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
    await expect(animPreviewTool.handler({ glb: 'npc.glb', views: ['side'], eyeOffset: [0, 0, 0.1] }, ctx)).rejects.toThrow(/eyeOffset só vale com a vista eye/)
  })
})
