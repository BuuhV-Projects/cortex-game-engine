// Export leva só o que o jogo usa dos pacotes de textura (SPEC-0641 §6) e de modelos (SPEC-0831).
//
// Pacotes ficam em `assets/packages/<id>/` (centenas de MB). Um material entra
// no export se QUALQUER mapa dele é citado em algum arquivo de texto do jogo
// (cenas, overlay de autoria, código). Entra a pasta inteira do material — a
// normal/roughness acompanham a cor que a cena referencia. Um `.glb` entra se o
// caminho dele é citado. O resto fica fora.
import fs from 'node:fs';
import path from 'node:path';

/** Pastas do jogo que não são fonte de referência (deps, build, os próprios assets). */
const SKIP_DIRS = new Set(['node_modules', 'vendor', 'assets', '.git', '.cortex', '.cortex-cache', 'dist', 'dist-native', 'native-build']);
const TEXT_EXT = new Set(['.json', '.ts', '.tsx', '.js', '.mjs', '.cjs']);
const REF_RE = /packages\/([a-z0-9][a-z0-9-]*)\/materials\/([a-z0-9][a-z0-9-]*)\//g;
const MODEL_RE = /assets\/packages\/([a-z0-9][a-z0-9-]*\/[^"'`\s?#\\]+?\.glb)/gi;
/** Teste não vai no jogo: a pasta `tests/` da raiz e os `*.test.*`. Uma cena em `scenes/test/` é do jogo. */
const TEST_FILE_RE = /^tests?[\\/]|\.(test|spec)\.[cm]?[jt]sx?$/;
/** Texto entre aspas (grupo 1, que fica) ou comentário: as aspas vêm antes para um `/*` ou `//` dentro delas não contar. */
const STRING_OR_COMMENT_RE = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/.*$/gm;

function* textFiles(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('dist')) yield* textFiles(path.join(dir, e.name));
    } else if (TEXT_EXT.has(path.extname(e.name).toLowerCase())) {
      yield path.join(dir, e.name);
    }
  }
}

/** Fontes do jogo, mais os `.json` soltos em `assets/`: o overlay do editor (`assets/scene-data.json`) mora lá. */
function* sources(gameDir) {
  yield* textFiles(gameDir);
  const assets = path.join(gameDir, 'assets');
  if (!fs.existsSync(assets)) return;
  for (const e of fs.readdirSync(assets, { withFileTypes: true })) {
    if (e.isFile() && path.extname(e.name).toLowerCase() === '.json') yield path.join(assets, e.name);
  }
}

/**
 * O que o jogo em `gameDir` cita dos pacotes: `materials` com `"<id>/<material>"` e
 * `models` com `"<id>/<caminho>.glb"`.
 */
export function usedPackageAssets(gameDir) {
  const materials = new Set();
  const models = new Set();
  for (const file of sources(gameDir)) {
    const text = fs.readFileSync(file, 'utf-8');
    for (const m of text.matchAll(REF_RE)) materials.add(`${m[1]}/${m[2]}`);
    // modelo citado e ausente para o export: só vale citação de verdade (SPEC-0831)
    if (TEST_FILE_RE.test(path.relative(gameDir, file))) continue;
    const code = path.extname(file).toLowerCase() === '.json' ? text : text.replace(STRING_OR_COMMENT_RE, (_, quoted) => quoted ?? '');
    for (const m of code.matchAll(MODEL_RE)) models.add(m[1]);
  }
  return { materials, models };
}

/** Lança se o jogo cita um modelo de pacote que não está em `assets/packages/`: o export sairia sem ele. */
export function assertPackageModels(assetsDir, { models }) {
  const missing = [...models].filter((m) => !fs.existsSync(path.join(assetsDir, 'packages', m))).sort();
  if (missing.length === 0) return;
  throw new Error(`o jogo usa modelo de pacote que não está instalado: ${missing.map((m) => `assets/packages/${m}`).join(', ')}. `
    + 'Confira "packages" no cortex.json e abra o projeto no Studio, que instala o que falta.');
}

/**
 * Filtro pro cook: recebe o caminho relativo a `assets/` (com `/` ou `\`) e diz
 * se entra no export. Fora de `packages/` tudo entra (comportamento de sempre).
 */
export function packageAssetFilter({ materials, models }) {
  return (rel) => {
    const parts = rel.split(/[\\/]/);
    if (parts[0] !== 'packages') return true;
    if (models.has(parts.slice(1).join('/'))) return true;
    // packages/<id>/materials/<material>/<arquivo>
    return parts[2] === 'materials' && materials.has(`${parts[1]}/${parts[3]}`);
  };
}
