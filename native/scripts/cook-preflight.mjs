// Confere o encoder basis WASM antes do cook do export (SPEC-0821). Sem ele, o cook
// mantinha as texturas em PNG/JPG e o jogo ia à GPU em RGBA8, com uma linha de aviso
// no meio do log e o export "ok". Agora o export para, a menos que peça o contrário.
import { hasEncoder } from './encode-ktx2.mjs';

/** `CORTEX_NO_COOK=1`: o export pula o cook e empacota os assets crus (debug). */
export const ENV_NO_COOK = 'CORTEX_NO_COOK';
/** `CORTEX_ALLOW_MISSING_ENCODER=1`: exporta sem o encoder, com as texturas originais. */
export const ENV_ALLOW_MISSING_ENCODER = 'CORTEX_ALLOW_MISSING_ENCODER';
/** O comando que baixa o encoder WASM para `native/tools/basis-encoder/`. */
export const FETCH_ENCODER_COMMAND = 'node native/scripts/fetch-basis-encoder.mjs';

/**
 * O export pode cozinhar? `ok: false` para o export com `message` no stderr; `ok: true` com `message` segue com
 * aviso.
 * @param {{ env?: Record<string, string | undefined>, encoderPresent?: boolean }} [opts]
 * @returns {{ ok: boolean, message?: string }}
 */
export function cookEncoderPreflight({ env = process.env, encoderPresent = hasEncoder() } = {}) {
  if (env[ENV_NO_COOK] === '1' || encoderPresent) return { ok: true };
  if (env[ENV_ALLOW_MISSING_ENCODER] === '1') {
    return {
      ok: true,
      message:
        `[export] ${ENV_ALLOW_MISSING_ENCODER}=1 — encoder basis ausente: as texturas vão em PNG/JPG (RGBA8 na GPU) ` +
        'e nada entra no cache do cook',
    };
  }
  return {
    ok: false,
    message:
      '[export] encoder basis ausente (native/tools/basis-encoder): sem ele as texturas iriam em PNG/JPG, com o ' +
      `dobro de VRAM. Instale com \`${FETCH_ENCODER_COMMAND}\`, ou exporte assim mesmo com ` +
      `${ENV_ALLOW_MISSING_ENCODER}=1 (ou ${ENV_NO_COOK}=1 para empacotar os assets crus).`,
  };
}
