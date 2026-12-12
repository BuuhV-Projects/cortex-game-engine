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

### 1. Sem o encoder WASM, o GLB não vai para o cache

Quando o encode de uma textura falha com `ERR_BASIS_ENCODER_MISSING`, o `convertGlbTextures` conta em
`stats.texKeptReasons[ERR_BASIS_ENCODER_MISSING]` essa textura e as que faltavam no GLB e acima do piso de conversão.
Depois, como hoje, desiste do GLB (avisa uma vez por processo).

O cook trata o motivo como a falta do basisu nativo: `ERR_BASIS_ENCODER_MISSING`, `ERR_NATIVE_ENCODER_MISSING` e
`ERR_NATIVE_ENCODER_FAILED` são problemas de instalação, e um GLB com qualquer um deles não entra no cache. O resumo do
export (`[export] cook: N textura(s) mantida(s) sem KTX2 {...}`) passa a mostrar esse motivo.

As imagens soltas da `cookTextures` (SPEC-0755) já não iam para o cache na falha: só o encode bem-sucedido grava.

### 2. O export para antes do cook se o encoder faltar

O `export-game.mjs` confere o encoder WASM (`hasEncoder()`) antes de cozinhar, pela função `cookEncoderPreflight`
(`native/scripts/cook-preflight.mjs`):

| Situação | Resultado |
| --- | --- |
| `CORTEX_NO_COOK=1` | segue: o cook é pulado e o encoder não importa |
| encoder presente | segue |
| encoder ausente e `CORTEX_ALLOW_MISSING_ENCODER=1` | segue com aviso: as texturas vão em PNG/JPG, e nada entra no cache |
| encoder ausente | **falha** (código de saída 1) com a mensagem de erro e o comando que o instala (`node native/scripts/fetch-basis-encoder.mjs`) |

O Studio instalado leva o encoder (`electron-builder.json`), e o CI baixa o encoder antes dos testes. Quem exporta de
um checkout sem ele vê o erro na hora, e não um jogo que gasta mais VRAM.

O basisu nativo continua opcional: só converte a fonte acima do teto do WASM (SPEC-0750 §2). A falta dele mantém essas
texturas, avisa e não cacheia o GLB, como antes.

### 3. Testes

`tests/native/cook-encoder-missing.test.ts`:

- sem o encoder WASM, o cook conta as texturas mantidas com `ERR_BASIS_ENCODER_MISSING` e o cache fica vazio;
- com o encoder de volta, o mesmo GLB converte (nenhum GLB cru foi reaproveitado do cache);
- o `cookEncoderPreflight` segue com o encoder, segue com `CORTEX_NO_COOK=1`, segue com aviso com
  `CORTEX_ALLOW_MISSING_ENCODER=1` e falha sem nenhum deles.

## Consequências

- Um cache já envenenado por um export antigo sem o encoder **não se limpa sozinho**: a chave do cache não muda. Para
  limpar, apague `<jogo>/.cortex-cache/ktx2/`, ou suba o `COOK_VERSION` (o que reconverte todo jogo). Esta SPEC não
  sobe o `COOK_VERSION`: o próximo export do jogo afetado precisa apagar a pasta uma vez.
- Exportar sem o encoder agora pede o flag explícito `CORTEX_ALLOW_MISSING_ENCODER=1`. Vale também para um Studio
  montado sem o encoder (o `ensure-host-dirs.mjs` deixa a pasta vazia quando o download falha): o export dele falha
  com a mensagem, em vez de sair sem KTX2.
- Sem o encoder, cada export converte de novo cada GLB (nada cacheado). É o custo de não gravar um resultado errado.
