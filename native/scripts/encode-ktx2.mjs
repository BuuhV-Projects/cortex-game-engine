// Encoder PNG/JPG → KTX2 (Basis) (ADR-0108, pipeline M2). Com o basisu NATIVO
// (encode-ktx2-native.mjs) instalado, toda textura passa por ele (SPEC-0763): a
// saída é a mesma do basis_encoder WASM, byte a byte, e ele roda fora da thread
// do Node. O WASM fica de reserva abaixo do teto dele; a fonte acima do teto só
// passa pelo nativo (SPEC-0750/ADR-0751), nas dimensões originais — o cook
// nunca reduz textura. Roda no Node: o .wasm fica em native/tools/basis-encoder/
// (fetch-deps) e o exe em native/tools/basisu/ (build-basisu.ps1). É ferramenta
// de BUILD (converter assets), não vai pro runtime.
//
// Uso: node native/scripts/encode-ktx2.mjs <in.png|in.jpg> <out.ktx2> [--etc1s] [--linear] [-q N]
//   UASTC+RDO+Zstd (default) · --etc1s = menor; --linear pra normal maps / dados
//   (sem sRGB). -q 1..255 (qualidade ETC1S).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { readImageHeader } from './image-header.mjs';
import {
  DEFAULT_BASISU_PATH,
  encodeKtx2Native,
  ERR_ENCODE_FAILED,
  ERR_NATIVE_ENCODER_FAILED,
  ERR_NATIVE_ENCODER_MISSING,
  hasNativeEncoder,
} from './encode-ktx2-native.mjs';
// O ERR_ENCODE_FAILED (a textura falhou, WASM ou nativo) mora no módulo nativo, que não importa este.
export { ERR_ENCODE_FAILED, ERR_NATIVE_ENCODER_FAILED, ERR_NATIVE_ENCODER_MISSING } from './encode-ktx2-native.mjs';

const require = createRequire(import.meta.url);
const encoderDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'basis-encoder');

/**
 * Code do erro de "encoder não está aqui" — distinto de "esta textura falhou"
 * (SPEC-0177). O chamador (ktx2-glb.mjs) avisa uma vez e desiste, em vez de
 * engolir por textura e entregar um export silenciosamente sem KTX2.
 */
export const ERR_BASIS_ENCODER_MISSING = 'ERR_BASIS_ENCODER_MISSING';
/** Dimensão fora dos blocos 4×4: o host monta o BC7 pelas dimensões do KTX2 e o WebGPU exige o nível 0 em blocos. */
export const ERR_NOT_BLOCK_ALIGNED = 'ERR_NOT_BLOCK_ALIGNED';

/**
 * Teto de texels da FONTE no encoder WASM: BASISU_ENCODER_MAX_SOURCE_IMAGE_PIXELS
 * do basis_wrappers.cpp (tag v2_1_0r), fixo na compilação. Acima disto o
 * `encode()` devolve 0 — era a falha do PNG de 4096² (16.777.216 texels). A fonte
 * maior vai pro basisu nativo (SPEC-0750 §2).
 */
export const ENCODER_MAX_SOURCE_TEXELS = 12_582_912;

/** Lado do bloco 4×4 do UASTC/BC7. */
const BLOCK_DIM = 4;
// Buffer de saída pelas dimensões: o UASTC grava 16 bytes por bloco 4×4 (1 byte
// por texel) sem supercompressão; os mips somam até 1/3; a folga cobre header,
// DFD e índice de níveis do KTX2. ETC1S é menor que isso.
const UASTC_BLOCK_BYTES = 16;
const MIP_CHAIN_FACTOR = 4 / 3;
const OUTPUT_HEADROOM_BYTES = 1024 * 1024;
/** Nível "faster" do UASTC no WASM: 6× mais rápido, mesma qualidade medida (ADR-0119). */
const UASTC_PACK_FLAGS = 1;
/** Dicionário do RDO: encode 1024² cai de ~15s pra ~2,6s mantendo 52 dB (o default 4096 só valia no nativo). */
const RDO_DICT_BYTES = 1024;
const DEFAULT_ETC1S_QUALITY = 128;

/** Bytes de saída que cabem o KTX2 de uma fonte `width`×`height` com mips. */
export function outputBufferBytes(width, height) {
  const blocks = Math.ceil(width / BLOCK_DIM) * Math.ceil(height / BLOCK_DIM);
  return Math.ceil(blocks * UASTC_BLOCK_BYTES * MIP_CHAIN_FACTOR) + OUTPUT_HEADROOM_BYTES;
}

/**
 * Formato, dimensões e o encoder que o TETO exige (`'wasm'` dentro do teto, `'native'` acima). Com o nativo
 * instalado ele encoda as duas faixas (SPEC-0763); o campo entra na chave do cache das imagens soltas.
 * Formato desconhecido e dimensão fora dos blocos 4×4 lançam com o motivo.
 */
export function planEncode(bytes) {
  const { format, width, height } = readImageHeader(bytes);
  if (width % BLOCK_DIM || height % BLOCK_DIM) {
    throw Object.assign(new Error(`dimensões ${width}×${height} fora dos blocos 4×4 (o BC7 do host exige múltiplo de 4)`), {
      code: ERR_NOT_BLOCK_ALIGNED,
    });
  }
  return { format, width, height, encoder: width * height > ENCODER_MAX_SOURCE_TEXELS ? 'native' : 'wasm' };
}

/** O encoder WASM existe neste checkout/instalação? (não vem no git nem no asar) */
export function hasEncoder() {
  return existsSync(path.join(encoderDir, 'basis_encoder.js')) && existsSync(path.join(encoderDir, 'basis_encoder.wasm'));
}

// O glue do emscripten não expõe a factory via require() no Node 24; carregamos
// com module controlado (mesmo efeito de um require que funciona).
function loadEncoderFactory() {
  if (!hasEncoder()) {
    const err = new Error(`basis_encoder ausente em ${encoderDir} (fetch-basis-encoder.mjs)`);
    err.code = ERR_BASIS_ENCODER_MISSING;
    throw err;
  }
  const src = readFileSync(path.join(encoderDir, 'basis_encoder.js'), 'utf8');
  const m = { exports: {} };
  new Function('module', 'exports', 'require', '__dirname', src)(m, m.exports, require, encoderDir);
  if (typeof m.exports !== 'function') throw new Error('basis_encoder: factory não encontrada');
  return m.exports;
}

// Módulo WASM memoizado — inicializar a cada chamada custava ~2s por textura
// (o cook converte centenas em lote).
let modulePromise = null;
/** O módulo basis WASM inicializado (encoder e o `KTX2File` do transcoder); memoizado. */
export function getModule() {
  if (!modulePromise) {
    const BASIS = loadEncoderFactory();
    // print/printErr no-op: silencia o log verboso do emscripten (Slice:…, stats).
    modulePromise = BASIS({ locateFile: (p) => path.join(encoderDir, p), print: () => {}, printErr: () => {} }).then(
      (Module) => {
        Module.initializeBasis();
        return Module;
      },
    );
  }
  return modulePromise;
}

const encodeFailed = (msg) => Object.assign(new Error(msg), { code: ERR_ENCODE_FAILED });

async function encodeWasm(bytes, plan, { uastc, srgb, quality, rdoScalar, flipY }) {
  const Module = await getModule();
  const enc = new Module.BasisEncoder();
  try {
    enc.setCreateKTX2File(true);
    // O 5º argumento é o ldr_image_type: o basis decodifica o PNG/JPG (largura e altura 0).
    const type = plan.format === 'jpeg' ? Module.ldr_image_type.cJPGImage : Module.ldr_image_type.cPNGImage;
    if (!enc.setSliceSourceImage(0, bytes, 0, 0, type.value)) {
      throw encodeFailed(`basis recusou a fonte ${plan.format} ${plan.width}×${plan.height}`);
    }
    // Imagem que o jogo usa com `flipY = true` (SPEC-0755): grava as linhas viradas,
    // porque textura comprimida ignora o flipY no upload.
    enc.setYFlip(flipY);
    enc.setPerceptual(srgb); // sRGB p/ cor
    enc.setMipSRGB(srgb);
    // A transfer function do DFD: sem isto o WASM marcava sRGB também o dado linear (o nativo marca certo pelo
    // `-linear`). O loader ignora a marca e o slot do material decide (SPEC-0294), mas os dois encoders têm que dar o
    // mesmo arquivo (SPEC-0763).
    enc.setKTX2AndBasisSRGBTransferFunc(srgb);
    enc.setMipGen(true); // mipmaps
    enc.setUASTC(uastc);
    if (uastc) {
      enc.setKTX2UASTCSupercompression(true); // Zstd no arquivo (o pak não comprime)
      enc.setPackUASTCFlags(UASTC_PACK_FLAGS);
      if (rdoScalar > 0) {
        enc.setRDOUASTC(true); // torna o UASTC compressível sem perda visível
        enc.setRDOUASTCQualityScalar(rdoScalar);
        enc.setRDOUASTCDictSize(RDO_DICT_BYTES);
      }
    } else {
      enc.setQualityLevel(quality);
    }
    // Buffer pelas dimensões (o encode devolve o tamanho real usado).
    const out = new Uint8Array(outputBufferBytes(plan.width, plan.height));
    const len = enc.encode(out);
    if (!len) throw encodeFailed(`encode: o basis devolveu 0 bytes (${plan.format} ${plan.width}×${plan.height})`);
    return out.slice(0, len);
  } finally {
    enc.delete();
  }
}

/**
 * Encoda os bytes de uma imagem (PNG/JPG) num KTX2 (Uint8Array), nas dimensões
 * da fonte: pelo basisu nativo quando ele existe e, abaixo do teto, pelo WASM de
 * reserva, com a mesma saída. Acima do teto sem o exe nativo lança
 * ERR_NATIVE_ENCODER_MISSING (o cook mantém o original); nunca reduz.
 *
 * Modos (ADR-0119):
 * - `uastc: true` (DEFAULT pra COR) — UASTC + RDO + supercompressão Zstd.
 *   ETC1S quantiza gradiente suave em bandas visíveis ("camadas" nos atlas de
 *   paleta+degradê dos kits estilizados — PSNR ~37 dB vs ~53 dB do UASTC); o
 *   RDO + Zstd segura o tamanho (rock 1024²: 1,37 MB cru → 383 KB).
 *   Requer o host com BASISD_SUPPORT_KTX2_ZSTD=1.
 * - `uastc: false` — ETC1S (menor; ok pra textura sem gradiente suave).
 * - `rdoScalar` — força do RDO no UASTC (padrão 1.0; maior = menor/pior; 0 = sem RDO).
 * - `flipY` — grava as linhas de baixo para cima (a imagem solta que o jogo usa
 *   com `flipY = true`, SPEC-0755). Padrão `false` (os GLB já vêm na orientação do glTF).
 * - `basisuPath` — caminho do basisu nativo (padrão native/tools/basisu/).
 */
export async function encodeKtx2(
  imageBytes,
  { uastc = true, srgb = true, quality = DEFAULT_ETC1S_QUALITY, rdoScalar = 1.0, flipY = false, basisuPath = DEFAULT_BASISU_PATH } = {},
) {
  const plan = planEncode(imageBytes);
  const opts = { uastc, srgb, quality, rdoScalar, flipY };
  // Acima do teto só o nativo serve: a falha dele vai para quem chama (mantém o original).
  if (plan.encoder === 'native') {
    return encodeKtx2Native(imageBytes, plan.format, opts, { exePath: basisuPath });
  }
  // Abaixo do teto, o nativo também, quando existe (SPEC-0763): a saída é a mesma do WASM e ele roda fora da thread do
  // Node, o que deixa o cook encodar várias texturas ao mesmo tempo. O WASM fica de reserva para o exe ausente ou que não
  // roda (problema de instalação); a imagem que o nativo recusa o WASM também recusa (o mesmo leitor do basis).
  if (hasNativeEncoder(basisuPath)) {
    const encodeNative = () => encodeKtx2Native(imageBytes, plan.format, opts, { exePath: basisuPath });
    let probe = nativeProbe.get(basisuPath);
    if (!probe) {
      // A 1ª textura abaixo do teto passa SOZINHA pelo nativo, como sonda; as que chegam enquanto ela roda esperam a
      // resposta. Um exe que trava custa um timeout só (até 5 min), não um por tarefa do cook em paralelo.
      const first = encodeNative();
      probe = first.then(
        () => true,
        (err) => !NATIVE_INSTALL_FAILURES.has(err?.code), // a imagem recusada não diz nada da instalação
      );
      nativeProbe.set(basisuPath, probe);
      try {
        return await first;
      } catch (err) {
        if (!NATIVE_INSTALL_FAILURES.has(err?.code)) throw err;
        markNativeBroken(basisuPath, err);
      }
    } else if (await probe) {
      try {
        return await encodeNative();
      } catch (err) {
        if (!NATIVE_INSTALL_FAILURES.has(err?.code)) throw err;
        markNativeBroken(basisuPath, err);
      }
    }
  }
  return encodeWasm(imageBytes, plan, opts);
}

/** Falhas do nativo que são da instalação, não da imagem: abaixo do teto, a textura segue pelo WASM. */
const NATIVE_INSTALL_FAILURES = new Set([ERR_NATIVE_ENCODER_MISSING, ERR_NATIVE_ENCODER_FAILED]);
/**
 * Por exe nativo, neste processo: a promessa da sonda (`true` = o exe roda). Depois de uma falha de instalação vira
 * `false`, e abaixo do teto as texturas vão direto ao WASM (SPEC-0763).
 */
const nativeProbe = new Map();
/** O exe que já avisou que não roda (um aviso por exe e processo). */
const nativeWarned = new Set();

/** O exe que não roda uma vez (DLL, antivírus, timeout) não roda nas próximas: marca e avisa uma vez. */
function markNativeBroken(basisuPath, err) {
  nativeProbe.set(basisuPath, Promise.resolve(false));
  if (nativeWarned.has(basisuPath)) return;
  nativeWarned.add(basisuPath);
  console.warn(`[ktx2] basisu nativo não rodou (${err?.message ?? err}) — as texturas abaixo do teto seguem pelo WASM`);
}

/** Volta a sondar o nativo abaixo do teto (só para teste). */
export function resetNativeFallback() {
  nativeProbe.clear();
  nativeWarned.clear();
}

// CLI (só quando executado direto, não quando importado)
const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith('-')));
  const [input, output] = args.filter((a) => !a.startsWith('-'));
  if (!input || !output) {
    console.error('uso: node encode-ktx2.mjs <in.png|in.jpg> <out.ktx2> [--etc1s] [--linear] [-q N]');
    process.exit(1);
  }
  const qi = args.indexOf('-q');
  const quality = qi >= 0 ? Number(args[qi + 1]) : DEFAULT_ETC1S_QUALITY;
  const bytes = new Uint8Array(readFileSync(input));
  // Default = UASTC+RDO+Zstd (ADR-0119); --etc1s opta pelo formato antigo (menor).
  const ktx2 = await encodeKtx2(bytes, { uastc: !flags.has('--etc1s'), srgb: !flags.has('--linear'), quality });
  writeFileSync(output, ktx2);
  const pct = ((1 - ktx2.length / bytes.length) * 100).toFixed(0);
  console.log(`[ktx2] ${input} (${bytes.length}) → ${output} (${ktx2.length})  −${pct}%`);
}
