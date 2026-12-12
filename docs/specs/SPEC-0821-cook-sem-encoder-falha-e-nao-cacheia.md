# SPEC 0821 - Sem o encoder basis, o export falha e o cook não cacheia

**Data:** 2026-12-12
**Status:** implementado

## Contexto

O cook do export (ADR-0108, `native/scripts/cook-assets.mjs`) grava cada GLB cozido no cache
`<jogo>/.cortex-cache/ktx2/`, pela chave `sha1(COOK_VERSION + bytes da fonte)`. Um export seguinte copia o GLB do
cache sem converter de novo.

Desde a SPEC-0750, o GLB não vai para o cache quando falta o basisu **nativo**: o problema é da instalação, e o export
seguinte, com o exe, tem que converter. A falta do encoder **WASM** (`native/tools/basis-encoder/basis_encoder.js` e
`.wasm`) ficou de fora. O `convertGlbTextures` (`ktx2-glb.mjs`) avisa uma vez (`[ktx2-glb] encoder basis ausente —
texturas seguem PNG`) e devolve 0, sem contar motivo. O cook então grava no cache o GLB com as texturas originais.

Num checkout sem o `native/tools` (uma worktree criada sem a junction dele), o export do Port Hollow cacheou centenas de
GLB crus. Os exports seguintes reaproveitaram esses GLB mesmo com o encoder de volta, e o jogo foi à GPU em RGBA8:
4583 MB de VRAM contra 2787 MB em BC7, e cerca de 5 GB de working set contra 3,3 GB. O único sinal era uma linha de
aviso no meio do log, e o export terminava "ok".

## Decisão

O cook segue um caminho só: toda textura acima do piso sai em KTX2, ou o export **para**. Falta de encoder nunca deixa
uma textura crua. Nada sai em PNG/JPG por falta de encoder, e nada vai para o cache sem conversão por esse motivo. O
único jeito de empacotar textura crua é o `CORTEX_NO_COOK=1`, de diagnóstico, que já existia.

### 1. O export confere o encoder WASM antes de compilar

O `export-game.mjs` chama `cookEncoderPreflight` (`native/scripts/cook-preflight.mjs`) logo depois de conferir o host:

| Situação | Resultado |
| --- | --- |
| `CORTEX_NO_COOK=1` | segue: o cook é pulado e os assets vão crus (diagnóstico) |
| encoder WASM presente | segue |
| encoder WASM ausente (`native/tools/basis-encoder/`) | **para** (saída 1): rode `node native/scripts/fetch-basis-encoder.mjs` |

Nenhum outro flag libera o export sem encoder.

O basisu nativo (`native/tools/basisu/basisu.exe`) não entra no preflight: ele só converte a fonte acima do teto do WASM
(SPEC-0750 §2), e um jogo sem fonte assim exporta sem ele. Quando uma fonte precisa dele e ele falta, o export para no
cook (§2) com `powershell -File native/scripts/build-basisu.ps1` na mensagem. O resultado é o mesmo: nenhuma textura sai
crua. Exigir o exe de todo jogo quebraria o export do Studio instalado, cujo release ainda não compila o basisu.

### 2. Erro de instalação no meio do cook para o export

Os motivos de instalação são `ERR_BASIS_ENCODER_MISSING` (encoder WASM ausente), `ERR_NATIVE_ENCODER_MISSING` (basisu
ausente) e `ERR_NATIVE_ENCODER_FAILED` (basisu que não roda: DLL, timeout, código de saída do Windows). Eles podem
aparecer mesmo depois do preflight (o exe que não roda, a pasta apagada no meio do export).

- O `convertGlbTextures` (`ktx2-glb.mjs`), na falta do encoder WASM, conta em `texKeptReasons` a textura e as que
  faltavam no GLB e acima do piso, e desiste do GLB.
- O cook (`cook-assets.mjs`), quando um GLB ou uma imagem solta da `cookTextures` (SPEC-0755) sai com um motivo de
  instalação, **não grava o resultado no cache** e lança um erro com `code: 'ERR_COOK_ENCODER_INSTALL'`, a mensagem do
  §1 e o arquivo. Nenhuma tarefa pega arquivo novo depois dele, e o cook espera as que estão no meio terminarem antes
  de lançar. Assim nada é gravado depois que o export sai.
- O `export-game.mjs` imprime a mensagem no stderr e sai com 1.

### 3. O que ainda segue sem converter, de propósito

Fica com o original, conta no resumo (`[export] cook: N textura(s) mantida(s) sem KTX2 {motivo: n}`) e o GLB vai para
o cache, porque é da textura, não da instalação. O próximo export daria o mesmo resultado:

| Motivo | Quando |
| --- | --- |
| abaixo do piso | menos de 64×64 texels (ou 16 KB sem dimensões legíveis): o KTX2 não compensa (SPEC-0750). Não conta como mantida |
| `ERR_NOT_BLOCK_ALIGNED` | dimensão fora dos blocos 4×4: o host monta o BC7 pelas dimensões e o WebGPU exige blocos inteiros |
| `ERR_IMAGE_FORMAT_UNKNOWN`, `ERR_IMAGE_DECODE` | o header não é PNG nem JPG, ou não decodifica |
| `ERR_ENCODE_FAILED` | o encoder rodou e recusou a imagem (JPG CMYK, formato incomum) |
| `outro` | erro sem código no encode de uma textura |

Um GLB que não abre (o `io.read` falha) é copiado como está, com o aviso `[cook] <arquivo>: falhou`, e não vai para o
cache: é o asset que está quebrado.

### 4. Testes

- `tests/native/cook-encoder-missing.test.ts`: sem o encoder WASM, o cook para com o comando e o arquivo, e o cache
  fica vazio; o `convertGlbTextures` conta as texturas que ficariam sem converter; a imagem solta sem o encoder também
  para o cook; com o encoder de volta, o mesmo GLB converte em vez de vir cru do cache; o preflight segue com o WASM e
  com `CORTEX_NO_COOK=1`, para sem o WASM (com o comando), e nenhum outro flag o libera.
- `tests/native/cook-native-missing.test.ts`: o basisu ausente (com o comando que o compila) e o que não roda param o
  cook sem cachear; a falha da
  própria textura (`ERR_ENCODE_FAILED`) segue, conta o motivo e cacheia.
- `tests/native/cook-concurrency.test.ts`: o basisu faltando num GLB para o cook, mas os GLB que cozinhavam junto
  terminam e vão para o cache.

## Consequências

- Um cache já envenenado por um export antigo sem o encoder **não se limpa sozinho**: a chave do cache não muda. Para
  limpar, apague `<jogo>/.cortex-cache/ktx2/`, ou suba o `COOK_VERSION` (o que reconverte todo jogo). Esta SPEC não
  sobe o `COOK_VERSION`: o próximo export do jogo afetado precisa apagar a pasta uma vez.
- O export de um checkout sem o `native/tools` (uma worktree sem a junction dele) ou de um Studio montado sem o encoder
  WASM para com a mensagem. O `ensure-host-dirs.mjs` deixa as pastas vazias quando o download ou o exe faltam, e o
  aviso dele diz quando o export desse Studio vai parar.
- Os workflows de release do Studio não compilam o `basisu.exe` (só baixam o encoder WASM). O Studio instalado exporta
  jogos sem fonte acima do teto do WASM, e para, pedindo o basisu, num jogo com fonte assim (o Port Hollow, com os NPCs
  de 4096²). Antes, esse jogo saía com as texturas grandes cruas.
