# SPEC 0761 - As subidas grandes da fila vão em lotes, e o host recicla a GPU a cada quadro

**Data:** 2026-11-28
**Status:** implementado
**Relacionado:** ADR-0762, ADR-0153, SPEC-0753

## Contexto

No export nativo do Port Hollow, ~1,77 GB do working set é memória de staging de upload do wgpu/driver: regiões
write-combined (12 blocos de 128 MB e 1 de 64 MB, o contador "GPU Shared"). Cada `queue.writeBuffer`,
`queue.writeTexture` e `copyExternalImageToTexture` copia os dados num staging do wgpu, que só volta ao alocador
quando a GPU termina a submissão que o consumiu. No carregamento, um quadro sobe ~1,5 GB de textura e malha antes do
primeiro `submit`, e o `gpu-allocator` abre um bloco de upload atrás do outro. Ele guarda os blocos depois: a marca
d'água do maior pico fica residente até o fim do processo.

Um protótipo mediu o mecanismo (n=1, Ato 2): WC 1600 → 1116/1216 MB, WS 4741 → 4189/4305 MB. Ele só cobria as
escritas de fila (as texturas); a malha, que sobe pelo `mappedAtCreation`, entrou depois (a medida está no fim).

## Decisão

### 1. O lote de subidas (`native/src/webgpu/upload_budget.{h,cpp}`)

`UploadBudget(batchBytes, minTrackedBytes = kMinTrackedUploadBytes)` é a conta pura do lote:

- `add(bytes) -> bool` soma só as subidas a partir de `kMinTrackedUploadBytes` (64 KiB: textura e malha; os
  uniformes de cada quadro não entram e não pagam espera). Quando a soma chega a `batchBytes`, zera e devolve `true`
  (hora de esvaziar). A soma atravessa quadros enquanto a GPU está atrás: no carregamento a CPU apresenta mais rápido
  do que a GPU termina as cópias, e o staging de vários quadros fica vivo junto;
- `onGpuIdle()` zera a soma sem esperar. O poll por quadro o chama quando a fila esvaziou (seção 3): o staging de tudo
  que foi somado já voltou ao alocador. Assim o streaming do jogo (por exemplo 1 MiB por quadro de `writeBuffer` de
  instâncias) não acumula até um lote nem paga uma espera bloqueante a cada ~64 quadros;
- `batchBytes == 0` desliga: `add` sempre devolve `false`;
- `flushes()` conta os esvaziamentos (para o log de depuração).

O padrão é `kUploadBatchBytes` = 64 MiB.

### 2. O esvaziamento (`native/src/webgpu/upload_throttle.cpp`)

`throttleUpload(gpu, bytes)` roda depois de cada `wgpuQueueWriteBuffer` e `wgpuQueueWriteTexture` (o
`queueWriteBuffer`, o `queueWriteTexture` e o `queueCopyExternalImageToTexture` dos bindings) e depois do unmap de um
buffer mapeado na criação (`unmapMappedAtCreation`, chamado pelo `bufferUnmap`). A malha do three sobe assim: todo
atributo de geometria é `createBuffer({ mappedAtCreation: true })` + `getMappedRange` + `unmap`. Sem `MAP_WRITE`, o
wgpu-core escreve num staging da mesma memória de upload, e a cópia do unmap só o consome no próximo submit, como uma
escrita de fila. O unmap entra no lote com o tamanho do buffer quando ele foi criado com `mappedAtCreation` e o uso
não tem `MAP_READ` nem `MAP_WRITE`. Com `MAP_WRITE` o mapeamento é o próprio buffer, e um `MAP_READ` pode ser readback
do `mapAsync`: os dois ficam fora.

O host guarda esse estado sozinho, sem perguntar ao wgpu. No wgpu-native v29.0.1.1, o `wgpuBufferGetMapState` é só
`unimplemented!()`: a primeira versão do PR chamava a função no unmap, e o jogo caía no boot com panic "not
implemented". Nenhuma release implementa a função (só o PR gfx-rs/wgpu-native#630, aberto; issue #400). O
`deviceCreateBuffer` anota no `MappedAtCreationRegistry` (`upload_budget.h`) o buffer e o tamanho do descriptor, o
`unmapMappedAtCreation` tira a anotação e desmapeia, e o finalize do buffer apaga a que sobrou (o endereço pode voltar
num buffer novo). O segundo unmap do mesmo buffer não está mais no registro e cai no unmap comum. Quando o lote pede, ele
faz `wgpuQueueSubmitForIndex(queue, 0, nullptr)` e `wgpuDevicePoll(device, true, &índice)`: o submit vazio leva as
escritas pendentes para a GPU, e o poll espera a GPU terminar e devolve o staging ao alocador antes do próximo lote.

A ordem continua a do WebGPU: as escritas de fila valem antes do próximo `submit`, e o submit vazio só as adianta. Um
encoder aberto não é afetado (nada dele foi submetido); o comando gravado antes da escrita e submetido depois vê a
escrita, como sem o lote. O custo é esperar a GPU a cada 64 MiB de subida grande: no carregamento, o boot fica um pouco
mais lento; no jogo, só um streaming que passe de 64 MiB paga uma espera de até um quadro de GPU.

### 3. O poll por quadro (`pollCompletedUploads`)

Depois do `wgpuSurfacePresent` (`captureThenPresent`, `surface.cpp`), o host chama
`wgpuDevicePoll(device, false, nullptr)`: não bloqueia, e recicla o que as submissões já concluídas soltaram. Sem ele,
o wgpu só recicla quando algum outro caminho faz poll. Quando o poll devolve `true` (fila vazia), o host chama o
`onGpuIdle()` do lote. A fila vazia só diz que o que foi **submetido** terminou: as escritas feitas depois do último
submit seguem no staging. Por isso o lote guarda a parte da soma ainda não submetida (`unsubmittedBytes`), o
`queueSubmit` do JS chama o `uploadsSubmitted()` depois do `wgpuQueueSubmit` (zera essa parte), e o `onGpuIdle()`
deixa na soma só o que não foi submetido. Os submits internos do host (sombra, bloom, supersample) não avisam o
lote: ele só zera menos e esvazia mais cedo, que é o lado seguro. Com o poll por quadro desligado, a soma só zera no
esvaziamento.

### 4. Variáveis de ambiente (para medir no mesmo build)

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `CORTEX_UPLOAD_BATCH_MB` | 64 | tamanho do lote em MiB; `0` desliga o lote; valor inválido fica no padrão |
| `CORTEX_POLL_EACH_FRAME` | ligado | `0` desliga o poll por quadro |
| `CORTEX_UPLOAD_LOG` | desligado | grava no `perf-log.txt` a contagem de lotes a cada 16 esvaziamentos |

A configuração que ficou valendo vai para o `perf-log.txt` no primeiro uso (`upload-batch: …`).

### 5. Divisão do `buffers.cpp` e do `commands.cpp`

O `buffers.cpp` passava de 500 linhas. A destruição adiada e a telemetria de VRAM (ADR-0153) saem para
`native/src/webgpu/deferred_destroy.cpp`, sem mudança de comportamento. O `commands.cpp` também passava de 500 linhas (o `queueSubmit`
avisa o lote): o render bundle sai para `render_bundles.cpp` e o compute pass para `compute_pass.cpp`, também sem
mudança de comportamento.

## Testes

- `native/tests/upload_budget_test.cpp`: o lote ignora as subidas pequenas, pede o esvaziamento ao passar do lote e
  zera, soma entre chamadas, zera com a fila vazia (1 MiB por quadro com submit nunca esvazia), mantém na soma o
  que não foi submetido (soma, poll ocioso, soma de novo esvazia) e atravessa quadros com a GPU atrás, desligado com 0, e a leitura das variáveis (`uploadBatchBytesFromEnv`,
  `pollEachFrameFromEnv`), e o registro dos buffers mapeados na criação (anota, tira uma vez, esquece no finalize,
  ignora o nulo).
- `tests/native/upload-budget.test.ts` (Vitest): os três bindings de subida chamam o `throttleUpload`, o unmap do
  buffer mapeado na criação entra no lote pelo registro (anotado no `deviceCreateBuffer`, esquecido no finalize antes
  do release), o poll zera o lote com a fila vazia, o present
  chama o `pollCompletedUploads`, e o teste nativo está no `CMakeLists.txt` e no runner.

- `tests/native/wgpu-unimplemented.test.ts` (Vitest): nenhum fonte de `native/src` e `native/tests` chama as 35
  funções que o `src/unimplemented.rs` do wgpu-native v29.0.1.1 deixa sem corpo (comentários não contam), e a versão
  da lista é a do `fetch-deps.ps1`. Trocar a versão reprova o teste até a lista ser refeita.

## Como medir

No mesmo export, compare `CORTEX_UPLOAD_BATCH_MB=0 CORTEX_POLL_EACH_FRAME=0` (o comportamento anterior) com o padrão,
e o lote em 32/128 MiB para a curva memória × tempo de boot.

## Medida (2026-11-28)

Export nativo do Port Hollow (main `beb5f9e4`, seed `seed-ato2`, 300 s, autopiloto), com esta engine, o mesmo
export nas duas variantes e rodadas intercaladas (n=3 de cada). "Desligado" é `CORTEX_UPLOAD_BATCH_MB=0
CORTEX_POLL_EACH_FRAME=0`. Mediana das amostras depois do carregamento, em MB:

| Rodada | WS ligado | WS desligado | private ligado | private desligado | GPU Shared ligado | GPU Shared desligado |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 3491 | 3992 | 6081 | 6590 | 1210 | 1722 |
| 2 | 3633 | 3887 | 6223 | 6487 | 1340 | 1594 |
| 3 | 3471 | 4014 | 6058 | 6615 | 1211 | 1725 |
| **Mediana** | **3491** | **3992** | **6081** | **6590** | **1211** | **1722** |

O lote corta ~500 MB do working set, e o corte é o do staging de upload (GPU Shared −511 MB). A VRAM não muda
(2546–2548 MB). O custo por quadro do jogo fica igual: JS mediano de 32,8 contra 32,5 ms, present ~1 ms e o poll por
quadro 0,04 ms. O fps do relatório (26,3 contra 28,4 na mediana) acompanha a cena que o autopiloto pegou (2,2–3,1 M
triângulos nas rodadas ligadas, 2,1 M nas desligadas), não o lote.
