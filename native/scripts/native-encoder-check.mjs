// Confere o encoder NATIVO do cook (basisu, SPEC-0750) antes de empacotar o
// Studio (SPEC-0822). O `electron-builder.json` copia `native/tools/basisu/basisu.exe`
// para o instalador do Windows; sem ele o export do Studio instalado para no cook
// num jogo com textura acima do teto do WASM (SPEC-0821). Por isso o build do
// Windows FALHA sem o exe. No macOS e no Linux o instalador não leva o exe: a
// pasta vazia só deixa o electron-builder seguir.
import fs from 'node:fs';
import path from 'node:path';

export const NATIVE_ENCODER_DIR = 'native/tools/basisu';
export const NATIVE_ENCODER_EXE = 'basisu.exe';
const WINDOWS_PLATFORM = 'win32';
const BUILD_COMMAND =
  'powershell -ExecutionPolicy Bypass -File native/scripts/fetch-deps.ps1; powershell -ExecutionPolicy Bypass -File native/scripts/build-basisu.ps1';

/**
 * Garante o basisu para o empacotamento.
 * @param {{ engineRoot: string, platform?: string, log?: (msg: string) => void }} opts
 * @returns {'present' | 'skipped'} `skipped` = ausente fora do Windows (pasta vazia criada)
 * @throws {Error} ausente no Windows
 */
export function ensureNativeEncoder({ engineRoot, platform = process.platform, log = console.log }) {
  const dir = path.join(engineRoot, NATIVE_ENCODER_DIR);
  if (fs.existsSync(path.join(dir, NATIVE_ENCODER_EXE))) {
    log(`[hosts] ${NATIVE_ENCODER_DIR}: presente`);
    return 'present';
  }
  if (platform === WINDOWS_PLATFORM) {
    throw new Error(
      `[hosts] ${NATIVE_ENCODER_DIR}/${NATIVE_ENCODER_EXE} ausente: o Studio do Windows não sai sem o basisu (SPEC-0822). Compile com: ${BUILD_COMMAND}`,
    );
  }
  fs.mkdirSync(dir, { recursive: true });
  log(`[hosts] ${NATIVE_ENCODER_DIR}: ausente — pasta vazia (o instalador de ${platform} não leva o basisu)`);
  return 'skipped';
}
