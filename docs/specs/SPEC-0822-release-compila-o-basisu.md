# SPEC 0822 - O build do Studio compila o basisu e falha sem ele

**Data:** 2026-12-12
**Status:** implementado

## Contexto

Desde a SPEC-0821, o cook do export **para** quando uma textura passa do teto do encoder WASM (12.582.912 texels) e
falta o basisu nativo (`native/tools/basisu/basisu.exe`, SPEC-0750). Antes, o export seguia com a textura crua.

O `electron-builder.json` já copia `native/tools/basisu/basisu.exe` para o instalador do Windows
(`win.extraResources`), mas os workflows que montam o Studio (`release.yml` e `build-ide.yml`) nunca compilavam o exe.
O `ensure-host-dirs.mjs` criava a pasta vazia e só avisava. O Studio instalado saía sem o basisu e, depois da
SPEC-0821, o export de um jogo com fonte de 4096² (o Port Hollow) para pedindo o basisu.

## Decisão

### 1. A action do host compila o basisu quando pedido

A action composta `.github/actions/build-native-host` ganha o input `build-basisu` (padrão `'false'`). Com `'true'`,
depois do `fetch-deps.ps1` (que baixa e confere o fonte pinado do basis_universal), ela roda
`native/scripts/build-basisu.ps1`, que grava `native/tools/basisu/basisu.exe` com o CRT estático.

O `release.yml` e o `build-ide.yml` passam `build-basisu: 'true'`. O job `native-host` do `pr.yml` não passa: ele não
monta o Studio, e o build do basisu só aumentaria o tempo de todo PR nativo.

O exe é compilado sempre que pedido (não vem do cache do `native/tools`): o cache é chaveado pelo `fetch-deps.ps1`, e
um exe de uma receita antiga do `build-basisu.ps1` passaria sem ser refeito.

### 2. O build do Studio no Windows falha sem o exe

A checagem sai do `ensure-host-dirs.mjs` para `native/scripts/native-encoder-check.mjs`
(`ensureNativeEncoder({ engineRoot, platform })`), chamada por ele antes do electron-builder:

| Situação | Resultado |
| --- | --- |
| `basisu.exe` presente | segue (`[hosts] native/tools/basisu: presente`) |
| ausente, build no Windows | **falha** o `electron:build` com o comando que compila o exe |
| ausente, build no macOS ou no Linux | cria a pasta vazia e segue: o instalador desses sistemas não leva o exe |

Não há flag que libere o Studio do Windows sem o basisu: um instalador assim exportaria até achar uma textura grande e
pararia no meio do cook.

### 3. O workflow confere o exe no pacote

Depois do `yarn electron:build`, no Windows, os dois workflows conferem
`dist-app/win-unpacked/resources/native/tools/basisu/basisu.exe`. Sem ele o job falha antes de publicar ou subir o
artefato.

### 4. Testes

`tests/native/native-encoder-check.test.ts`: com o exe, segue no Windows; sem ele, falha no Windows com o comando do
`build-basisu.ps1`; sem ele no Linux e no macOS, cria a pasta vazia e segue.

## Consequências

- O build do Studio no Windows fica alguns minutos mais longo (o basisu compila do zero em cada run).
- Um dev que roda `yarn electron:build` no Windows sem ter compilado o basisu agora vê o build falhar e precisa rodar
  `native/scripts/fetch-deps.ps1` e `native/scripts/build-basisu.ps1` uma vez.
- O `build-basisu.ps1` usa o vcvars do VS mais novo do runner e o clang-cl do LLVM pré-instalado; o exe não linka com o
  host, então não sofre a troca de toolset do TDR-0015.
