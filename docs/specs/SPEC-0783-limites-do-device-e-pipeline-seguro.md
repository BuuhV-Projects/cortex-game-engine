# SPEC-0783 - Limites de binding do adapter e pipeline seguro no host (sem pânico)

**Data:** 2026-11-29
**Status:** aceito

## Contexto

No export do INFERNO o host caía com pânico do wgpu:

```
In wgpuDeviceCreatePipelineLayout
  Too many bindings of type UniformBuffers in Stage FRAGMENT, limit is 12, count was 13
In wgpuCommandEncoderFinish / In a set_pipeline command: RenderPipeline with '' label is invalid
```

O `DynamicLighting` do three (ligado por padrão no host, SPEC-0435) dá a cada material um uniform buffer por tipo de
luz: hemisfério + ponto + spot + cascatas/objeto/render somaram 13 no estágio de fragmento. O host pedia o device com os
limites **padrão** do WebGPU (nenhum `requiredLimits`, 12 uniform buffers por estágio) mesmo com o adapter suportando
mais. E um pipeline inválido não parava no erro: o three só marca `pipelineData.error` no `.then` do
`popErrorScope` (microtarefa), depois do primeiro `draw` do mesmo quadro — o encoder ficava inválido e o `submit`
derrubava o processo. É travamento: a correção entra sempre ligada.

## Decisão

### 1. O device pede os limites de binding que o adapter tem

`native/src/webgpu/device_limits.{h,cpp}`: `requiredBindingLimits(adapterLimits)` parte do `WGPU_LIMITS_INIT` (tudo
"indefinido" = padrão) e copia do adapter só as contagens de binding por estágio:
`maxUniformBuffersPerShaderStage`, `maxSampledTexturesPerShaderStage`, `maxSamplersPerShaderStage`,
`maxStorageBuffersPerShaderStage` e `maxStorageTexturesPerShaderStage`. Nunca abaixo do padrão da spec (um adapter
que reporte menos fica no padrão, como antes). O `acquireDevice` lê o adapter (`wgpuAdapterGetLimits`) e passa o
resultado em `requiredLimits`; o perf-log registra `device-limits: uniform/estágio=… texturas=… samplers=…`.
Os demais limites (tamanhos de buffer, alinhamentos) ficam no padrão: mudar o que o three consulta não é necessário.
O shim JS (`webgpu-extras.js`) segue reportando os padrões — o three não lê esses cinco campos.

### 2. Pipeline inválido vira um pipeline que não desenha

`native/src/webgpu/pipeline_fallback.{h,cpp}` + `error_scope_stack.{h,cpp}`:

- `createRenderPipeline` cria o pipeline dentro de um escopo de validação **do próprio host** (push/pop síncrono).
- Com erro, o pipeline inválido é solto e o host devolve um **pipeline seguro**: mesmo `primitive`, mesmos formatos de
  alvo (com `writeMask = 0`, sem blend), mesmo formato de profundidade (sem escrita, `always`) e mesmo `multisample`,
  **layout vazio**, vértice sem buffers que sai fora do clip e fragmento sem saída. Ele é compatível com qualquer
  passe em que o original entraria, aceita os bind groups e vertex buffers que o three liga (o layout vazio não
  valida nenhum) e não rasteriza nada. Vale para todos os caminhos de draw (render pass do three, `DrawBatch`,
  render bundles) porque a troca é na criação, não no draw.
- O erro engolido pelo escopo interno é **repassado** ao escopo que o JS abriu em volta (pilha de escopos do host:
  cada `pushErrorScope` empilha um slot; o erro interno é gravado no slot do topo; o `popErrorScope` do JS devolve o
  erro do wgpu ou, sem ele, o do slot). Assim o three marca `pipelineData.error` e deixa de desenhar o material — o
  material é **recusado** a partir do quadro seguinte e, no quadro da criação, desenha nada em vez de derrubar o host.
  Sem escopo aberto pelo JS (ex.: renderer próprio), o erro só vai para o `error_log.txt`.
- O perf-log/error-log registra `[pipeline seguro] <mensagem>` uma vez por falha.

### Teste

`native/tests/device_limits_test.cpp`: limites altos do adapter sobem; abaixo do padrão ficam no padrão; os demais
campos ficam indefinidos. `native/tests/error_scope_stack_test.cpp`: erro interno chega ao `pop` do escopo de fora,
não vaza para o escopo seguinte, e sem escopo aberto é descartado.

## Consequências

- Na placa do usuário (D3D12) o caso de 13 uniform buffers passa a criar o pipeline normal; acima do que o adapter
  suporta, o material some (com log) em vez de derrubar o jogo.
- Custo: um push/pop de escopo síncrono por pipeline criado (só na criação, não por quadro).
- O pipeline seguro esconde o objeto; quem diagnostica olha `[pipeline seguro]` no error_log.

## Medição

Export do INFERNO (`feat/m2-posto-jogavel` e8921e5) com a engine antes desta SPEC: o host cai no boot com
`thread caused non-unwinding panic` (13 × `Too many bindings of type UniformBuffers`). Depois: roda; o adapter
D3D12 da máquina de teste reporta `device-limits: uniform/estagio=1048576` e nenhum `[pipeline seguro]` foi preciso.
