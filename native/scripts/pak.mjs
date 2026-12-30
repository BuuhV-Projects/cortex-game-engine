// Empacotador de assets ".pak" do CortexNative (ADR-0104).
//
// Junta uma pasta de assets num arquivo ÚNICO com índice + um XOR leve — pra o
// export não ficar com centenas de arquivos soltos que qualquer um abre. NÃO é
// criptografia de verdade (a chave vai no binário; a GPU vê o dado cru): é uma
// barreira contra extração casual, o padrão da indústria (Unity/Unreal packs).
// O host (native/src/shims/pak.cpp) lê deste formato — mantenha os dois em sync.
//
// Formato (little-endian):
//   [0]  magic "CXP1" (4 bytes)
//   [4]  indexOffset (u32) — início do índice
//   [8]  indexSize   (u32) — bytes do índice
//   [12] flags       (u32) — bit0 = XOR aplicado
//   [16] blob de dados (arquivos concatenados)
//   [indexOffset] índice: [count u32] então count× [pathLen u16][path utf8][offset u32][size u32]
// XOR: todo byte de 16..EOF é `raw ^ KEY[(pos-16) % KEY.length]` (header fica cru).
// Limite: 4 GB por pak/arquivo (offsets u32) — folgado pra um jogo.
import fs from 'node:fs';
import path from 'node:path';

const MAGIC = Buffer.from('CXP1', 'ascii');
// Chave do XOR — 32 bytes. DEVE bater com KEY em native/src/shims/pak.cpp.
export const PAK_KEY = Buffer.from('CortexNative-pak-scramble-key-v1', 'ascii');
const FLAG_SCRAMBLED = 1;
const HEADER = 16;
const MAX_OFFSET = 0xffffffff;

/** XOR in-place; `filePos` = posição absoluta de buf[0] no arquivo (>=16). */
function scramble(buf, filePos) {
  for (let i = 0; i < buf.length; i++) {
    buf[i] ^= PAK_KEY[(filePos + i - HEADER) % PAK_KEY.length];
  }
}

/** Lista recursiva de arquivos com a chave (path relativo, barras '/'). */
function walk(dir, prefix) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const key = prefix + entry.name;
    if (entry.isDirectory()) out.push(...walk(abs, key + '/'));
    else if (entry.isFile()) out.push({ key, abs });
  }
  return out;
}

/**
 * Empacota `srcDir` em `outFile`. `prefix` vai na frente das chaves (ex.:
 * 'assets/' → o jogo pede `assets/kit/bee.glb`). Devolve {files, bytes}.
 */
export function packDir(srcDir, outFile, prefix = '') {
  let offset = 0;
  // a própria saída pode estar dentro da pasta, de uma vez anterior
  const target = path.resolve(outFile);
  const files = walk(srcDir, prefix).filter((f) => path.resolve(f.abs) !== target);
  const index = files.map((f) => {
    const entry = { ...f, offset, size: fs.statSync(f.abs).size };
    offset += entry.size;
    return entry;
  });

  const indexBuf = encodeIndex(index, offset);
  const indexOffset = HEADER + offset;
  const bytes = indexOffset + indexBuf.length;

  const header = Buffer.alloc(HEADER);
  MAGIC.copy(header, 0);
  header.writeUInt32LE(indexOffset, 4);
  header.writeUInt32LE(indexBuf.length, 8);
  header.writeUInt32LE(FLAG_SCRAMBLED, 12);

  // Um arquivo por vez (SPEC-0839): o Node não grava mais de 2 GB numa escrita só.
  const out = fs.openSync(outFile, 'w');
  try {
    fs.writeFileSync(out, header);
    for (const e of index) {
      const data = fs.readFileSync(e.abs);
      if (data.length !== e.size) throw new Error(`[pak] ${e.key} mudou de tamanho durante o empacotamento`);
      scramble(data, HEADER + e.offset);
      fs.writeFileSync(out, data);
    }
    scramble(indexBuf, indexOffset);
    fs.writeFileSync(out, indexBuf);
  } finally {
    fs.closeSync(out);
  }
  return { files: index.length, bytes };
}

/** Índice binário; recusa o que não cabe nos offsets u32, que sairiam corrompidos em silêncio. */
function encodeIndex(index, dataBytes) {
  const parts = [];
  const count = Buffer.alloc(4);
  count.writeUInt32LE(index.length, 0);
  parts.push(count);
  if (HEADER + dataBytes > MAX_OFFSET) {
    throw new Error(`[pak] ${(dataBytes / 1e9).toFixed(2)} GB de assets: o formato vai até ${(MAX_OFFSET / 1e9).toFixed(2)} GB (SPEC-0839)`);
  }
  for (const e of index) {
    const key = Buffer.from(e.key, 'utf8');
    const pathLen = Buffer.alloc(2);
    pathLen.writeUInt16LE(key.length, 0);
    const nums = Buffer.alloc(8);
    nums.writeUInt32LE(e.offset, 0);
    nums.writeUInt32LE(e.size, 4);
    parts.push(pathLen, key, nums);
  }
  return Buffer.concat(parts);
}
