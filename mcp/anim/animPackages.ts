import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { PACKAGE_ID_RE, parsePackageManifest, type PackageManifest } from '../../src/io/packages/manifest.js'
import { isInside } from '../context.js'

/**
 * Bibliotecas de animação dos pacotes instalados no projeto (ADR-0774, SPEC-0775 §2): `package:<id>` e
 * `package:<id>/<biblioteca>` viram o GLB dentro de `assets/packages/<id>/`.
 */

export const PACKAGE_PREFIX = 'package:'
/** Onde o Studio instala os pacotes do `cortex.json` (SPEC-0641 §4). */
const PACKAGES_DIR = join('assets', 'packages')
const MANIFEST_FILE = 'cortex-package.json'
const ANIMATIONS_KIND = 'animations'

export interface AnimLibraryRef {
  /** Como citar a biblioteca numa ferramenta: `package:<id>/<biblioteca>`. */
  ref: string
  packageId: string
  libraryId: string
  name: string
  /** Caminho absoluto do GLB. */
  file: string
}

/** Como instalar um pacote que falta: a linha do `cortex.json` e quem instala. */
export function installHint(id: string): string {
  return `declare o pacote em "packages" no cortex.json do projeto ("${id}": "<versão>") e abra o projeto no Studio, que o instala em ${PACKAGES_DIR.replace(/\\/g, '/')}/${id}/`
}

async function readManifest(projectRoot: string, id: string): Promise<PackageManifest | null> {
  const file = join(projectRoot, PACKAGES_DIR, id, MANIFEST_FILE)
  if (!existsSync(file)) return null
  try {
    return parsePackageManifest(JSON.parse(await readFile(file, 'utf8')))
  } catch (err) {
    throw new Error(`pacote "${id}": ${(err as Error).message}`)
  }
}

const libraries = (projectRoot: string, m: PackageManifest): AnimLibraryRef[] =>
  m.animations.map((lib) => ({ ref: `${PACKAGE_PREFIX}${m.id}/${lib.id}`, packageId: m.id, libraryId: lib.id, name: lib.name, file: join(projectRoot, PACKAGES_DIR, m.id, lib.glb) }))

/** As bibliotecas de animação de todos os pacotes instalados, em ordem de id. Pasta sem manifesto válido é pulada. */
export async function listAnimLibraries(projectRoot: string): Promise<AnimLibraryRef[]> {
  const dir = join(projectRoot, PACKAGES_DIR)
  if (!existsSync(dir)) return []
  const out: AnimLibraryRef[] = []
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || !PACKAGE_ID_RE.test(entry.name)) continue
    const m = await readManifest(projectRoot, entry.name).catch(() => null)
    // o caminho vem do manifesto: só entra o que fica dentro da pasta do pacote e existe
    const home = join(dir, entry.name)
    if (m?.kind === ANIMATIONS_KIND) out.push(...libraries(projectRoot, m).filter((lib) => isInside(home, lib.file) && existsSync(lib.file)))
  }
  return out
}

/**
 * GLB de `package:<id>` (a primeira biblioteca do pacote) ou `package:<id>/<biblioteca>`.
 * @throws Error com a causa: referência malformada, pacote não instalado, pacote de outro tipo, biblioteca que o
 *   pacote não tem ou GLB que não está na pasta.
 */
export async function resolvePackageGlb(ref: string, projectRoot: string): Promise<string> {
  const [id = '', libraryId, ...extra] = ref.slice(PACKAGE_PREFIX.length).split('/')
  if (!PACKAGE_ID_RE.test(id) || extra.length > 0 || (libraryId !== undefined && !PACKAGE_ID_RE.test(libraryId))) {
    throw new Error(`"${ref}": use ${PACKAGE_PREFIX}<id do pacote> ou ${PACKAGE_PREFIX}<id>/<biblioteca>`)
  }
  const m = await readManifest(projectRoot, id)
  if (!m) throw new Error(`"${ref}": o pacote "${id}" não está instalado neste projeto; ${installHint(id)}`)
  if (m.kind !== ANIMATIONS_KIND) throw new Error(`"${ref}": o pacote "${id}" é de ${m.kind}, não de animações`)
  const all = libraries(projectRoot, m)
  const lib = libraryId === undefined ? all[0] : all.find((l) => l.libraryId === libraryId)
  if (!lib) throw new Error(`"${ref}": o pacote "${id}" não tem a biblioteca "${libraryId}" (há: ${all.map((l) => l.libraryId).join(', ')})`)
  // o caminho vem do manifesto: confere que fica dentro da pasta do pacote
  if (!isInside(join(projectRoot, PACKAGES_DIR, id), lib.file)) throw new Error(`"${ref}": a biblioteca aponta para fora da pasta do pacote`)
  if (!existsSync(lib.file)) throw new Error(`"${ref}": o pacote "${id}" cita ${m.animations.find((a) => a.id === lib.libraryId)!.glb}, que não está na pasta dele; reinstale pelo Studio`)
  return lib.file
}
