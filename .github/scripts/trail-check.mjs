// `trail check` do PR com conflito e aviso separados (TDR-0016, SPEC-0657).
// Uso: node .github/scripts/trail-check.mjs <base>
// O trail marca conflito com `✗` (só ele faz o check falhar) e aviso com `●` ("worth a look, can't fail the check").
// O script repete a saída, anota cada conflito como erro e cada aviso como aviso no arquivo e linha do PR, e sai com
// o código do próprio trail: aviso não reprova.
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

/** `✗ caminho:linha` (conflito) ou `● caminho:linha` (aviso), no começo da linha. */
const ITEM = /^([✗●])\s+(\S+?):(\d+)\s*$/
/** Linhas de texto do item: indentadas, até o próximo item ou linha sem indentação. */
const DETAIL = /^\s+\S/

/**
 * @param {string} text saída do `trail check`
 * @returns {{ conflicts: { path: string, line: number, msg: string }[], warnings: { path: string, line: number, msg: string }[] }}
 */
export function parseTrailCheck(text) {
  const conflicts = []
  const warnings = []
  let current = null
  for (const raw of text.split(/\r?\n/)) {
    const item = ITEM.exec(raw)
    if (item) {
      current = { path: item[2], line: Number(item[3]), msg: '' }
      ;(item[1] === '✗' ? conflicts : warnings).push(current)
      continue
    }
    if (current && DETAIL.test(raw)) current.msg = current.msg ? `${current.msg} ${raw.trim()}` : raw.trim()
    else current = null
  }
  return { conflicts, warnings }
}

/** O texto de uma anotação do GitHub não pode ter quebra de linha nem `%` cru. */
const escape = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')

/** Linhas `::error`/`::warning` do GitHub Actions para os itens do trail. */
export function annotations({ conflicts, warnings }) {
  const line = (kind, i) => `::${kind} file=${i.path},line=${i.line},title=trail check::${escape(i.msg)}`
  return [...conflicts.map((i) => line('error', i)), ...warnings.map((i) => line('warning', i))]
}

function main() {
  const base = process.argv[2] ?? 'origin/main'
  const run = spawnSync('trail', ['check', '--base', base], { encoding: 'utf8', shell: process.platform === 'win32' })
  const out = `${run.stdout ?? ''}${run.stderr ?? ''}`
  process.stdout.write(out)
  const found = parseTrailCheck(out)
  for (const a of annotations(found)) console.log(a)
  console.log(`trail check: ${found.conflicts.length} conflito(s), ${found.warnings.length} aviso(s)`)
  process.exit(run.status ?? 1)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main()
