/**
 * Os scripts do export são .mjs, fora do typecheck: um nome que não existe só estouraria no meio de um export de verdade.
 */
import { readdirSync } from 'fs';
import { join } from 'path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const DIR = 'native/scripts';
/** "Cannot find name", com e sem sugestão. */
const UNKNOWN_NAME = new Set([2304, 2552]);

function unknownNames(files: string[]): string[] {
  const program = ts.createProgram(files, {
    allowJs: true, checkJs: true, noEmit: true, noResolve: true, skipLibCheck: true, types: [], target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, lib: ['lib.esnext.d.ts', 'lib.dom.d.ts'],
  });
  return files.flatMap((file) => program.getSemanticDiagnostics(program.getSourceFile(file))
    .filter((d) => UNKNOWN_NAME.has(d.code))
    .map((d) => d.file!.text.slice(d.start!, d.start! + d.length!))
    .filter((name) => !(name in globalThis))
    .map((name) => `${file}: ${name}`));
}

describe('scripts do export', () => {
  it('não usam nome que não existe', () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith('.mjs')).map((f) => join(DIR, f).replace(/\\/g, '/'));
    expect(files).toContain(`${DIR}/export-game.mjs`);
    expect(unknownNames(files)).toEqual([]);
  }, 60_000);
});
