# ADR 0762 - O staging de upload do wgpu se limita pelo host, com lotes por bytes

**Data:** 2026-11-28
**Status:** aceito
**Relacionado:** SPEC-0761, ADR-0153

## Contexto

O staging de upload do wgpu-native (blocos write-combined do `gpu-allocator`) cresce até o maior pico de subidas entre
duas conclusões da GPU e não desce: no Port Hollow são ~1,77 GB residentes, a marca d'água do carregamento. O objetivo
da frente é cortar RAM sem reduzir textura nem decimar malha.

## Alternativas

1. **Não fazer nada.** O staging fica com a marca d'água do carregamento (~1,77 GB).
2. **Só o poll não bloqueante depois do boot.** Recicla o que já terminou, mas no carregamento um quadro sobe ~1,5 GB
   antes do primeiro submit: o pico acontece igual, e o alocador guarda os blocos.
3. **`MemoryHints` do wgpu-native com blocos menores.** Blocos menores sobram menos, mas o pico de bytes vivos é o
   mesmo, e o ajuste fino do tamanho do bloco exigiria um build próprio do wgpu-native (o pinado só expõe as dicas
   prontas), com o custo de manter um fork.
4. **Lote por bytes no host** *(escolhida)*: a cada 64 MiB de subida grande, submit vazio e espera a GPU; e um poll
   não bloqueante por quadro. O pico de staging vivo fica perto de um lote, sem tocar no wgpu-native.

## Decisão

A alternativa 4, com o lote ligado por padrão (`kUploadBatchBytes` = 64 MiB) e as variáveis de ambiente para medir e
desligar no mesmo build (SPEC-0761). Só as subidas a partir de 64 KiB contam, para os uniformes de cada quadro não
pagarem espera.

## Consequências

- O carregamento espera a GPU a cada lote: o boot fica um pouco mais lento (a medir junto com a RAM).
- No jogo, a soma zera a cada quadro em que a fila esvazia (o poll por quadro): só um streaming acima de 64 MiB com a
  GPU atrás paga uma espera de até um quadro de GPU.
- A malha do three (buffers mapeados na criação) conta no lote pelo unmap, junto com as escritas de fila. O host
  guarda quais buffers estão mapeados na criação, porque o `wgpuBufferGetMapState` do wgpu-native v29 dá panic "not
  implemented". Trocar a versão do wgpu-native não muda isso, mas a nova versão pode trazer a função.
- Os blocos já abertos continuam no alocador: o ganho é não abrir os blocos do pico, não devolvê-los.
- A semântica de ordem do WebGPU se mantém: as escritas de fila só são adiantadas para antes do próximo submit.
