// Nenhuma textura sai crua por falta de encoder basis (SPEC-0821). O export confere o
// encoder WASM (toda textura até o teto dele) antes de compilar; o basisu nativo (só a
// fonte acima do teto, SPEC-0750) para o export no cook, quando uma fonte precisa dele.
// O erro diz o que falta e o comando que resolve. O único jeito de empacotar textura
// crua é o `CORTEX_NO_COOK=1`, de diagnóstico.
import { ERR_BASIS_ENCODER_MISSING, ERR_NATIVE_ENCODER_FAILED, ERR_NATIVE_ENCODER_MISSING, hasEncoder } from './encode-ktx2.mjs';

/** `CORTEX_NO_COOK=1`: o export pula o cook e empacota os assets crus (diagnóstico). */
export const ENV_NO_COOK = 'CORTEX_NO_COOK';
/** Baixa o encoder WASM para `native/tools/basis-encoder/`. */
export const FETCH_ENCODER_COMMAND = 'node native/scripts/fetch-basis-encoder.mjs';
/** Compila o basisu nativo para `native/tools/basisu/` (o fonte vem do `fetch-deps.ps1`). */
export const BUILD_BASISU_COMMAND = 'powershell -File native/scripts/build-basisu.ps1';
/** Código do erro que para o cook: um encoder faltou ou não rodou (problema de instalação). */
export const ERR_COOK_ENCODER_INSTALL = 'ERR_COOK_ENCODER_INSTALL';

/**
 * Motivos de textura mantida que são problema da instalação, não da textura: o encoder WASM ausente, o basisu nativo
 * ausente ou que não roda (DLL, timeout). Qualquer um deles para o export (SPEC-0821).
 */
export const INSTALL_REASONS = new Set([ERR_BASIS_ENCODER_MISSING, ERR_NATIVE_ENCODER_MISSING, ERR_NATIVE_ENCODER_FAILED]);

/** O que falta e o comando que resolve, por motivo de instalação. */
const FIX_BY_REASON = {
  [ERR_BASIS_ENCODER_MISSING]: `encoder basis WASM ausente (native/tools/basis-encoder): rode \`${FETCH_ENCODER_COMMAND}\``,
  [ERR_NATIVE_ENCODER_MISSING]: `basisu nativo ausente (native/tools/basisu/basisu.exe): rode \`${BUILD_BASISU_COMMAND}\``,
  [ERR_NATIVE_ENCODER_FAILED]: `basisu nativo não rodou (DLL, timeout): recompile com \`${BUILD_BASISU_COMMAND}\``,
};

/** A mensagem de erro do export para os motivos de instalação dados. */
export function encoderInstallMessage(reasons) {
  const lines = [...new Set(reasons)].map((r) => `  - ${FIX_BY_REASON[r] ?? r}`);
  return (
    '[export] o cook precisa dos encoders basis, e o export parou sem converter as texturas:\n' +
    `${lines.join('\n')}\n` +
    `  (${ENV_NO_COOK}=1 empacota os assets crus, só para diagnóstico)`
  );
}

/** Erro que para o cook por problema de instalação (`code` = `ERR_COOK_ENCODER_INSTALL`). */
export function encoderInstallError(reasons, detail = '') {
  const err = new Error(encoderInstallMessage(reasons) + (detail ? `\n  em: ${detail}` : ''));
  err.code = ERR_COOK_ENCODER_INSTALL;
  return err;
}

/**
 * O export pode cozinhar? `ok: false` para o export com `message` no stderr. Só o encoder WASM é pré-requisito: o
 * basisu nativo só faz falta a um jogo com fonte acima do teto do WASM, e aí o cook para (`ERR_COOK_ENCODER_INSTALL`).
 * @param {{ env?: Record<string, string | undefined>, encoderPresent?: boolean }} [opts]
 * @returns {{ ok: boolean, message?: string }}
 */
export function cookEncoderPreflight({ env = process.env, encoderPresent = hasEncoder() } = {}) {
  if (env[ENV_NO_COOK] === '1' || encoderPresent) return { ok: true };
  return { ok: false, message: encoderInstallMessage([ERR_BASIS_ENCODER_MISSING]) };
}
