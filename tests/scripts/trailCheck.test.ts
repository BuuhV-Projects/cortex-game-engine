/**
 * `trail check` do PR (TDR-0016): conflito (`✗`) e aviso (`●`) separados, cada um anotado no arquivo e na linha.
 */
import { describe, expect, it } from 'vitest'
import { annotations, parseTrailCheck } from '../../.github/scripts/trail-check.mjs'

/** Trecho real da saída do trail 0.28.1 (PR #138, 30/11). */
const OUTPUT = `checking 6 changed files against 54 learnings and 8 skills

✗ mcp/anim/renderClip.ts:63
  brings back primeira coluna, which Buuh's learning ruled out
  Buuh · Nov 29: Mede-se contra a primeira coluna.
● docs/specs/SPEC-0798-x.md:9
  brings back malha que vai, which Buuh's learning ruled out
  worth a look, can't fail the check: not about this file
  Buuh · Nov 29: Soldar a malha.
· 1 conflict · fix them, or say why in the commit message or PR description
`

describe('trail-check.mjs', () => {
  it('separa conflito de aviso, com caminho, linha e texto', () => {
    const { conflicts, warnings } = parseTrailCheck(OUTPUT)
    expect(conflicts).toEqual([
      { path: 'mcp/anim/renderClip.ts', line: 63, msg: "brings back primeira coluna, which Buuh's learning ruled out Buuh · Nov 29: Mede-se contra a primeira coluna." },
    ])
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toMatchObject({ path: 'docs/specs/SPEC-0798-x.md', line: 9 })
    expect(warnings[0].msg).toContain("can't fail the check")
  })

  it('anota conflito como erro e aviso como aviso no arquivo e na linha', () => {
    const lines = annotations(parseTrailCheck(OUTPUT))
    expect(lines[0]).toMatch(/^::error file=mcp\/anim\/renderClip\.ts,line=63,title=trail check::brings back/)
    expect(lines[1]).toMatch(/^::warning file=docs\/specs\/SPEC-0798-x\.md,line=9,title=trail check::/)
  })

  it('saída sem itens não gera anotação', () => {
    expect(annotations(parseTrailCheck('checking 2 changed files against 54 learnings\nno conflicts\n'))).toEqual([])
  })
})
