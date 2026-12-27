/**
 * Tipos compartilhados pelo renderer Electron.
 *
 * Fonte canônica da API exposta pelo preload em `window.electronAPI`.
 * O ambient `window.d.ts` (mesmo diretório) aumenta a interface `Window`
 * usando o `ElectronAPI` exportado daqui.
 */

export interface FileEntry {
  name: string
  path: string
  isDir: boolean
}

export interface PackageListItem {
  id: string
  version: string
  repo: string
  installedVersion: string | null
  name: string
  materials: number
  /** Bibliotecas de clipes de um pacote de animações (SPEC-0775); 0 num pacote de textura. */
  animations: number
  /** Modelos prontos de um pacote de modelos (SPEC-0831); 0 nos outros. */
  models: number
  redistributable: boolean | null
}

export interface PackageInstallResult {
  id: string
  version: string
  status: 'installed' | 'up-to-date' | 'error'
  error?: string
}

export interface ElectronAPI {
  // Sistema de arquivos
  readDir(dirPath: string): Promise<FileEntry[]>
  listProjectFiles(projectDir: string): Promise<string[]>
  readFile(filePath: string): Promise<string>
  /** Lê um arquivo binário (imagem) como base64 — pro preview de imagem. */
  readFileBase64(filePath: string): Promise<string>
  writeFile(filePath: string, content: string): Promise<void>
  createProject(targetDir: string, name: string): Promise<string>
  createFile(dirPath: string, name: string): Promise<string>
  createDir(dirPath: string, name: string): Promise<string>
  move(src: string, dest: string): Promise<void>
  deletePath(targetPath: string): Promise<void>
  selectDirectory(): Promise<string | null>
  /**
   * Confirmação nativa (dialog.showMessageBox). Use no lugar de
   * window.confirm — o confirm síncrono quebra o foco do renderer no
   * Electron (input para de aceitar teclado até re-focar a janela).
   */
  confirmDialog(message: string): Promise<boolean>
  /** Aviso de erro nativo (dialog.showErrorBox). Use no lugar de window.alert. */
  errorDialog(title: string, message: string): Promise<void>
  /** Aviso informativo nativo (showMessageBox). Use no lugar de window.alert. */
  infoDialog(message: string): Promise<void>
  readEngineTypes(): Promise<Array<{ path: string; content: string; navigable: boolean }>>

  // Execução de projeto (Play/Stop)
  runProject(projectDir: string): Promise<void>
  stopProject(): Promise<void>

  // Terminal embutido
  runTerminalCommand(projectDir: string, command: string): Promise<void>
  stopTerminalCommand(): Promise<void>

  /** Projeto ativo no main: menu "Projeto" + pacotes do cortex.json (SPEC-0693). */
  setActiveProject(projectDir: string | null): Promise<void>

  /** Observa o projeto no disco (fs.watch) — dispara `onProjectFilesChanged`. */
  watchProject(projectDir: string): Promise<void>
  /** Re-vendoriza o engine atual do IDE no `vendor/` do projeto (engine atualizou). */
  revendorEngine(projectDir: string): Promise<void>
  /** Export CortexNative (ADR-0101): gera `dist-native/` do projeto. */
  exportNative(projectDir: string, mode?: string, debug?: boolean, outDir?: string, editor?: boolean): Promise<{ ok: boolean; output: string; distDir?: string }>
  /** Progresso do export (etapas). Retorna função de cancelamento do listener. */
  onExportProgress(callback: (step: string) => void): () => void

  /** Pacotes de textura (SPEC-0641) declarados no cortex.json + estado instalado. */
  listPackages(projectDir: string): Promise<{ items: PackageListItem[]; errors: string[] }>
  /** Instala o que falta (cortex.json → assets/packages/). */
  syncPackages(projectDir: string): Promise<{ results: PackageInstallResult[]; errors: string[] }>
  addPackage(projectDir: string, id: string, version: string): Promise<PackageInstallResult>
  removePackage(projectDir: string, id: string): Promise<{ ok: boolean }>
  onPackagesProgress(callback: (msg: { id: string; stage: string; error?: string }) => void): () => void
  /** Auto-rig de personagem (SPEC-0349): roda o `prepare-character.sh` do projeto. */
  characterRigRun(projectDir: string, configRel: string, action?: 'generate' | 'approve' | 'revert'): Promise<{ code: number }>
  /** Mata o auto-rig em andamento. */
  characterRigStop(): Promise<void>
  /** Blender do auto-rig do Studio (SPEC-0724): caminho e origem, ou `null`. */
  characterRigBlenderInfo(): Promise<{ path: string; source: string } | null>
  /** Escolhe o Blender do auto-rig e grava na preferência do Studio; `null` se cancelou. */
  characterRigPickBlender(): Promise<{ path: string; source: string } | null>
  characterRigWriteBake(projectDir: string, glbRel: string, jsonRel: string, glbBase64: string, jsonText: string): Promise<void>
  /** Saída do auto-rig. Retorna a função que remove o listener. */
  onCharacterRigOutput(callback: (text: string) => void): () => void
  /** Ponte local do auto-rig (SPEC-0746): assina os comandos do main. */
  onRigRemote?(callback: (msg: { id: number; cmd: string; args: Record<string, unknown>; deadline?: number }) => void): () => void
  /** Responde um comando da ponte. */
  rigRemoteReply(id: number, reply: { ok: boolean; result?: unknown; error?: string }): void
  /** Abre uma pasta no explorador do SO (ex.: dist-native após o export). */
  openPath(target: string): Promise<void>
  /** `true` em dev (electron:dev). Pra mostrar opções de dev (DevTools). */
  isDev: boolean
  /** Abre/fecha o DevTools do studio (só em dev). */
  toggleDevTools(): Promise<void>

  // Eventos do main → renderer
  onLog(callback: (line: string) => void): void
  onProjectStopped(callback: () => void): void
  /** Mudou algo no disco do projeto (criar/apagar/salvar/git/build). */
  onProjectFilesChanged(callback: () => void): void
  onTerminalOutput(callback: (text: string) => void): void
  onTerminalDone(callback: (exitCode: number) => void): void

  // Itens do Menu nativo (ADR-0024)
  onMenuBuildInstaller(callback: (payload: { debug: boolean }) => void): void
  // Fechar projeto via menu nativo
  onMenuCloseProject(callback: () => void): void
  // Trocar idioma via menu nativo (ADR-0025)
  onMenuChangeLocale(callback: (locale: 'en' | 'pt') => void): void

  // Setup de Tauri em projetos pré-existentes (ADR-0024)
  installerCheck(projectDir: string): Promise<{ configured: boolean }>
  installerSetup(projectDir: string): Promise<{ ok: true; iconsGenerated: boolean }>

  // Preferências persistentes (ADR-0025 — i18n)
  prefsGet(): Promise<{ locale?: 'en' | 'pt'; welcomed?: boolean }>
  prefsSet(patch: { locale?: 'en' | 'pt'; welcomed?: boolean }): Promise<{
    locale?: 'en' | 'pt'
    welcomed?: boolean
  }>
  menuRebuild(locale: 'en' | 'pt'): Promise<void>

  // Controles da janela frameless (redesign / Layout A). Implementados no
  // preload+main; em janela com moldura nativa não são usados.
  windowMinimize(): Promise<void>
  windowMaximize(): Promise<void>
  windowClose(): Promise<void>
}
