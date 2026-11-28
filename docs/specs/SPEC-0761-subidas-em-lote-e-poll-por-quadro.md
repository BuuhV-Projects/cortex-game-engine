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

Um protótipo mediu o mecanismo (n=1, Ato 2): WC 1600 → 1116/1216 MB, WS 4741 → 4189/4305 MB.

## Decisão

### 1. O lote de subidas (`native/src/webgpu/upload_budget.{h,cpp}`)

`UploadBudget(batchBytes, minTrackedBytes = kMinTrackedUploadBytes)` é a conta pura do lote:

- `add(bytes) -> bool` soma só as subidas a partir de `kMinTrackedUploadBytes` (64 KiB: textura e malha; os
  uniformes de cada quadro não entram e não pagam espera). Quando a soma chega a `batchBytes`, zera e devolve `true`
  (hora de esvaziar). A soma atravessa quadros: no carregamento a CPU apresenta mais rápido do que a GPU termina as
  cópias, e o staging de vários quadros fica vivo junto;
- `batchBytes == 0` desliga: `add` sempre devolve `false`;
- `flushes()` conta os esvaziamentos (para o log de depuração).

O padrão é `kUploadBatchBytes` = 64 MiB.

### 2. O esvaziamento (`native/src/webgpu/upload_throttle.cpp`)

`throttleUpload(gpu, bytes)` roda depois de cada `wgpuQueueWriteBuffer` e `wgpuQueueWriteTexture` (o
`queueWriteBuffer`, o `queueWriteTexture` e o `queueCopyExternalImageToTexture` dos bindings). Quando o lote pede, ele
faz `wgpuQueueSubmitForIndex(queue, 0, nullptr)` e `wgpuDevicePoll(device, true, &índice)`: o submit vazio leva as
escritas pendentes para a GPU, e o poll espera a GPU terminar e devolve o staging ao alocador antes do próximo lote.

A ordem continua a do WebGPU: as escritas de fila valem antes do próximo `submit`, e o submit vazio só as adianta. Um
encoder aberto não é afetado (nada dele foi submetido); o comando gravado antes da escrita e submetido depois vê a
escrita, como sem o lote. O custo é esperar a GPU a cada 64 MiB de subida grande: no carregamento, o boot fica um pouco
mais lento; no jogo, só um streaming que passe de 64 MiB paga uma espera de até um quadro de GPU.

### 3. O poll por quadro (`pollCompletedUploads`)

Depois do `wgpuSurfacePresent` (`captureThenPresent`, `surface.cpp`), o host chama
`wgpuDevicePoll(device, false, nullptr)`: não bloqueia, e recicla o que as submissões já concluídas soltaram. Sem ele,
o wgpu só recicla quando algum outro caminho faz poll.

### 4. Variáveis de ambiente (para medir no mesmo build)

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `CORTEX_UPLOAD_BATCH_MB` | 64 | tamanho do lote em MiB; `0` desliga o lote; valor inválido fica no padrão |
| `CORTEX_POLL_EACH_FRAME` | ligado | `0` desliga o poll por quadro |
| `CORTEX_UPLOAD_LOG` | desligado | grava no `perf-log.txt` a contagem de lotes a cada 16 esvaziamentos |

A configuração que ficou valendo vai para o `perf-log.txt` no primeiro uso (`upload-batch: …`).

### 5. Divisão do `buffers.cpp`

O `buffers.cpp` passava de 500 linhas. A destruição adiada e a telemetria de VRAM (ADR-0153) saem para
`native/src/webgpu/deferred_destroy.cpp`, sem mudança de comportamento.

## Testes

- `native/tests/upload_budget_test.cpp`: o lote ignora as subidas pequenas, pede o esvaziamento ao passar do lote e
  zera, soma entre chamadas, desligado com 0, e a leitura das variáveis (`uploadBatchBytesFromEnv`,
  `pollEachFrameFromEnv`).
- `tests/native/upload-budget.test.ts` (Vitest): os três bindings de subida chamam o `throttleUpload`, o present chama
  o `pollCompletedUploads`, e o teste nativo está no `CMakeLists.txt` e no runner.

## Como medir

No mesmo export, compare `CORTEX_UPLOAD_BATCH_MB=0 CORTEX_POLL_EACH_FRAME=0` (o comportamento anterior) com o padrão,
e o lote em 32/128 MiB para a curva memória × tempo de boot.
