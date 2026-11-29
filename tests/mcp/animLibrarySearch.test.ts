/**
 * Mocap primeiro, pose nova se faltar (SPEC-0776): a busca no catálogo, a ferramenta `anim_library` e o `baseSearch`
 * do `anim_write_clip` com a queda para as poses.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { animationNames, readAnimations } from '../../electron/renderer/glbAnimations.js'
import type { LibraryCatalog } from '../../mcp/anim/libraryCatalog.js'
import { bestMatch, postureOf, readCatalog, sameWord, searchCatalog } from '../../mcp/anim/librarySearch.js'
import { animWriteClipTool } from '../../mcp/tools/anim.js'
import { animLibraryTool } from '../../mcp/tools/animLibrary.js'
import type { ToolContext } from '../../mcp/toolDef.js'
import { rigGlb } from './animFixture.mjs'

/** Catálogo de uma biblioteca de verdade (95 clipes do Mixamo, só os nomes e as medidas): a busca é provada neles. */
const shipped = (): LibraryCatalog => JSON.parse(readFileSync(resolve(__dirname, 'animCatalog.fixture.json'), 'utf8')) as LibraryCatalog
const names = (query: string, opts = {}): string[] => searchCatalog(shipped(), query, opts).map((m) => m.clip.name)

describe('busca no catálogo', () => {
  it('casa pela palavra sem o sufixo: wave acha Waving, punch acha Punching', () => {
    expect(sameWord('wave', 'waving')).toBe(true)
    expect(sameWord('punch', 'punching')).toBe(true)
    expect(sameWord('sit', 'sitting')).toBe(true)
    expect(sameWord('run', 'rifle')).toBe(false)
    // consoante dobrada e plural casam; só o começo igual, não
    expect(sameWord('hit', 'hitting')).toBe(true)
    expect(sameWord('jog', 'jogging')).toBe(true)
    expect(sameWord('punches', 'punch')).toBe(true)
    // raiz curta: o sufixo maior deixaria `di`, então sai só o `s`
    expect(sameWord('dies', 'die')).toBe(true)
    expect(sameWord('run', 'runway')).toBe(false)
    expect(sameWord('head', 'headbutt')).toBe(false)
    expect(bestMatch(shipped(), 'wave')?.name).toBe('Waving')
    expect(bestMatch(shipped(), 'punch')?.name).toBe('Punching')
  })

  it('várias palavras: só é escolhido o clipe que casa todas', () => {
    expect(bestMatch(shipped(), 'rifle run')?.name).toBe('Rifle Run')
    expect(bestMatch(shipped(), 'enter car')?.name).toBe('Entering Car')
    expect(bestMatch(shipped(), 'juggle chainsaw')).toBeNull()
    expect(bestMatch(shipped(), 'rifle juggle')).toBeNull()
  })

  it('sem palavra de postura, em pé vem antes de sentado; com ela, o sentado vem primeiro', () => {
    expect(postureOf(shipped().clips.find((c) => c.name === 'Talking On Phone')!)).toBe('standing')
    expect(names('talking')[0]).toBe('Talking On Phone')
    expect(names('sit talking')[0]).toBe('Sitting Talking')
  })

  it('filtra por tipo e por postura, e lista tudo quando não há busca', () => {
    expect(names('', { type: 'veiculo' }).sort()).toEqual(['Driving', 'Entering Car', 'Exiting Car', 'Pulled From Seat'])
    // os dois idles em que o quadril fica abaixo de 40% da altura: deitado e ajoelhado com o fuzil
    expect(names('idle', { posture: 'ground' }).sort()).toEqual(['Prone Idle', 'Rifle Kneel Idle'])
    expect(names('', { limit: 3 })).toHaveLength(3)
  })

  it('o tipo do clipe conta como palavra da busca', () => {
    expect(names('gestos salute')[0]).toBe('Salute')
  })
})

describe('anim_library e baseSearch', () => {
  let root: string
  let pkg: string
  let ctx: ToolContext
  /** Um projeto sem pacote de animações instalado. */
  let bare: ToolContext
  const GLB = 'npc.glb'
  const PKG = 'cortex-mocap-animations'
  const REF = `package:${PKG}/mocap`
  const text = (r: { content: Array<{ type: string; text?: string }> }): string => r.content[0]!.text ?? ''
  type Args = Parameters<typeof animWriteClipTool.handler>[0]
  const nod: Args['keys'] = [{ t: 0, bones: { Spine: { rot: [0, 0, 0] } } }, { t: 1, bones: { Spine: { rot: [10, 0, 0] } } }]
  const clipsOnDisk = (): string[] => animationNames(new Uint8Array(readFileSync(join(root, GLB))))

  beforeAll(() => {
    const base = mkdtempSync(join(tmpdir(), 'cortex-anim-search-'))
    root = join(base, 'game')
    pkg = join(root, 'assets', 'packages', PKG)
    mkdirSync(pkg, { recursive: true })
    mkdirSync(join(base, 'sem-pacote'))
    ctx = { projectRoot: root, kitsDir: undefined, docsDir: undefined, blenderBin: 'blender' }
    bare = { ...ctx, projectRoot: join(base, 'sem-pacote') }
  })
  beforeEach(async () => {
    writeFileSync(join(root, GLB), rigGlb())
    writeFileSync(join(bare.projectRoot, GLB), rigGlb())
    // o pacote de animações instalado no projeto: o mesmo esqueleto, com dois clipes e o catálogo ao lado
    writeFileSync(join(root, 'lib.glb'), rigGlb())
    for (const name of ['Waving', 'Sitting Idle']) await animWriteClipTool.handler({ glb: 'lib.glb', name, duration: 1, keys: [{ t: 0, bones: { Right_Arm: { rot: [0, 0, 0] } } }, { t: 1, bones: { Right_Arm: { rot: [0, 0, 80] } } }] }, ctx)
    writeFileSync(join(pkg, 'cortex-package.json'), JSON.stringify({ schema: 1, id: PKG, kind: 'animations', name: 'Mocap', version: '1.0.0', license: { spdx: 'CC0-1.0', redistributable: true }, animations: [{ id: 'mocap', name: 'Mocap', glb: 'mocap.glb' }] }))
    writeFileSync(join(pkg, 'mocap.glb'), readFileSync(join(root, 'lib.glb')))
    const catalog: LibraryCatalog = { clips: [{ name: 'Waving', type: 'Gestos', duration: 1, hipsMin: 0.99, travel: 0.02 }, { name: 'Sitting Idle', type: 'Sentado', duration: 1, hipsMin: 0.55, travel: 1.4 }] }
    writeFileSync(join(pkg, 'mocap.json'), JSON.stringify(catalog))
  })
  afterAll(() => rmSync(join(root, '..'), { recursive: true, force: true }))

  it('anim_library: tabela com postura e deslocamento, e os tipos quando não há busca', async () => {
    const out = text(await animLibraryTool.handler({}, ctx))
    expect(out).toContain('| Waving | Gestos | 1.00 | em pé | no lugar |')
    expect(out).toContain('| Sitting Idle | Sentado | 1.00 | sentado/agachado | anda 1.40 m |')
    expect(out).toContain(`Tipos em ${REF}: Gestos (1), Sentado (1).`)
  })

  it('anim_library: sem resultado, diz os tipos e o caminho por poses', async () => {
    const out = text(await animLibraryTool.handler({ query: 'juggle' }, ctx))
    expect(out).toContain(`Nenhum clipe de ${REF} casa com "juggle"`)
    expect(out).toContain('crie o movimento por poses')
  })

  it('anim_library: biblioteca sem catálogo lista os clipes do GLB com a duração', async () => {
    expect((await readCatalog(join(root, 'lib.glb'))).clips).toEqual([{ name: 'Waving', type: '', duration: 1 }, { name: 'Sitting Idle', type: '', duration: 1 }])
    expect(text(await animLibraryTool.handler({ query: 'wave', library: 'lib.glb' }, ctx))).toContain('| Waving | — | 1.00 | — | — |')
  })

  it('baseSearch: usa o mocap que casa e diz qual foi', async () => {
    const out = text(await animWriteClipTool.handler({ glb: GLB, name: 'hello', baseSearch: 'wave' }, ctx))
    expect(out).toContain(`Mocap "Waving" [Gestos] de ${REF} escolhido para "wave".`)
    expect(out).toContain(`Retarget de "${REF}"`)
    expect(clipsOnDisk()).toEqual(['hello'])
  })

  it('baseSearch sem mocap e com poses: cria pelas poses sobre o idle do próprio GLB, somando', async () => {
    await animWriteClipTool.handler({ glb: GLB, name: 'idle', duration: 1, keys: [{ t: 0, bones: { Right_Arm: { rot: [0, 0, -20] } } }] }, ctx)
    const out = text(await animWriteClipTool.handler({ glb: GLB, name: 'nod', baseSearch: 'juggle', keys: nod }, ctx))
    expect(out).toContain(`Nenhum mocap de ${REF} casa com "juggle": movimento criado pelas poses sobre o "idle" do próprio GLB (add).`)
    expect(out).toContain('Base "idle" (add)')
    const clip = readAnimations(new Uint8Array(readFileSync(join(root, GLB)))).find((c) => c.name === 'nod')!
    expect(clip.channels.map((c) => c.node).sort()).toEqual(['Right_Arm', 'Spine'])
  })

  it('baseSearch sem mocap, sem idle: as poses vão sobre o descanso; projeto sem pacote de animações também', async () => {
    const out = text(await animWriteClipTool.handler({ glb: GLB, name: 'nod', duration: 1, baseSearch: 'juggle', blend: 'add', keys: nod }, ctx))
    expect(out).toContain('movimento criado pelas poses sobre a pose de descanso.')
    const off = text(await animWriteClipTool.handler({ glb: GLB, name: 'nod2', duration: 1, baseSearch: 'wave', keys: nod }, bare))
    expect(off).toContain('O projeto não tem pacote de animações instalado (declare um em "packages" no cortex.json e abra o projeto no Studio): movimento criado pelas poses')
    expect(text(await animLibraryTool.handler({ query: 'wave' }, bare))).toContain('O projeto não tem pacote de animações instalado')
    await expect(animWriteClipTool.handler({ glb: GLB, name: 'x', baseSearch: 'wave' }, bare)).rejects.toThrow(/não tem pacote de animações instalado.*passe keys/)
  })

  it('catálogo malformado é erro com a causa, e um .json que não é catálogo é ignorado', async () => {
    const beside = join(pkg, 'mocap.json')
    writeFileSync(beside, JSON.stringify({ clips: [{ name: 'Waving', duration: 1 }, { nome: 'sem name' }] }))
    await expect(animLibraryTool.handler({ query: 'wave' }, ctx)).rejects.toThrow(/catálogo .*mocap\.json inválido: o clipe 2 precisa de name/)
    // no baseSearch a causa aparece: não vira "biblioteca indisponível" nem cai para as poses
    await expect(animWriteClipTool.handler({ glb: GLB, name: 'x', duration: 1, baseSearch: 'wave', keys: nod }, ctx)).rejects.toThrow(/inválido: o clipe 2/)
    // as medidas, quando vêm, têm de ser números: texto no lugar estragaria a postura e o deslocamento em silêncio
    writeFileSync(beside, JSON.stringify({ clips: [{ name: 'Waving', duration: 1, hipsMin: 'alto' }] }))
    await expect(animLibraryTool.handler({ query: 'wave' }, ctx)).rejects.toThrow(/o clipe 1 precisa de name.*hipsMin e travel, se vierem, são números/)
    writeFileSync(beside, JSON.stringify({ joints: ['Hips'] }))
    expect(text(await animLibraryTool.handler({ query: 'wave' }, ctx))).toContain('| Waving | — | 1.00 | — | — |')
  })

  it('baseSearch sem nenhuma palavra não escolhe clipe: cai nas poses, ou dá erro sem "mais próximos"', async () => {
    for (const empty of ['!!!', '...', 'ção']) expect(bestMatch(shipped(), empty)).toBeNull()
    const out = text(await animWriteClipTool.handler({ glb: GLB, name: 'nod', duration: 1, baseSearch: '!!!', keys: nod }, ctx))
    expect(out).not.toContain('escolhido para')
    expect(out).toContain('movimento criado pelas poses sobre a pose de descanso.')
    await expect(animWriteClipTool.handler({ glb: GLB, name: 'x', baseSearch: '...' }, ctx)).rejects.toThrow(/casa com "\.\.\."\. Tente outras palavras/)
  })

  it('baseSearch sem mocap, sem idle e com blend pedido: a resposta diz que blend foi ignorado', async () => {
    const out = text(await animWriteClipTool.handler({ glb: GLB, name: 'nod', duration: 1, baseSearch: 'juggle', blend: 'replace', keys: nod }, ctx))
    expect(out).toContain('O GLB não tem idle: blend e baseSpeed foram ignorados.')
  })

  it('baseSearch sem mocap e sem poses: erro com os mais próximos; base junto de baseSearch é recusado', async () => {
    await expect(animWriteClipTool.handler({ glb: GLB, name: 'x', baseSearch: 'sitting juggle' }, ctx)).rejects.toThrow(/nenhum mocap de package:cortex-mocap-animations\/mocap casa com "sitting juggle"\. Mais próximos: Sitting Idle\..*passe keys/)
    await expect(animWriteClipTool.handler({ glb: GLB, name: 'x', base: 'idle', baseSearch: 'wave' }, ctx)).rejects.toThrow(/não os dois/)
    await expect(animWriteClipTool.handler({ glb: GLB, name: 'x', baseSearch: 'wave', baseGlb: 'nada.glb' }, ctx)).rejects.toThrow(/não consegui ler/)
    expect(clipsOnDisk()).toEqual([])
  })
})
