# SPEC 0763 - O cook encoda pelo basisu nativo, várias texturas ao mesmo tempo

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** SPEC-0750 (cook de JPG e 4096²), ADR-0751 (basisu nativo acima do teto), SPEC-0755 (imagens soltas),
ADR-0119 (UASTC + RDO + Zstd), ADR-0764

## Contexto

O cook converte as texturas para KTX2 em série, uma por vez, e escolhe o encoder pelo teto de texels (ADR-0751):

- até 12.582.912 texels vai pelo **basis WASM**, que roda numa thread só;
- acima disso vai pelo **basisu nativo** (`native/tools/basisu/`).

Desde a SPEC-0755, o jogo manda converter também as imagens soltas. No Port Hollow são 354, o equivalente a ~174
imagens de 2048², e cada uma custa ~25 s no WASM. O export sem cache passou a levar mais de uma hora só nessa etapa.

Uma JPG de 2048² do terreno, com UASTC nível 1, RDO 1.0 e dicionário de 1024, medida em 2026-11-29 (12 núcleos):

| encoder | tempo | KTX2 |
|---|---|---|
| WASM (o caminho de hoje) | 24,3 s | 5.406.877 B |
| basisu nativo, RDO multithread (padrão do CLI) | 4,1 s | 5.406.904 B, decodifica diferente |
| basisu nativo, RDO numa thread (`-uastc_rdo_m`) | 9,3 s | 5.406.877 B, **idêntico byte a byte** |

O RDO multithread do CLI divide a imagem entre as threads, e a saída muda com o número de núcleos da máquina. Com o
RDO numa thread, a saída do nativo é a mesma do WASM. Foram conferidos o arquivo inteiro e o BC7 e o RGBA de todos os
níveis em quatro casos: a JPG de 2048² do terreno, a de perto de um NPC, uma pintura de 1024×512 e um PNG de 1024²
em sRGB e em linear.

No dado linear (sem RDO), os blocos já saíam iguais, e o arquivo diferia num byte só: a transfer function do DFD.
O WASM marcava **sRGB** também a textura linear (normal, metal-rugosidade, oclusão e a imagem solta com
`srgb: false`), porque o `setKTX2AndBasisSRGBTransferFunc` nunca era chamado. O nativo marca LINEAR pelo `-linear`. A
marca errada não chega na tela, porque o loader ignora o DFD e o slot do material decide o espaço de cor
(SPEC-0294).

## Decisão

### 1. O nativo encoda toda textura, quando existe

- O `encodeKtx2` (`native/scripts/encode-ktx2.mjs`) usa o basisu nativo sempre que o exe existe, também abaixo do
  teto.
- O WASM fica como reserva abaixo do teto, quando o exe não existe ou não roda: ausente, sem iniciar, DLL faltando
  ou timeout (`ERR_NATIVE_ENCODER_MISSING` e `ERR_NATIVE_ENCODER_FAILED`). Nesses casos a textura passa pelo WASM, e o
  export sai com o mesmo KTX2.
- A 1ª textura abaixo do teto passa **sozinha** pelo nativo, como sonda, e as que chegam enquanto ela roda esperam a
  resposta. Se a sonda falha na instalação, as outras vão direto ao WASM, e o cook avisa uma vez
  (`[ktx2] basisu nativo não rodou`). Uma falha de instalação mais tarde marca o exe do mesmo jeito. Sem isso, um exe
  travado (um antivírus que segura o processo) pagaria o timeout de 5 min em cada tarefa do pool, com um aviso por
  tarefa. Acima do teto, o nativo continua sendo tentado, como antes.
- A imagem que o nativo recusa (`ERR_ENCODE_FAILED`) não tenta o WASM: os dois usam o mesmo leitor do basis.
- O `planEncode` continua dizendo o encoder que o **teto** exige (`wasm` até 12.582.912 texels, `native` acima). Essa
  é a parte que entra na chave do cache das imagens soltas.

### 2. O RDO do nativo roda numa thread

O `basisuArgs` passa `-uastc_rdo_m` junto do RDO. A saída fica idêntica à do WASM e não depende da máquina, e por isso:

- o cache de hoje (`cook-v5` e a chave das imagens soltas) continua valendo: a versão do cook não sobe;
- dois exports, em máquinas diferentes ou com o encoder que estiver disponível, dão o mesmo pak.

Duas exceções, sem efeito na tela, ficam no cache de antes até a fonte mudar:

- a textura linear já cozida pelo WASM, marcada sRGB no DFD: a nova muda só nesse byte;
- a textura acima do teto (a de 4096² e o atlas de 8192×4096), que já passava pelo nativo com RDO multithread e
  dependia da máquina: a nova sai com o RDO numa thread.

A versão do cook não sobe por elas. O item antigo continua certo para o jogo: os blocos da textura linear são os
mesmos, e a marca que muda o loader não lê (SPEC-0294); a de acima do teto só muda pelo RDO, com a mesma qualidade.
Subir a versão custaria o export a frio inteiro para trocar bytes que não aparecem na tela. Quem quiser o cache todo no
formato novo apaga a pasta `.cortex-cache/ktx2` do jogo.

O encode do UASTC antes do RDO continua em várias threads.

O `encodeWasm` passa a chamar `setKTX2AndBasisSRGBTransferFunc(srgb)`: o WASM marca a textura linear como LINEAR, igual
ao nativo. O KTX2 linear que já está no cache, marcado sRGB, continua valendo, pelo mesmo motivo da SPEC-0294.

### 3. Várias texturas ao mesmo tempo

- O `cookAssets` processa os arquivos por um pool de `concurrency` tarefas. O padrão são os núcleos da máquina
  (`os.availableParallelism()`) até **8** (`DEFAULT_MAX_COOK_JOBS`): cada tarefa pode ter um GLB grande aberto e um
  processo do basisu, e acima disso o ganho de tempo é pequeno (a tabela abaixo). A variável de ambiente
  `CORTEX_COOK_JOBS=N` muda o número, também acima de 8 (no export, como a `CORTEX_NO_COOK`).
- As texturas mantidas de cada GLB contam à parte e somam no fim dele. A decisão de pôr o GLB no cache (não entra
  quando faltou o nativo, SPEC-0750) olha só as dele: com várias tarefas, a contagem geral muda no meio do encode.
- Cada arquivo é independente. As contagens (`stats`), o manifesto e o progresso são atualizados de forma síncrona
  entre os `await`, e o WASM bloqueia a thread do Node, então ele continua em série e só o nativo ganha.
- O manifesto `cooked-textures.json` sai com as chaves em ordem alfabética, para o pak não depender da ordem em que as
  tarefas terminam.
- Duas fontes iguais que caem juntas no mesmo item do cache podem ser encodadas duas vezes. As duas gravam o mesmo
  conteúdo.
- Os dois caches (GLB e imagem solta) gravam por um temporário com nome único (`<item>.<pid>.<n>.tmp`) e `rename`
  (`writeCacheFile`, `cook-textures.mjs`). No mesmo processo a cópia já não se cruzava, porque é síncrona. O rename
  protege o cache de um export morto no meio da cópia e de dois exports do mesmo jogo ao mesmo tempo: quem lê nunca vê
  um item pela metade. Se o rename falha, o temporário sai, o cook avisa e segue (o cache é só atalho).

16 texturas reais do Port Hollow (10 de perto de 2048² e 6 pinturas), pelo nativo com RDO numa thread:

| tarefas ao mesmo tempo | tempo |
|---|---|
| 1 | 80 s |
| 3 | 39 s |
| 6 | 26 s |
| 12 | 19 s |

Pelo WASM em série, as mesmas 16 levam ~180 s.

### 4. Conferência no Port Hollow (2026-11-29)

O cook a frio dos assets do jogo, com cache vazio e 12 tarefas (antes do teto de 8 do padrão), pelo mesmo caminho do
`export-game.mjs` (a lista `cookTextures` e o filtro de pacotes):

- 2095 arquivos em **12,5 min**: 351 GLB e 354 imagens soltas convertidos, o atlas de 8192×4096 incluído;
- nenhum timeout; as 46 texturas mantidas são as fora dos blocos 4×4 (`ERR_NOT_BLOCK_ALIGNED`), como antes;
- pelo WASM em série, só as imagens soltas levariam mais de 1 h (~174 imagens de 2048² a ~25 s cada).

O cache novo, comparado item a item com o que o WASM tinha gerado para as mesmas fontes (a mesma chave):

| resultado | itens |
|---|---|
| idêntico byte a byte | 356 |
| só a marca do DFD (2 sRGB → 1 LINEAR), de 1 a 10 bytes por GLB | 42 |
| textura acima do teto, que saía do RDO multithread | 8 |
| outra diferença | 0 |

## Testes

- `tests/native/encode-ktx2-jpg.test.ts`: o `basisuArgs` com RDO tem `-uastc_rdo_m`, e sem RDO não tem. O teste do
  temporário do nativo passa a olhar um tmp só dele (os outros arquivos de teste também encodam pelo nativo ao mesmo
  tempo, e falhava às vezes).
- `tests/native/encode-ktx2-route.test.ts` (novo), com o nativo simulado:
  - com o exe, a textura abaixo do teto vai para o nativo;
  - sem o exe, ou com ele falhando na instalação, ela vai para o WASM;
  - a recusa da imagem pelo nativo não tenta o WASM;
  - acima do teto, a falha do nativo não cai no WASM;
  - depois da 1ª falha de instalação, as próximas vão direto ao WASM, com um aviso só;
  - com 4 encodes ao mesmo tempo e o exe travado, o nativo é chamado uma vez e avisa uma vez; com a sonda certa, todas
    vão ao nativo.
- `tests/native/cook-concurrency.test.ts` (novo):
  - com encodes simulados que terminam fora de ordem e `concurrency` 4, o cozido, o cache, as contagens e o manifesto
    são os mesmos de `concurrency` 1, e nunca passam de 4 encodes ao mesmo tempo;
  - o manifesto sai com as chaves em ordem;
  - o nativo faltando num GLB não tira do cache o GLB que cozinhou junto;
  - `CORTEX_COOK_JOBS` manda quando é inteiro ≥ 1; sem ela, os núcleos até 8;
  - o `writeCacheFile` grava o item inteiro sem deixar temporário, e o rename que falha avisa e não lança.
- `tests/native/encode-ktx2-parity.test.ts` (novo), com os dois encoders de verdade: o nativo e o WASM dão o mesmo
  KTX2, byte a byte, para uma JPG em cor com RDO e um PNG linear sem RDO. Pula sem os dois.

## O que muda para quem usa

- O export sem cache fica de ~5 a ~10 vezes mais rápido na etapa do cook, conforme a máquina e quantas texturas
  passam pelo RDO.
- Quem não tem o `basisu.exe` continua pelo WASM, com o mesmo resultado e o tempo de antes.
- O cache existente continua valendo.
- O pico de memória do cook sobe: são até `concurrency` processos do basisu ao mesmo tempo. Para limitar, use
  `CORTEX_COOK_JOBS`.
