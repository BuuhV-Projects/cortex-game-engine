# CortexNative — arquitetura do host nativo

> **Fonte de verdade viva** do host nativo (`native/`). Leia a seção relevante
> ANTES de mexer; ATUALIZE na mesma mudança quando alterar fluxo, módulo ou
> descobrir armadilha nova. Manutenção é **AI-first**: este doc existe pra uma
> sessão de IA (ou um humano novo) pegar qualquer parte sem arqueologia.
>
> Contexto de produto: `docs/prds/0004-cortex-native-port-console-xbox.md`.
> Decisões de stack: `docs/adrs/0100-cortex-native-stack-do-host-m0.md`.

## O que é

Runtime nativo que executa o JavaScript do jogo **sem browser**:
Hermes (JS) + wgpu-native (WebGPU→D3D12) + SDL3. O JS enxerga a mesma API do
browser (`navigator.gpu`, `requestAnimationFrame`, timers) — é isso que vai
permitir rodar o Three.js WebGPURenderer sem fork. Alvo final: Xbox via GDK;
no PC, futuro export "nativo premium" (Tauri continua o caminho leve).

## Fluxo de um frame

```
main.cpp (loop)
 ├─ pollEvents            core/app_window   quit? resize? (reconfigura surface)
 ├─ runTimers             shims/timers      setTimeout/setImmediate vencidos
 ├─ drainMicrotasks       core/js_runtime   continuações de Promise/async
 ├─ runAnimationFrames    shims/animation_frame  callbacks de rAF (o JS grava
 │                                          e submete comandos WebGPU aqui)
 ├─ drainMicrotasks
 └─ splashPending()?      webgpu/splash     nos ~1,45s iniciais a splash da engine
    ├─ sim: splashFrame                     é a ÚNICA a apresentar (ADR-0109) —
    │                                       o frame do jogo é DESCARTADO.
    └─ não: presentIfAcquired  webgpu/surface  present + release da textura, se o
                                            JS chamou getCurrentTexture(). Com
                                            SSAA: blit downscale offscreen→swap.
```

Com SSAA ligado (padrão), o JS não desenha na swapchain: `getCurrentTexture`
devolve a textura **offscreen** (nativo × `renderScale`) e o `presentIfAcquired`
adquire a swapchain real, faz o blit downscale (webgpu/supersample) e apresenta.

No boot: `main` cria janela+surface (D3D12), cria `JsRuntime`, registra shims
e bindings, injeta globais pré-boot (`__cortexSearch`,
`__cortexWidth/Height/PixelRatio` e `__cortexLocale` — idioma do SO via
`SDL_GetPreferredLocales`, que o shim espelha em `navigator.language` pro i18n,
SPEC-0124), executa `boot.hbc` (bytecode) e drena microtasks — o `async main()`
do JS roda aí (pede adapter/device, cria pipeline, registra o 1º rAF).

**Ela CORTA, não desvanece** (ADR-0218): a splash só avança quando o loop roda, e
durante a carga o JS fica segundos sem devolver o controle (operações síncronas
longas — merge estático, trimesh do Rapier). Congelar no meio de um fade parece
travamento; congelar com a marca inteira na tela parece intencional. Por isso
`kFadeOutMs = 0`. Depois do corte quem desenha é a tela do jogo, que é estática.

**A splash não pode rodar antes disso**: o `WGPUDevice` só nasce quando o JS
pede (`navigator.gpu`), então `splashFrame` espera o device aparecer e só aí
começa a contar seus ~1,9 s — cobrindo justamente a carga do jogo. Enquanto ela
está no ar é a **única a apresentar**, e o frame do jogo é descartado. Apresentar
os dois no mesmo vsync faz o jogo vazar entre os frames e a splash piscar.
Ver ADR-0109.

## Mapa de módulos (quem faz o quê)

| Caminho | Responsabilidade |
|---|---|
| `native/src/main.cpp` | Composition root: liga módulos e roda o loop. Não contém lógica. |
| `native/src/core/host_gpu.h` | Estado gráfico compartilhado (instance, surface, device, config, textura do frame). Structs, sem comportamento. |
| `native/src/core/app_window.*` | SDL3: janela, instância WebGPU (D3D12 forçado), surface, eventos (quit/resize). |
| `native/src/core/dx12_compiler.*` | Escolhe o compilador de shader do D3D12 (SPEC-0731): DXC quando o `dxcompiler.dll` ao lado do exe **carrega** (`LoadLibraryEx` + `DxcCreateInstance`), FXC quando não ou com `CORTEX_DX12_COMPILER=fxc`. Carrega antes de escolher porque o wgpu não volta sozinho para o FXC: com o DXC pedido e a DLL inválida, a instância fica sem backend e o erro só aparece como "sem adapter". O log do host diz qual entrou. |
| `native/src/core/game_config.*` | Identidade do jogo lida do `cortex.json` ao lado do exe (ADR-0126): `loadGameConfig(baseDir, fallbackSlug)` → `{ id, name }`. `id` = slug estável → **pasta de saves** (não é o nome do exe, que no export é fixo `launcher.exe`); `name` = exibição → **título da janela** (`SDL_SetWindowTitle`). Extrator mínimo de campo string do JSON plano (sem lib JSON). Fallback pro basename quando o campo falta. |
| `native/src/core/js_runtime.*` | Ciclo de vida do Hermes **UPSTREAM** (facebook/hermes via `hermes_embed`, ADR-0122 — o fork MS/`jsr_*` foi aposentado: ~4× mais lento), `print()`, boot `.hbc`→fallback `.js`, drain de microtasks, global `__cortexGC()` (coleta sob demanda no teardown de fase — ADR-0153). ⚠️ `JsRuntime::HandleScope`: TODO acesso NAPI vindo do NATIVO exige scope aberto (o loop abre 1/frame; boot tem o seu) — sem isso o GC corrompe na marcação. |
| `native/src/core/crash_handler.*` | `SetUnhandledExceptionFilter` + DbgHelp: segfault imprime **backtrace simbolizado** no stderr (com PDB dá arquivo:linha) em vez de exit mudo. Foi o que caçou o bug do handle-scope. |
| `native/src/core/hermes_embed.*` | ÚNICO tradutor que inclui headers do VM do Hermes: API C mínima (create runtime/env, run bytecode/script, drain jobs). Compilado num alvo que herda as flags EXATAS do build do Hermes (`hermesNapi_obj`) — headers do VM com defines diferentes quebram ABI em silêncio. O Hermes builda como SUBPROJETO (`third_party/hermes-upstream/src`, commit pinado pelo fetch-deps) e é ESTÁTICO no exe (sem hermes.dll). Teto do heap `kMaxHeapBytes` = 3,75 GB (ADR-0663; 2 GB em `b567615b`, 1 GB no ADR-0278, 512 MB no ADR-0153; o tipo é de 32 bits) e ocupação-alvo `kOccupancyTarget` = 0,7 (ADR-0689: no padrão 0,5, com ~2 GB externos o alvo da coleta velha colava no teto e o processo fechava), os dois em `native/src/core/gc_policy.h`, com teste de host. Memória externa perto do teto põe o coletor em coleta completa contínua: o perf-trace grava `heap.externalMB` (SPEC-0664) — conta a memória EXTERNA (ArrayBuffers): estouro aparece como `HermesGC: OOM ... external = N` no `error_log.txt`. |
| `native/src/shims/perf_trace.*` | `__cortexPerfTrace(linha)` → acrescenta uma linha JSONL em `perf-trace.jsonl` (SPEC-0198), com o arquivo aberto na sessão e `fflush` por linha (SPEC-0334: abrir/fechar por linha era ~0,3 ms da amostra). O **registro é o gate**: só acontece com métricas ativas (`game.debug`/dev-run/`CORTEX_VRAM_LOG`), e a engine testa a existência da função antes de coletar — sem métricas, custo zero no frame. Quem amostra é o `PerfTrace` do engine (fps, ms por seção, draws/tris, câmera e nós visíveis). |
| `native/src/webgpu/pass_timing.*` + `pass_timing_stats.h` | **Tempo de GPU por timestamp** (SPEC-0254, corrigido na SPEC-0334), com `CORTEX_FRAME_TIMING`. Cada `beginRenderPass` pede `nextPassTimestampWrites(origem)` (`j` three, `s` sombra C++, `b` bloom, `c` clear do SSAA, `p` blit); o blit final resolve e copia **só os slots usados no quadro** (os demais guardam timestamps velhos — já inventaram "64 passes/quadro") e o `mapAsync` volta no bombeio pós-present. A cada 300 quadros: `pass-timing` (ranking por posição) e `gpu-work` (soma dos passes por quadro, med/p95/max, e ms/quadro por origem). `gpu-work` NÃO inclui cópias/`writeBuffer` nem espera de fila — essa está na fase `present` do `frame-timing`. Agregação pura em `pass_timing_stats.h`, testada no `cortex_host_tests`. **O `gpu-latency` (SPEC-0253) foi removido**: o callback de "GPU terminou" só dispara num ponto de manutenção do wgpu na thread do JS, então media quando o host notava (~½ quadro), não a GPU; uma thread de `wgpuDevicePoll` dispararia callbacks do JS fora da thread do Hermes. |
| `native/src/shims/perf_stats.*` | `__cortexPerfStats()` → CPU % do processo, working set MB e VRAM MB (DXGI) — alimenta o `DebugHud` do engine no export `--debug`. |
| `native/src/core/gdk.*` | App model do Microsoft GDK (M3): `initGameRuntime`/`shutdownGameRuntime` (XGameRuntime). **No-op** sem `-DCORTEX_GDK`; com o flag, linka `xgameruntime.lib` e inicializa o runtime do GDK. Base p/ XUser/XGameSave/suspend-resume e alvos de console. O `main.cpp` injeta **`__cortexPlatform`** (`"xbox"` com o flag, senão `"pc"`) pré-boot — os jogos dimensionam custo por alvo (ex.: teste4 baixa o shadow map do CSM 4096²→2048² no console, Series S). |
| `native/src/core/relaunch.*` | Reinício pedido pelo jogo (SPEC-0717): `requestRelaunch` (marcado pelo `__cortexRestart`) e `relaunchIfRequested`, chamado no FIM do `main`, depois de todo o teardown (nunca duas janelas nem disputa de GPU/áudio): `CreateProcessW` do próprio exe com a mesma linha de comando e o ambiente herdado. `relaunchSupported()` = Windows sem GDK. |
| `native/src/core/steam.*` | Integração Steamworks (release PC/Steam): `initSteam` (relaunch-via-Steam + `SteamAPI_Init`) / `runSteamCallbacks` (por frame) / `shutdownSteam`. **No-op** sem `-DCORTEX_STEAM`; com o flag, linka `steam_api64`. Base p/ overlay/conquistas/cloud. Irmão do `gdk.*` (Steam no PC ↔ GDK no console, mesma arquitetura). |
| `native/src/core/steam_cloud.*` | **Steam Cloud** (SPEC-0743, ADR-0744): ler, gravar e apagar arquivos pelo `ISteamRemoteStorage` (cache da Steam em `userdata/<conta>/<appid>/remote/`, sobe ao fechar o jogo). Nome filtrado como o `__cortexWriteBaseFile` (sem caminho nem `..`). Publicado ao JS como `__cortexSteamCloud*` pelo `shims/steam_api.cpp`. **No-op** sem `-DCORTEX_STEAM`. |
| `native/src/napi/napi_util.*` | Helpers Node-API genéricos (namespace `njs`): propriedades, wrap/unwrap de handles, chamadas JS com log de exceção. Zero dependência de WebGPU/SDL. |
| `native/src/scene/scene_mirror.*` | **Espelho da cena em C++** (SPEC-0233/0234): a hierarquia em memória LINEAR (pai antes de filho), composição da matriz de mundo e culling por frustum — as duas fases que em JS custavam 8,5 ms/frame. O JS descreve a cena UMA vez (`build`) e por frame só escreve, num buffer compartilhado, a linha dos nós que MUDARAM (SPEC-0322: transform sujo por gancho nos vetores/callbacks do `three`, flags do quadro por varredura em rodízio de 8 quadros) — o estado dos outros fica guardado aqui por índice, e só quem recebeu linha (ou tem pai que recebeu) recompõe a matriz — **linha igual não propaga** (SPEC-0678): o sujo que veio do sync (`kDirtyFromSync`) recompõe a local num rascunho e, se ela não mudou, o pai não mudou e o mundo guardado é pai × local (o `updateWorldMatrix` do JS escreve na fatia do mundo), o slot fica limpo (sem recompor a subárvore nem entrar em `changed_`); o sujo forçado do `build`/append segue recompondo sempre; as matrizes de mundo vivem aqui e o `three` as lê **sem cópia** (`matrixWorld.elements` aponta pra memória nativa). Guarda também, por nó, a autoria que o render precisa: `flags` ({@link NodeFlag}, 16 bits: castShadow autorado / isento do culling angular / frustumCulled / desenhável, mais os motivos de recusa do gate — skinned, instanced, material em array, recorte alfa, positionNode), `geometryId` (vínculo com o `GeometryRegistry`) e a esfera LOCAL da geometria. O que o `three` REAVALIA por frame (`object.visible`, `material.visible` e o **lado da face do passe de sombra** — `ShadowSide`, dois bits) não fica nas flags: viaja num campo de bits do buffer de sincronização (`SyncFlag`), porque uma foto do `build` envelhece em silêncio. **A cena CRESCE, mas por capacidade reservada** (SPEC-0245, E6): o `build` faz `reserve` com folga (`kMirrorSpareNodes`) em todos os vetores ANTES do `resize`, e `appendBatch` põe uma subárvore nova sem realocar — os `subarray` já entregues ao JS seguem válidos e só o nó novo é apontado. `removeSubtree` tira o nó e os descendentes virando **lápide no lugar** (índice de ninguém muda; o slot volta a ser usado por um append futuro, com a regra de que o slot tem de vir DEPOIS do pai). ⚠️ **Estouro de capacidade recusa, nunca realoca**: realocar deixaria todo `matrixWorld.elements` já entregue sobre memória liberada, e erro nessa fronteira aparece como artefato visual, não como exceção. Quem descobre a mutação é o lado JS, por evento `childadded`/`childremoved` — ver `src/core/NativeSceneMirror.ts` (a árvore e o passe de sombra) e `src/core/sceneMirror/` (layout, ganchos, ponte e estado por slot — divisão da SPEC-0678). Os ganchos de `quaternion`/`rotation` só sujam quando o quaternion muda (o `three` dispara o callback com valor igual, ex. `rotation.order = 'YXZ'` do `Object3DSyncSystem`), e a varredura pula nó oculto (a troca de geometria dele é conferida quando o `visible` volta a `true`) e nó sem `material` que não é `Group`. ⚠️ **Pose de mundo no meio do quadro** (SPEC-0340): com `matrixWorldAutoUpdate = false` o `updateWorldMatrix` do `three` vira no-op e devolvia a matriz do render ANTERIOR (luzes do carro um quadro atrás); o espelho instala por nó um `updateWorldMatrix` que calcula em JS direto na fatia nativa. A travessia em massa (`updateMatrixWorld`) segue desligada. |
| `native/src/scene/shadow_caster_enumerator.*` | **Quem projeta sombra neste frame** (SPEC-0245, M6). Reproduz os filtros do `three` NA ORDEM dele: visibilidade herdada (pai invisível poda a subárvore), malha desenhável, `castShadow` AUTORADO, culling angular da SPEC-0197 e frustum da ortho da cascata. Não desenha nada e não toca em GPU — por isso roda no alvo PURO `cortex_host_tests`. Validado contra os draws reais do `three` (por uma sonda de `renderObject`, já removida): com a cena parada, 2.632/2.632 amostras idênticas. |
| `native/src/scene/main_pass_culler.*` | **Projeção do passe PRINCIPAL** (SPEC-0332, etapa (a) do ADR-0330). Reproduz o `_projectObject` do `three` sobre o espelho numa passada linear: visibilidade herdada, frustum pela esfera da geometria (raio × maior escala), `z` de ordenação (linha z da view-projection, sem dividir por w), pass-through de luz e do `Sprite`, corte do `JsCull` (instanciado/skinned/batched) pela esfera do OBJETO quando o slot tem uma (`main_pass_slots.*`, SPEC-0686; sem esfera, pass-through), máscara de camadas da câmera (6º argumento de `cull`, sem podar filhos, como o `three`), e RECUSA (`-1` + índice) quando alcança `LOD`/`ClippingGroup`/`BundleGroup`/`Group` com `renderOrder`. Estado por quadro em `SceneMirror::mainFrameFlags` (`frustumCulled` cru, recusa). No `cull` aceito, cada candidato leva a versão da matriz de mundo (`world_versions.*`, SPEC-0682): foto por slot comparada com a memória que o `three` lê, contador global; o shim a devolve no 5º argumento opcional de `project` e publica `worldVersions = true`. |
| `native/src/render/draw_batch.*` | **Lote de desenhos diretos** (SPEC-0333 b.2). Parte PURA: `RecipeStore` (receitas por id estável, slot reaproveitado) e `replay` — emite uma sequência de desenhos atrás de `DrawEmitter`, setando tudo no 1º (estado do encoder é desconhecido na entrada: o `three` mexeu nele) e depois só o que muda entre receitas. |
| `native/src/shims/draw_batch_shim.*` | Ponte `__cortexDrawBatch`: `record(pipeline, grupos[], vertexBuffers[], index, index32)` → id (a receita faz `AddRef` dos handles — o GC do JS não a invalida), `release(id)`, `flush(passEncoder, Int32Array, n)` → uma travessia por sequência contígua de desenhos diretos. Conta nos mesmos contadores `napi_stats` do caminho JS; o `setBindGroup` do replay vai por `bumpSetBindGroupReplay()`, que soma no total e em `setBindGroupReplay` (SPEC-0688). |
| `native/src/scene/sphere_math.h` | Matemática de esfera do `three` (`getMaxScaleOnAxis`, `applyMatrix4` afim, `intersectsSphere`) compartilhada pelo enumerador de sombra e pelo culler do passe principal. |
| `native/src/scene/main_pass_slots.*` | Estado por slot do culler do passe principal (SPEC-0686): máscara de camadas (padrão `kAllLayers`) e, para o `JsCull`, a esfera de corte (a do OBJETO) e o centro de profundidade (o da esfera da geometria, o `z` do `three`). Arrays de tamanho fixo pela capacidade do espelho; `reset` volta tudo ao pass-through. |
| `native/src/shims/main_pass_shim.*` | Ponte `__cortexMainPass` (SPEC-0332): `project(planos f64[24], viewProj f64[16], indices i32, z f64, versions?, cameraLayers?)` → quantos candidatos (`-1` recusa, `-2` args, `-3` saída pequena); a máscara da câmera é lida como int64 e reduzida a 32 bits (aceita o `-1` do `enableAll` e o 2^31). `setBounds(i, cx, cy, cz, r)` quando a geometria do nó muda; `setLayers(i, mask)`, `setObjectSphere(i, …)`, `clearObjectSphere(i)` e `resetSlots()` (SPEC-0686), publicados pelas capacidades `layerMask` e `objectSpheres`. Lê o espelho por `builtSceneMirror()` — sem estado de cena próprio. |
| `native/src/scene/shadow_pass_gate.*` | **Quando o passe nativo NÃO pode assumir** (SPEC-0245, E3 do M6). Recebe o espelho, a lista de casters e os dois fatos que só o JS enxerga (nós da cena, tipo do shadow map) e devolve aceito/recusado com o motivo e a contagem por motivo. Recusar devolve o passe ao `three` e tudo segue como hoje — é o princípio do M1, **recusar em vez de aproximar**, e a assimetria justifica: aceitar por engano é sombra errada na imagem; recusar por engano é só não ganhar os milissegundos do marco. Motivos: divergência de nós cena×espelho, VSM, `InstancedMesh` **sem as matrizes de instância no host** (com elas é aceito — SPEC-0289), material em array, `alphaTest`/`alphaMap` **sem o recorte no host** (com ele é aceito — SPEC-0642), geometria ausente do registro e **lado da face não reproduzível** (`side` fora da tabela do `three`, ou materiais do mesmo nó discordando), mais `posicao-nao-float32x3` (SPEC-0690, no FIM do enum). ⚠️ **Caster skinado não recusa mais** (SPEC-0690, ADR-0691): é excluído da lista que segue para o desenho e contado em `excludedCasters` — recusar por ele derrubava a cascata 0 sempre, porque o player está nela. ⚠️ **Deslocamento de vértice sem suporte também não recusa mais** (SPEC-0810, ADR-0809): `positionNode` qualquer, vento sem parâmetros no host e água sem parâmetros (ou instanciada / com recorte) saem da lista do mesmo jeito — um rio com `positionNode` derrubava as 3 cascatas do INFERNO para o JS (75 → 12 fps). O motivo `position-node` fica no enum com contagem 0. O veredito traz também o **primeiro nó ofensor** (`firstOffender`), que o JS traduz em nome/tipo/estado da geometria no log — foi o que provou a causa do `geometria-ausente` com streaming (SPEC-0289). Também PURO — a consulta ao `GeometryRegistry` (que arrasta `webgpu.h`) entra por ponteiro de função, e por isso cada condição é exercitada no `cortex_host_tests`. |
| `native/src/render/instance_buffer_store.*` | **Matrizes de instância dos `InstancedMesh` casters** em `GPUBuffer` do HOST (SPEC-0289). Não dá para emprestar o buffer do `three`: ele sobe `instanceMatrix` como uniform buffer até o limite do dispositivo e como atributo intercalado acima (`InstanceNode._createInstanceMatrixNode`) — o tipo do buffer depende do tamanho do lote. O JS (`NativeSceneMirror`) manda `instanceMatrix.array` por `setInstances` SÓ quando `version` ou `count` mudam; o store cresce o buffer quando falta capacidade e o libera quando o nó sai do espelho (`removeNode` limpa os slots que viraram lápide — o próximo dono do slot não herda instâncias). ⚠️ O enumerador NÃO corta `InstancedMesh` pela esfera (a do nó é a da geometria-base na origem do lote; cortar por ela apagava a sombra da vegetação — medido) — o JS não marca `frustumCulled` nele, e a cascata recorta o resto. |
| `native/src/render/alpha_clip_store.*` + `shims/shadow_alpha_clip_shim.*` + `render/shadow_pass_shaders.h` | **Recorte alfa no passe de sombra nativo** (SPEC-0642). O `three` recorta a sombra de material com `alphaTest` por `map.a` no UV transformado por `map.matrix` (descarta `a <= alphaTest`); o host reproduz com uma variante de pipeline COM fragmento (sem alvo de cor) que amostra o `map` e descarta. O JS (`src/render/ShadowAlphaClipSync.ts`) manda por `__cortexShadowAlphaClip.set(no, GPUTexture, GPUBuffer do uv, passo, deslocamento, alphaTest, wrapS, wrapT, uvMatrix)` só quando algo muda; o store guarda textura/UV EMPRESTADOS do `three` e é dono da view, dos samplers (linear + mip linear, por wrap) e do bind group do grupo 1. Limpo no `build` e no `removeNode`, como as instâncias. O uniforme por caster passou a ocupar o slot inteiro (256 B: 3 mat4 + `uvTransform` mat3 + `alphaTest`). ⚠️ Só registra o que dá para reproduzir sem TSL: `map` no canal 0, UV `Float32`×2, sem `alphaMap`/`colorNode`/`castShadowNode`/máscaras; o resto segue recusando por `recorte-alfa`. Textura com camadas ou formato não filtrável é recusada no `set` (a view `2d-array` contra o layout `2d` abortaria o processo no wgpu). |
| `native/src/render/shadow_pass.*` + `shadow_pass_pipeline.*` + `shadow_math.h` | **O passe de sombra depth-only em C++** (a criação de cada pipeline, com a chave `ShadowPipelineKey`, mora em `shadow_pass_pipeline.*`; o `shadow_pass.cpp` guarda o cache e desenha) (SPEC-0245, E5 do M6) — o caminho PADRÃO do host desde o E8. Desenha os casters enumerados direto na `ShadowDepthTexture` da cascata, no lugar do passe que o `three` faz em JS. Três decisões que não se adivinha: **sem attachment de cor** (nem estágio de fragmento — um fragmento que não escreve nada custaria uma invocação por pixel), **`cullMode` POR CASTER**, derivado do `side` do material (o `three` inverte o lado da face no passe de sombra: `_shadowSide` mapeia `FrontSide → BackSide`, `BackSide → FrontSide`, `DoubleSide → DoubleSide`; com `Back` fixo a profundidade de um caster `FrontSide` sairia da face errada e daria acne/peter-panning, e com `Front` fixo a folhagem `DoubleSide` perde a auto-sombra — premissa 4 da SPEC-0246). Os itens são agrupados por `(cull, passo de vértice)` e há um pipeline por par; `shadowCullMode` ainda reproduz o `flipSided` do `three` (escala espelhada, `determinant() < 0`, troca o sentido da face) e o alvo vem por **identidade do objeto** que o JS entrega, **reaquirido por frame** — nunca por dimensão, que é o que custou dois dias no M5. A matriz `viewProj × model` é composta em **double** (`shadow_math.h`, PURO e testado no harness) e só o resultado vira `float`: degradar antes devolve as bandas da SPEC-0234. Desenha também **`InstancedMesh`** (SPEC-0289): variante de pipeline com a matriz da instância como atributo por instância (`stepMode = Instance`, 4 × `vec4f`, coluna-maior como o `instanceMatrix`), `MVP × instância × posição`. Serve também o **mapa único do sol** do renderer nativo (R1.3, SPEC-0545: `src/render/native/shadow/NativeSunShadowPass.ts`), com `minRatio = 0` e nós não medidos. ⚠️ Para o mapa do sol, o JS manda `[viewProj, P, V]` (48 doubles) e o shader multiplica em float na ordem do `three` (`clip = P·((V·M)·p)`, `shadowCasterMatrices`). Com o MVP em double, as bordas de casters finos mudavam de texel e a paridade com o mapa do `three` caía (até 6/255). Com 16 doubles, o CSM segue no MVP em double. Desliga com `?semPasseDeSombraNativo=1`. Diagnóstico: `CORTEX_SHADOW_PASS_LOG=1` imprime as primeiras chamadas com alvo, formato e casters. ⚠️ Com ele ativo, `shadow.autoUpdate = false` por cascata e o `three` para de desenhar a sombra — e de chamar `shadowMap.setSize`. Medido no kart-racer: −2,85 ms de `cpu.render` e 63 → 75 fps (remedido depois do `side`: −4,75 ms, 51 → 66 fps, numa máquina mais carregada). **Status por cascata (SPEC-0690):** lista vazia LIMPA o alvo (`kClearedEmpty`; sem isso a sombra do quadro anterior ficava no mapa), caster sem geometria ou pipeline é `kNotReady` e NADA é submetido (nem limpo, nem desenhado pela metade), descarte no shim é `kSkipped`. A decisão é pura (`shadow_pass_status.h`: `classifyShadowPass`, `planShadowPass`, `assignShadowSlots`) e testada no harness. Os uniformes da cascata vão numa `wgpuQueueWriteBuffer` só (`shadow_pass_uniforms.h`): uma por caster custava ~1 ms de CPU por cascata. ⚠️ **Posse dos buffers (ADR-0692):** o `GeometryRegistry` e a `AlphaClipTable` fazem `wgpuBufferAddRef` do que guardam e `Release` ao sobrescrever, apagar e limpar — com o NativeRenderer os buffers são do store nativo (soltos pelo GC), não do backend do `three`, e um handle cru virava use-after-free. |
| `native/src/shims/scene_mirror_shim.*` | Ponte `__cortexSceneMirror`: `build` (cena inteira, 21 floats por nó), `worldMatrices`/`syncBuffer` (`ArrayBuffer` EXTERNO, sem cópia), `update` (a ÚNICA travessia de ponte por frame), `appendNodes`/`removeNode` (a cena que muda depois do `install`: a subárvore inteira numa chamada só, com o pai dos nós de dentro codificado por posição no lote) e `drawShadowPass` (enumera + gate + DESENHA numa travessia só, hoje em `scene_mirror_shadow_shim.cpp`; o `viewProj` atravessa em `Float64Array`, nunca `Float32Array`, e as contagens do gate voltam num `Float64Array` que o JS já tem, em vez de alocar um objeto por frame). ⚠️ **Layout congelado do vetor de saída** (SPEC-0690): os 10 slots de motivo do início não mudam (`kGateOutReasonSlots`/`GATE_OUT_REASON_SLOTS`); depois vêm recusados, total, ofensor, `skipped`, `excluded`, `status` (o código de `ShadowPassStatus` **+ 1**: 0 é host antigo ou vetor zerado) e a contagem de `posicao-nao-float32x3`. Motivo novo do gate ganha slot NO FIM, nunca no meio. |
| `native/src/shims/timers.*` | `setTimeout`/`clearTimeout`/`setImmediate`. O Hermes agenda async/await via `setImmediate` — obrigatório. |
| `native/src/shims/animation_frame.*` | `requestAnimationFrame` (uma geração de callbacks por frame; JS re-registra). |
| `native/src/shims/input.*` | Eventos SDL→JS (keydown/keyup/pointer via `__cortexDispatchInput`) + Gamepad API (`__cortexInput.getGamepads`, layout standard W3C sobre SDL_Gamepad). **Vibração** (SPEC-0824): `__cortexInput.rumble(index, strong, weak, ms)` sobre `SDL_RumbleGamepad`; perder o foco para tudo. **Pointer lock** (SPEC-0285): `__cortexInput.setPointerLock(on)` liga/desliga o modo relativo do SDL3 (`SDL_SetWindowRelativeMouseMode`) — `xrel/yrel` seguem virando `movementX/Y` no `pointermove`. Foco perdido vira `blur` no JS (o SDL3 religaria o modo relativo sozinho na volta do foco; o browser não religa). |
| `native/src/shims/files.*` | `__cortexReadFile` (fetch lê daqui). Tenta o `assets.pak` (via pak.*) e cai pro arquivo solto no disco (dev). Leitura de assets + `__cortexWriteBaseFile` (SPEC-0124): escrita de TEXTO na raiz da pasta do jogo, nome sanitizado (sem `/ \ : ..`) — caso de uso: `config.ini` do GameConfig. Pode falhar em pasta read-only (retorna false; o JS trata). |
| `native/src/shims/user_storage.*` | `__cortexReadUserFile`/`__cortexWriteUserFile` — persistência GRAVÁVEL do usuário; serve o shim de `localStorage` (SPEC-0106). Resolve a pasta de save: com `-DCORTEX_GDK` tenta **XGameSave** (`XUser` + `XGameSaveFilesGetFolderWithUi`, por-usuário + sync na nuvem) quando há usuário assinado + SCID (`CORTEX_SCID`); senão cai pro arquivo `SDL_GetPrefPath(<id>, "saves")` — onde `<id>` vem do `cortex.json` (game_config, ADR-0126), **não** do nome do exe (fixo `launcher.exe`). É file I/O comum na pasta resolvida. |
| `native/src/shims/pak.*` | Leitor do container `assets.pak` (ADR-0104): parse header+índice, lê slice (posição de 64 bits, SPEC-0839) + desembaralha (XOR). Sem NAPI: testado em `native/tests/pak_test.cpp`. Formato em sync com `native/scripts/pak.mjs`. |
| `native/src/shims/image_decode.*` | `__cortexDecodeImage` (stb_image → RGBA8) pro createImageBitmap. A implementação do stb_image mora em `stb_image_impl.cpp` (única TU com `STB_IMAGE_IMPLEMENTATION`, compartilhada com o inflate). |
| `native/src/shims/inflate.*` + `decompression.*` | **`DecompressionStream`** (ADR-0650 / SPEC-0651): `__cortexInflate(bytes, 'deflate'\|'deflate-raw'\|'gzip')` → `ArrayBuffer` ou `null`. Núcleo PURO em `inflate.*` (inflate do stb_image; cabeçalho gzip lido à mão + conferência do `ISIZE`; Adler-32/CRC-32 não são conferidos), testado no `cortex_host_tests`; `decompression.*` só copia para o `ArrayBuffer` (fonte `inflate` no `perf_arraybuffer`). O stream é JS (`js/src/shims/streams.js`). `CompressionStream` NÃO existe (o stb não tem deflate). |
| `native/src/shims/io_pool.*` | Pool de workers (2–4 threads) com Promise fechada na thread JS (M-perf-3, PRD-0005). API genérica `submitIoJob(env, label, work, settle)`: `work` roda no worker **sem NAPI**, `settle` roda no `drainIoCompletions` (1×/frame no `runFrame`) e resolve/rejeita. Clientes: `__cortexReadFileAsync` e `__cortexTranscodeKtx2Async` (SPEC-0287). `shutdownIoPool()` faz join antes do teardown do Hermes. |
| `native/src/shims/ktx2.*` + `ktx2_transcode.*` | `__cortexTranscodeKtx2` (síncrono, thread JS) e `__cortexTranscodeKtx2Async` (worker do `io_pool`, Promise; reject se falhar — SPEC-0287): basis_universal → **BC7 com todos os mips** (SPEC-0155), fallback RGBA8 mip 0. O transcode puro (sem NAPI, `std::call_once` na init do basis, um `ktx2_transcoder` por chamada) mora em `ktx2_transcode.*`; `ktx2.cpp` só copia a entrada e cria os `ArrayBuffer`s na thread JS (fonte `ktx2` no `perf_arraybuffer`). A engine usa o async quando existe (`loadKtx2Native`) — o transcode de 2048² (~60 ms) saiu do frame. Lib em `third_party/basisu/` (só `transcoder/`, pinada) + `third_party/zstd/` (zstddeclib single-file do próprio basis) — o build liga `BASISD_SUPPORT_KTX2_ZSTD=1` porque o cook gera **UASTC+RDO+Zstd** pra cor (ADR-0119; ETC1S bandava os atlas de gradiente dos kits). |
| `native/src/shims/quit.*` | `__cortexQuit()` (SPEC-0120): encerramento pedido pelo JOGO — empurra `SDL_EVENT_QUIT` na fila, o loop encerra pelo MESMO teardown do fechar-janela. O dom-lite mapeia `window.close()` pra cá. `__cortexRestart()` (SPEC-0717, só PC Windows sem GDK) faz o mesmo e marca o relançamento (`core/relaunch.*`). |
| `native/src/shims/rapier.*` | Ponte C ABI do crate rapier-native → `__rapierNative` (funções achatadas, f64). |
| `native/src/shims/raycast_shim.*` + `native/src/physics/raycast/` | Ponte `__cortexRaycast` (ADR-0346 / SPEC-0347): raycast de colisão da câmera e do personagem. `addGeometry` copia as posições (atributo comum ou intercalado) e monta uma BVH própria (`triangle_bvh.*`, mediana do eixo mais longo, folha ≤ 4); `addInstances`/`setInstances` guardam as matrizes de `InstancedMesh` (`instance_set.*`, esferas em mundo em cache); `first` recebe as candidatas de UM raio (id, lado da face, instâncias, `matrixWorld.elements` = a fatia do espelho, sem cópia) e devolve o 1º acerto (`raycast_world.*`). Ao lado da `TriangleBvh`, as duas sob a interface `RaycastShape` (`raycast_shape.h`), fica o `HeightGrid` (`height_grid.*`, SPEC-0759 / ADR-0760): `addGrid(pos, passo, deslocamento, colunas, linhas)` guarda só o X de cada coluna, o Z de cada linha e um Y por vértice (sem os 9 floats por triângulo nem a árvore) e o raio anda célula a célula por DDA nas fronteiras reais, testando os dois triângulos da célula na ordem do `gridIndex` (folga `kGridEdgeSlack` na borda para o vizinho). O `nativeRaycast.ts` só chama o `addGrid` para geometria com `userData.cortexHeightGrid`; se o host não tem `addGrid` ou recusa o buffer (X diferente numa coluna, Z numa linha), devolve `null` e a geometria vai pela `addGeometry` (BVH). O teste do triângulo (`ray_triangle.h`) é porte literal do `Ray.intersectTriangle` do `three`. Tokens são `napi_wrap`: o finalizador apaga a geometria do host quando a JS é coletada. Paridade travada pelo golden `native/tests/raycast_golden.h` (gerado pelo Vitest com `CORTEX_WRITE_RAYCAST_GOLDEN=1`; mudou o `firstHit` JS → regenere e porte pro C++). |
| `native/src/shims/audio.*` | `__cortexAudio`: decode (`audio_decode.cpp`: miniaudio + `stb_vorbis` → WAV/MP3/FLAC/OGG; ⚠️ sem o header do stb_vorbis ANTES do `MINIAUDIO_IMPLEMENTATION` todo `.ogg` volta `null`, SPEC-0700) + playback (`audio_voices.cpp`, SPEC-0730: **um dispositivo lógico só**, aberto no 1º `play` e fechado no shutdown, e um `SDL_AudioStream` por voz ligado com `SDL_BindAudioStream`; loop/gain, `play(…, rate, offsetSeconds)`, `setRate` ao vivo); `updateAudio()` por frame recolhe a voz sem laço quando a fila zera. ⚠️ Voz sem laço leva `SDL_FlushAudioStream` logo depois do PCM: sem ele, o reamostrador (tom ≠ 1 ou taxa ≠ a do dispositivo) segura o fim e a fila nunca zera — a voz vazava, e com o antigo `SDL_OpenAudioDeviceStream` por voz vazava um dispositivo lógico junto (o crash de áudio do i7). ⚠️ Não volte a abrir um dispositivo por voz. Os eventos de dispositivo de áudio vão para o log (`[audio] …`). O lado JS é `native/js/src/shims/webaudio-lite.js`: ⚠️ o `THREE.Audio.play()` chama `start()` ANTES de `connect()` — a voz nativa só nasce com a fonte iniciada E ligada (SPEC-0341), senão toca com ganho 1 e fora dos `GainNode` (ignora `setVolume`). ⚠️ O ganho de cada voz é o produto da **cadeia inteira** (fonte → ganho do som → … → mestre), recomposto quando qualquer elo muda (SPEC-0607); antes, mudar o mestre dava a toda voz só o ganho dele e apagava o volume próprio. Cada `GainNode` guarda as fontes vivas (`__sources`), que saem no `stop()` ou pelo fim previsto (`duration / playbackRate`), porque a voz de disparo único termina no host sem avisar o JS. O `PannerNode` atenua pela distância ao ouvinte (`setPosition` de panner e ouvinte; modelos inverse/linear/exponential como mais um elo da cadeia; o contexto guarda só os panners com voz viva) e o `playbackRate` chega ao host ao vivo (SPEC-0700); pan estéreo/cone ainda não (o host só tem ganho por voz). O offset do `start()` vai ao host; ⚠️ `onended` é assíncrono (microtask), senão o `THREE.Audio.pause()` zera o progresso. `loopStart`/`loopEnd`/`detune` ainda são ignorados. `AudioContext.suspend()`/`resume()` (pausa do jogo) mandam ganho 0 a toda voz viva (`__voiced` do contexto) e devolvem o da cadeia; voz que nasce suspensa nasce muda. ⚠️ É mudo, não congelado: o host não pausa voz e o `currentTime` segue (SPEC-0701). O `Audio`/`HTMLAudioElement` (rádio do carro do DDD 61) é `native/js/src/shims/html-audio.js` (SPEC-0392): fetch + decode inteiro no `play()`, `ended` por tempo, PCM liberado ao trocar o `src`; `pause()` guarda a posição (relógio) e `play()` retoma dali; `currentTime` coerente (SPEC-0700). Global faltando no prelude = `ReferenceError` no boot, sem quadro e sem trace. |
| `native/src/shims/text_raster.*` | `__cortexRasterText(texto, px, origem?)` (stb_truetype + Roboto pinada) → bitmap RGBA branco pro RendererUiBackend (ADR-0102) e pro canvas 2D. `origem` (`ui`/`canvas`) só alimenta a telemetria `text-vivo` do perf-log: rasters AINDA VIVOS por origem, descontados no finalizador do ArrayBuffer (`napi_add_finalizer`). `CORTEX_TEXT_LOG=1` imprime cada raster (origem, px, texto) no stdout (SPEC-0321). A conta da máscara é pura em `text_coverage.*` (`rasterTextCoverage`, testada no `cortex_host_tests`): a letra que passa da borda é recortada, nunca descartada, e a folga (1 px à esquerda, 2 px na largura) é contrato com o `canvas2d/text.js` (SPEC-0836). |
| `src/ui/runtime/` (ENGINE) | UI de runtime ADR-0102: UiLayer/widgets/layout + DomUiBackend e RendererUiBackend. `uiFont.ts` embute a Roboto Medium (woff2, @font-face) pro DOM = mesma fonte do raster nativo (ADR-0103). Painel `fill` acompanha o viewport a cada frame (UiLayer). **DOM-lite com nomes do HTML5 (ADR-0123)**: `background` aceita `linear-gradient(180deg\|90deg,…)` e cores com alpha (`uiColor.ts` decompõe pro shader — THREE.Color não tem alpha), `boxShadow` duro (`"0 Npx 0 cor"`, segunda malha), `borderRadius`/`textAlign`, borda constante em botão, imagem clipada pelo raio (SDF) e tags `<div>/<span>/<img>` no template. Ordem de pintura por widget = `order*4` (sombra<caixa<imagem<texto). |
| `native/src/core/gc_stats.*` | Totais do coletor do Hermes (SPEC-0264), alimentados pelo callback de analytics do `GCConfig` em `hermes_embed.cpp` e lidos pelo JS em `__cortexGcStats()`. Atômicos: o Hades coleta numa thread própria. O mesmo objeto leva `allocatedMB` (`totalAllocatedBytes` do heap, lido na hora em `hermes_embed.cpp`) — Δ entre leituras = alocação do JS (SPEC-0357). `__cortexAllocatedBytes()` (`js_runtime.cpp`) devolve o mesmo total em bytes, como número solto: a leitura não aloca e o `World` mede a alocação por sistema (SPEC-0688). |
| `native/rapier-native/` | Crate Rust (cdylib): Rapier de verdade com C ABI mínima espelhando o que o engine usa. O `src/` é dividido por responsabilidade (cada arquivo ≤ 500 linhas): `lib.rs` (World, handles, `rn_world_*`), `body.rs`, `collider.rs` (forma, trimesh, `rn_collider_heightfield` da SPEC-0759, grupos), `vehicle.rs`, `query.rs` (raycast e pares de contato) e `tests.rs`; os `#[no_mangle]` dos submódulos saem na DLL com o mesmo nome. Compila contra `patched/rapier3d` (0.22.0 + 2 correções de desempenho, `[patch.crates-io]`, ADR-0336): broad-phase não reordena sub-região sem trabalho e cinemático parado não reposiciona collider — o passo deixou de custar O(corpos parados). Atualizar o Rapier = reaplicar ou confirmar no upstream; instrumento `bench_idle_city`. `rn_body_set`: a translação é o código `0` e o braço padrão não faz nada (SPEC-0660). Antes, o padrão era `set_translation`, e o `16` = `sleep` (SPEC-0655) numa DLL velha levava todo carro que dormia para a origem (os estacionados do DDD 00 sumiam só no export). Host, shim e DLL saem do mesmo build: o export recusa binário velho. |
| `native/src/webgpu/bindings.h` | API pública do módulo: `registerBindings`, `presentIfAcquired`. Fora do módulo, só inclua este. |
| `native/src/webgpu/internal.h` | Contratos entre os .cpp do módulo (callbacks repartidos). |
| `native/src/webgpu/navigator.cpp` | `navigator.gpu` (requestAdapter, formato preferido) + dono do `gpuState()`. Registra o binding global `__cortexUiLayer(textureOrNull)` (ADR-0105): o JS entrega a textura da RT da UI pro host compor em gama. Com `?nativeUi=1` (R2.1, SPEC-0616) a RT vem do `NativeUiRenderer` (`src/render/native/ui/`), não do `three`: mesma `rgba16float` premultiplicada, sem mudança no host. O desenho da camada (os dois caminhos) é `src/render/UiLayerRender.ts`: no caminho do `three` o clear vai no passe do render (`autoClear` só durante ele), sem o `clear()` avulso que era um passe + `queue.submit` a mais por quadro, e o desenho todo é a seção `uiLayer` dentro da fatia `ui` (SPEC-0679). ⚠️ A fatia `ui` NÃO contém espera de GPU: `queue.submit` não bloqueia, `__cortexUiLayer` só guarda o handle, e o `wgpuSurfaceGetCurrentTexture` (vsync) roda no present, depois do quadro JS. |
| `native/src/webgpu/device.cpp` | Aquisição do device, composição do objeto JS `device`, error scopes (push/popErrorScope). O device pede ao adapter as **contagens de binding por estágio** (`device_limits.*`, SPEC-0783: uniform buffers, texturas, samplers, storage), nunca abaixo do padrão da spec; o perf-log registra `device-limits: …`. O shim JS (`webgpu-extras.js`) segue reportando os padrões ao three. |
| `native/src/webgpu/pipeline.cpp` | Shader modules (WGSL) e render pipelines — sub-parsers por sub-estado (vertex/fragment/primitive/depth/multisample/layout). A criação passa por `createRenderPipelineOrSafe` (`pipeline_fallback.*`, SPEC-0783). |
| `native/src/webgpu/pipeline_fallback.*` + `error_scope_stack.*` | **Pipeline inválido não derruba o host** (SPEC-0783). O `createRenderPipeline` roda num escopo de validação PRÓPRIO; com erro, devolve um **pipeline seguro** (mesmo primitive, formatos de alvo com `writeMask = 0`, profundidade sem escrita, mesmas amostras, layout vazio, vértice fora do clip): compatível com o mesmo passe e com qualquer bind group/vertex buffer, não desenha nada. O erro engolido é repassado ao escopo de validação que o JS abriu (`ErrorScopeStack`, PURO e testado no harness) — o three marca `pipelineData.error` e para de desenhar o material. Log `[pipeline seguro] …` no error_log. ⚠️ Antes, o pipeline inválido ia para o `draw` do mesmo quadro (o three só marca o erro no `.then` do `popErrorScope`), invalidava o encoder e o `submit` dava pânico (INFERNO: 13 uniform buffers com `DynamicLighting` + hemisfério + ponto + spot). |
| `native/src/webgpu/layouts.cpp` | Bind group layouts e pipeline layouts explícitos (o Three não usa 'auto'). |
| `native/src/webgpu/buffers.cpp` | Recursos de DADOS: createBuffer (+mappedAtCreation/getMappedRange/unmap), writeBuffer (assinatura completa da spec, offsets em ELEMENTOS), createBindGroup, global `GPUBufferUsage`. ⚠️ `destroy()` de buffer/textura é **DESTRUIÇÃO ADIADA** (ADR-0153, 2ª rodada): enfileira com `wgpu*AddRef` (segura a fila contra o finalizer do GC — sem isso o destroy adiado virava use-after-free) e o `flushDeferredDestroys` do loop executa `Destroy`+`Release` 10 frames depois — fora da janela de passes em voo que fazia o destroy imediato dar PANIC ("has been destroyed", intermitente em fullscreen). O release-only anterior deixava a VRAM presa (refs internas do wgpu seguravam mesmo com finalizers rodando; ~770 MB POR troca de fase no soak). Telemetria de VRAM: `CORTEX_VRAM_LOG=1` imprime criação×destroy×release + texturas vivas com dimensões. **A coleta é determinística na troca de fase** (ADR-0153): os wrappers são objetos JS minúsculos segurando MBs nativos, o GC não sente pressão e podia nunca rodar — o `Game.reset()` do engine chama o global `__cortexGC()` (registrado em `js_runtime.cpp` → `Runtime::collect`), que roda os finalizers e devolve VRAM/RAM atrás da tela de loading. |
| `native/src/webgpu/deferred_destroy.cpp` | A destruição adiada (ADR-0153) e a telemetria de VRAM no `perf-log.txt`, separadas do `buffers.cpp` (SPEC-0761). |
| `native/src/webgpu/upload_throttle.cpp` + `upload_budget.{h,cpp}` | Lote de subidas da fila (SPEC-0761, ADR-0762): a cada 64 MiB de `writeBuffer`/`writeTexture` grande (≥ 64 KiB), submit vazio + `wgpuDevicePoll` bloqueante, para o staging do wgpu não crescer até o pico do carregamento; e um poll não bloqueante depois de cada present. `CORTEX_UPLOAD_BATCH_MB` (0 desliga), `CORTEX_POLL_EACH_FRAME=0`, `CORTEX_UPLOAD_LOG`. |
| `native/src/webgpu/textures.cpp` | Recursos de IMAGEM: createTexture, views com descriptor (depth do Three), samplers. Marca `__kind` nos objetos p/ o parseBindGroupEntry. |
| `native/src/webgpu/napi_frame_stats.*` + `napi_stats.*` | Contadores por quadro do caminho de render (SPEC-0134): `napi_frame_stats.h` tem a struct, os `bump*()` e o `NapiTimer`, sem NAPI (testado no `cortex_host_tests`); `napi_stats.cpp` expõe o último quadro fechado em `__cortexNapiStats()`. `setBindGroup` é a soma da chamada JS e do replay do draw batch; `setBindGroupReplay` e `setBindGroupJs` separam as duas (SPEC-0688). |
| `native/src/webgpu/commands.cpp` | Encoder, render pass (color+depth attachments), setBindGroup/setVertexBuffer/setIndexBuffer/viewport/scissor, draw/drawIndexed, queue.submit. |
| `native/src/webgpu/render_bundles.cpp` | O render bundle encoder (`createRenderBundleEncoder`, os métodos dele e o `finish`), separado do `commands.cpp` (SPEC-0761). |
| `native/src/webgpu/compute_pass.cpp` | O compute pass (`beginComputePass`, `setPipeline`, `setBindGroup`, `dispatchWorkgroups`, `end`), separado do `commands.cpp` (SPEC-0761). |
| `native/src/webgpu/surface.cpp` | `gpuContext` (configure/getCurrentTexture) e present. Com SSAA, `getCurrentTexture` devolve a offscreen (SS) e o present faz o blit downscale. Com compositor de UI (ADR-0105), o present dispara por `ssaaPending` OU `uiPending` (menus rodam loop só-UI, sem render do jogo) e é gate por `gpu->device` (não `configured` — o menu não chama `context.configure`). |
| `native/src/webgpu/supersample.*` | SSAA (ADR-0103): alvo offscreen (nativo × `renderScale`; o valor vem de `CORTEX_RENDER_SCALE` > `renderScale` do `cortex.json` > 2.0, SPEC-0667; `maxRenderHeight` do `cortex.json` limita os dois últimos para o alvo não crescer com o monitor, ADR-0834/SPEC-0835) onde o JS desenha + pipeline de blit (fullscreen-triangle + sampler linear) que reduz pra swapchain no present. Mata o serrilhado do contorno inverted-hull. **Também COMPÕE a UI de runtime EM GAMA** (ADR-0105): amostra a textura da UI (`gpu->uiTexture`) e blenda sobre o jogo com `out = game·(1−a) + OETF(ui/a)·a` (= blend sRGB do DOM); `ensureOffscreen` força o offscreen quando há compositor de UI (pra rodar mesmo em `renderScale=1`). **Efeito embaixo d'água** (SPEC-0726): os dois pipelines (LDR e HDR) ligam no binding 5 o uniform de `webgpu/underwater_params.*` (48 B, puro, testado no `cortex_host_tests`), com o estado vindo de `__cortexUnderwater` (`webgpu/underwater.*`) e a fase pelo relógio do host; a cena (e o bloom) é amostrada com a UV ondulada, a tinta entra depois do OETF e a UI usa a UV original. Com `amount` 0 é um ramo uniforme e o uniform não é reescrito. Sem blit (render direto na swapchain) não há efeito. Os shaders moram em `webgpu/blit_shaders.cpp` (`kUnderwaterWgsl` + shader). |
| `native/src/webgpu/splash.*` | Splash OBRIGATÓRIA da engine (ADR-0109): a marca TS Cortex Studio nos ~1,45 s iniciais (fade-in 350 / hold 1100 / **sem fade-out** — ela CORTA, ver ADR-0218), cobrindo a carga do jogo. Só começa quando o `device` — pedido pelo JS — existe. Enquanto `splashPending()`, ela substitui o `presentIfAcquired` e **descarta** o frame do jogo (`discardGameFrame`): dois presents no mesmo vsync faziam o jogo vazar e a splash piscar. Se o decode/pipeline falhar, desliga-se sozinha e o jogo segue. `CORTEX_NO_SPLASH=1` só vale no dev-run (com `argv[1]`). |
| `native/src/brand/splash_png.h` | PNG da marca EMBUTIDO no binário (nada de arquivo removível ao lado do exe). Gerado de `brand/*.svg` por `native/scripts/gen-brand.mjs` — **não edite à mão**. |
| `native/src/webgpu/enums.*` | Mapas string↔enum (formatos, compare, cull, vertex formats...). A conversão inversa cobre todos os formatos de textura aceitos, inclusive HDR e BC: `GPUTexture.format` deve refletir o recurso real, pois o Three usa essa propriedade nos bundles de mipmaps (SPEC-0281). |
| `native/js/src/main.js` | Boot do jogo (hoje: cubo Three.js girando + smoke tests do M1). Entry do bundle. |
| `native/js/src/prelude.js` | Orquestrador dos shims JS (importa js/src/shims/ na ordem certa). Regra: o que dá pra shimar em JS fica em shims/. |
| `native/js/src/shims/globals.js` | self, console→print, performance, `location` (search do `CORTEX_LAUNCH_QUERY`). `location.reload()` → `__cortexRestart` só quando a bridge existe (SPEC-0717; console/fora do host = sem `reload`). |
| `native/js/src/shims/event-target.js` | EventTarget-lite + Event/CustomEvent — o "event bus via document" que os jogos usam (rush:*). |
| `native/js/src/shims/dom-lite.js` | DOM inerte (createElement/appendChild/innerHTML rodam, nada renderiza) + window/document com bus próprio. Etapa 6a do M1. `window.close()` → `__cortexQuit` (SPEC-0120; sem host = no-op, como aba de browser). `registerElementFactory(tag, fn)`: outros shims fornecem elementos por tag (`<canvas>` 2D). `innerHTML` monta filhos (parser em `html-lite.js`) e `getElementById` procura na árvore do body/head (SPEC-0313). |
| `native/js/src/shims/streams.js` + `net.js` | `ReadableStream`/`WritableStream`/`DecompressionStream` mínimos (SPEC-0651): leitor, `pipeTo`/`pipeThrough`, async iteration; o `DecompressionStream` acumula os chunks e chama `__cortexInflate` UMA vez no `close`. Filas sem backpressure, sem `tee()`/BYOB. No `net.js`: `Blob.stream()/text()` e `Response(body, init)` com a assinatura do navegador (corpo string/bytes/Blob/stream). ⚠️ A resposta do `fetch` do host NÃO tem `body`: o `FileLoader` do three troca para o caminho de streaming quando `ReadableStream` existe e `response.body.getReader` também. |
| `native/js/src/shims/html-lite.js` | Parser mínimo do `innerHTML` (SPEC-0313): só estrutura — tags viram elementos pela fábrica do document, atributos viram `setAttribute`; texto/comentários ignorados, `<style>`/`<script>` sem conteúdo. Sem layout/CSS. |
| `native/js/src/shims/canvas2d/` | **Canvas 2D em software** (ADR-0312 / SPEC-0313): `createElement('canvas')`, `OffscreenCanvas` e `<canvas>` de innerHTML com `getContext('2d')` rasterizado em JS num buffer RGBA (alfa reto). O elemento expõe `width/height/rgba` = contrato do `ImageBitmap` do host → o three sobe pelo `copyExternalImageToTexture` nativo, sem caminho novo. **Rasterização ADIADA**: pixels só são calculados quando alguém lê (`rgba`/upload, `getImageData`, `drawImage` como fonte). Texto = `__cortexRasterText` (Roboto Medium), máscaras em cache **LRU por bytes** (8 MB, `text.js`, SPEC-0321). Mapa dos módulos no `index.js`. `__cortexVersion` no elemento = versão do conteúdo (sobe a cada operação de pixel/redimensionamento) — a UI de runtime só re-sobe um `<canvas>` quando ela muda (ADR-0315). O laço do `drawImage` sem tinta (amostrar + compor) roda em **C++** quando o host oferece `__cortexBlitImage` (`src/canvas2d/blit.cpp` puro + `src/shims/canvas_blit.cpp`, ADR-0318); senão, o laço JS. Os dois são pixel-idênticos, travados pelo golden `native/tests/blit_golden.h` (gerado por `native/scripts/gen-blit-golden.mjs`; mudou o laço JS → regenere e porte pro C++). |
| `native/js/src/shims/webgpu-extras.js` | Constantes GPU*, features/limits no adapter/device, canvas fake (com event bus REAL — `click`/`mousedown` no canvas pedem o pointer lock, SPEC-0285). |
| `native/js/src/shims/input-bridge.js` | Redistribui eventos do host pra window/document/body/canvas (como o browser) e liga navigator.getGamepads ao nativo, com `vibrationActuator` (`playEffect`/`reset`, um objeto por slot; SPEC-0824). Gera os eventos de **compatibilidade de mouse** (SPEC-0285): `pointerdown/up/move` → `mousedown/up/move`, e `click` no `pointerup` do botão 0 — o `InputManager` escuta `mouse*`, sem eles `getMouseDelta()` era sempre 0 no host. `blur` vai só pro window. |
| `native/js/src/shims/pointer-lock.js` | Pointer Lock API (SPEC-0285): `canvas.requestPointerLock()` (Promise), `document.exitPointerLock()`, `document.pointerLockElement`, evento `pointerlockchange`. Solta no `blur` e no ESC (o `keydown` de Escape continua chegando ao jogo). |
| `native/js/examples/triangle.js` | Referência: triângulo WebGPU puro (Marcos C–D), sem Three. |
| `native/scripts/bundle.mjs` | esbuild (bundle es2018) + Babel (classes loose + arrows) → IIFE único pro hermesc. |
| `native/scripts/fetch-deps.ps1` | Baixa deps prebuilt **pinadas** (SDL3, wgpu-native, DXC com sha256 conferido, stb, basisu, NSIS, clone do Hermes upstream + patches). O encoder Basis (WASM) é delegado ao `fetch-basis-encoder.mjs`. |
| `native/scripts/build-host.ps1` | Compila o `rapier_native.dll` (cargo, SPEC-0260) e depois configura e compila o host (SPEC-0247). Exposto por `yarn build:host`. Antes o cargo era passo manual: esquecê-lo linkava o host contra a DLL velha SEM erro, e a função nova só faltava no export rodando. Trata os quatro cuidados que falham **sem acusar erro**: `vcvars64` e `cmake` na MESMA invocação do `cmd`, clang-cl por caminho completo (senão o CMake pega o `cl.exe` sem avisar), `native/build` nunca junction (o cache do CMake passaria a compilar outra worktree), e `--Limpar` para quando fontes saem do `CMakeLists.txt`. **Sequência de rebuild completo:** `fetch-deps.ps1` (só se as deps mudaram) → `yarn build:host` → `yarn build:engine` (sempre completo: build parcial apaga o `rapier.js` por `emptyOutDir`) → `yarn electron:build`. |
| `native/scripts/fetch-basis-encoder.mjs` | Baixa o **encoder** basis_universal (WASM, pinado) pra `native/tools/basis-encoder/` — dep do `encode-ktx2.mjs`. Node multiplataforma de propósito: o job de testes do CI (ubuntu) roda ele antes do `yarn test` pros testes de política ADR-0119 não pularem (TDR-0004). |
| `native/scripts/export-game.mjs` | Export distribuível (ADR-0101): bundle+hermesc -O+exe+dlls+assets.pak → `<jogo>/dist-native/`. O exe é **fixo `launcher.exe`** e o nome/id do jogo vêm do `cortex.json` (ADR-0126, `game-config.mjs`) — grava um `cortex.json` **resolvido** (id/name garantidos) no dist. Também copia soltos (fora do pak): `config.ini`, a pasta `languages/` INTEIRA (i18n editável sem rebuild, SPEC-0124) e as pastas que o jogo declarar em `cortex.json.looseDirs` (ex.: `["radios"]`, SPEC-0733/ADR-0732; item inválido reprova o export). **Recusa** `cortex_host.exe`/`rapier_native.dll` mais velhos que os fontes deles (`host-freshness.mjs`, SPEC-0660; fonte ausente, como no Studio instalado, não conta) e pede o comando da pasta usada (`yarn build:host` ou `cargo` + `cmake --build native/build-steam\|build-gdk`). O host vale pela data do exe ou do selo `host-build.stamp`; a DLL tem que ser idêntica à saída do cargo. As DLLs são copiadas pelo alvo `host_runtime_files` do CMake, que roda em toda compilação (antes era `POST_BUILD` do exe e não copiava a DLL nova se o exe não religasse). O `dxcompiler.dll` (DXC pinado e com sha256 conferido no `fetch-deps.ps1`) vai junto quando existe no build: com ele ao lado do exe, o host compila os shaders D3D12 com o DXC em vez do FXC, e `CORTEX_DX12_COMPILER=fxc` força o FXC (SPEC-0731). |
| `native/scripts/perf/` | **Kit de medição do export nativo** (SPEC-0382), só `.sh`: `lock.sh` (lock compartilhado por `mkdir` atômico, nunca apaga o de outro), `export.sh` (export sem `--debug` com save isolado `<id>-bench-<tag>`), `round.sh` (uma rodada offscreen com detector de congelamento; PowerShell embutido só para lançar/matar o launcher por causa do App Control), `validate.sh` (VÁLIDO/INVÁLIDO: ≥ 20 amostras após 30 s, `world` > 0, quadros apresentados > 0; trace de 1 linha = tela de carregamento), `summarize.sh` (uma linha por rodada, `cpuAvg`/`cpuP99`, alerta de `frameMs` no teto de 100 ms), `ab.sh` (A/B intercalado por ponto). Análise em `trace-stats.mjs` (teste `tests/native/perfKit.test.ts`). Uso no `README.md` da pasta. |
| `native/scripts/cook-preflight.mjs` | Confere o encoder basis WASM antes do export (SPEC-0821): sem ele o export **para** com o comando que o baixa; só o `CORTEX_NO_COOK=1` empacota textura crua. O basisu nativo faltando a uma fonte acima do teto do WASM para o export no cook. O cook também para (`ERR_COOK_ENCODER_INSTALL`) quando um encoder falta ou não roda no meio, sem cachear o GLB. |
| `native/scripts/copy-loose-dirs.mjs` | Pastas soltas do export (SPEC-0733, ADR-0732): `looseDirsOf(config)` valida `cortex.json.looseDirs` (relativo, sem `..`, sem absoluto) e põe `languages` na frente; `copyLooseDirs(gameDir, dist, dirs)` copia cada uma recursiva pro mesmo caminho, sem filtro de extensão, pulando a ausente. `copyLanguages(gameDir, dist)` — copia `languages/` **recursivamente** pro dist, sem filtro de extensão (ADR-0187). Além dos `.txt`, leva os assets localizados das subpastas: placas dos portais (`signs/<lang>/*.png`) e dublagem por idioma (`voice/<lang>/`). O host acha esses arquivos porque o `__cortexReadFile` cai pro disco quando a chave não está no `assets.pak`. |
| `native/scripts/game-config.mjs` | `readGameConfig(gameDir)` — resolve `{ id, name, icon }` do `cortex.json` com fallback pro slug da pasta. Fonte da identidade no lado JS (export + instalador); espelha `core/game_config.cpp` (runtime). |
| `native/scripts/embed-icon.mjs` | `embedIcon(exe, png, {productName})` — do `icon` do jogo (PNG) deriva `.ico` multi-tamanho (png-to-ico) e embute no `launcher.exe` ícone + ProductName/FileDescription + file-version (rcedit), SPEC-0127. Best-effort (falha não derruba o export). Libs no toolchain de export (`png-to-ico`/`rcedit`), resolvidas nos layouts dev/empacotado. **Windows-only.** |
| `native/export-toolchain/` | Toolchain de export AUTO-CONTIDO (TDR-0003): `package.json`+`yarn.lock` pinados com **todo import bare do grafo do export** — esbuild/babel/three/three-mesh-bvh/zod (bundle), `@gltf-transform/core`+`extensions` (cook) e png-to-ico/rcedit (ícone). O CI instala e o electron-builder copia o `node_modules` pra `resources/node_modules` (só Windows), pro Studio empacotado exportar sem dev. **Armadilha (SPEC-0177):** dep que a engine tem como devDependency resolve em dev e some no `.exe`; e ela nem sempre aparece como `import` (o Babel resolve plugin por NOME). Dois testes cobrem: `export-packaging.test.ts` (grafo estático) e `export-isolated-smoke.test.ts` (roda o `bundle.mjs` REAL com o toolchain como única árvore de módulos — pega qualquer forma de dep faltando). |
| `native/scripts/pak.mjs` | Empacota uma pasta num container `.pak` (ADR-0104): índice binário + XOR leve. Formato em sync com `native/src/shims/pak.cpp`. |
| `native/scripts/ensure-host-dirs.mjs` | Roda antes do electron-builder (`electron:build`): garante os `from` de `win.extraResources` que podem faltar — `native/build-steam` vazio quando não há SDK (ADR-0176) e o **encoder KTX2** baixado/criado em `native/tools/basis-encoder` (SPEC-0177). Sem isso o electron-builder aborta com "source doesn't exist". O `basisu.exe` (`native-encoder-check.mjs`) é obrigatório no Windows: sem ele o build do Studio **falha** (SPEC-0822); a action `build-native-host` o compila com `build-basisu: 'true'` no `release.yml` e no `build-ide.yml`. |
| `native/tests/` | **Testes unitários do C++** (TDR-0004): harness próprio zero-dependência (`harness.h`, macro `CHECK`) + alvo `cortex_host_tests` (CMake) cobrindo unidades PURAS — enums formato↔string (regressão do crash BC7), matemática de blocos BC7 (`src/shims/ktx2_math.h`), perf-log. Rodar: `yarn test:native` (ou o alvo direto no dev shell). Shims/scripts JS são testados no Vitest em `tests/native/` (suíte do engine). Integração wgpu/NAPI/Hermes fica com o soak (spec 0015 do teste4) + smoke do export. |

### Cadeia de pós atmosférico e vento na sombra (ADR-0789/0794, opt-in)

- Canal: `__cortexSceneHdr(cor, profundidade?, params?)` (bloom.cpp, jsSceneHdr). Com 1 argumento é o de antes. Com os 3, `HostGpu::sceneDepthTexture` (Depth32Float, NÃO-own, vale só no quadro) e `HostGpu::post` (PostParamsUniform, 260 floats / 1040 B, saneado por `sanitizePostParams`; `postValid`) chegam junto. O JS só manda profundidade e params com AO, neblina de altura ou raios ligados no `PostFX` (`SceneHdrTarget` cria a `depthTexture` FloatType só nesse caso). Layout: `src/core/postfx/postParams.ts` (POST_PARAMS) = `native/src/webgpu/post_params.h` = `struct Post` do WGSL.
- Ordem: `blitToSwapchain` (supersample.cpp) → `runPostChain` (post_chain.cpp) → `prepareHdrComposite` (hdr_composite.cpp) → passe do composite. Dentro da cadeia: plano (`planPostChain`) → bloom (pirâmide) → AO (2 passes em meia resolução, post_ao.cpp, `PassOrigin::Ao` = 'a') → desfoque de profundidade (5 passes em meia resolução ou menos, post_dof.cpp, `PassOrigin::Dof` = 'd', SPEC-0826) → raios (máscara + desfoque radial em meia resolução, post_godrays.cpp, `PassOrigin::Shafts` = 'r'). A neblina de altura não tem passe: é matemática no composite. No composite: cena × AO → neblina → + raios → + bloom → exposição + ACES → vinheta → água → UI.
- Composite com duas variantes (hdr_composite.cpp): SEM a cadeia é `kUnderwaterWgsl + kHdrBlitShader`, intocado, com 6 bindings (o teste confere o hash FNV-1a 0xad1d3424fc7915af). COM a cadeia, o módulo é derivado do de antes: `kPostCommonWgsl + kPostWgsl` na frente, duas linhas trocadas (`kPostAnchor` → `postScene(scene, sceneUv)` e `kLensAnchor` → a UV das gotas) e bindings 6..9 (profundidade, Post, AO, raios). Cada efeito é um ramo uniforme: bloco zerado = desligado.
- Bloom sob demanda (opt-in estrito): com força 0 a pirâmide só é pulada com a cadeia ligada. Sem a cadeia ela roda como antes (tone-only do outdoorLighting, Port Hollow).
- Gotas na lente (SPEC-0842, ADR-0841): `lensDropsNode.ts` no navegador e `post_lens_shader.cpp` no host, a mesma conta nos dois (mudou um, mude o outro). Não há passe no host: `lensDrops(uv)` entorta a `sceneUv` do composite com a cadeia (`kLensAnchor`), e cor, bloom, neblina e desfoque já são lidos por ela. Viaja nos params (`lensCount`, `lens`); contagem 0 = desligado.
- Chuva (SPEC-0844, ADR-0843): conta por pixel no composite, `rainOver` depois do desfoque e antes do bloom; 12 camadas paralelas à câmera, cortadas pela profundidade. Fonte única em `src/core/postfx/rainWgsl.ts`, cópia literal em `post_rain_shader.cpp` (teste confere). Como geometria na cena ela não serve com o desfoque ligado: sem gravar profundidade borra como o fundo, gravando deixa pontos sem desfoque em volta. Viaja nos params (`rainA`..`rainZones`); opacidade 0 = desligada.
- Alvos: os de meia resolução do AO e dos raios saem quando o efeito sai da config e quando o pós HDR é desligado (`releasePostTargets`). São recriados sob demanda (`ensurePostTarget`).
- gpu-work: origens novas 'a' (AO) e 'r' (raios), em `kOrigensDoPos`, só aparecem com o efeito ligado.
- Armadilhas: (1) a profundidade é amostrada com `textureLoad` (texture_depth_2d não aceita sampler filtrante); (2) o AO depende de z de vista negativo (convenção do three): matrizes de teste identidade dão oclusão total falsa; (3) validação na GPU fora do cortex_host_tests (TDR-0004 = só unidades puras).

**Água na sombra (SPEC-0810, ADR-0809).** `render::WaterStore` (`water_store.h`, molde do `WindStore`) guarda nó → `WaterParams { waves[4], shape[4], dirX, dirZ }` e o tempo do quadro; a shim é `shims/shadow_water_shim.cpp` (`__cortexShadowWater`), alimentada pelo `src/render/ShadowWaterSync.ts` antes de cada passe nativo (CSM e mapa do sol). A flag estática `kNodeWater` (bit 15, o último livre) marca a malha com o material `cortexWaterSurface`. Gate: água com parâmetros entra na lista; sem eles, instanciada ou com recorte, sai (excluída). O item ganha `water` e cai na variante `kShaderSombraAgua` (malha comum, depth-only), cujo `waterHash`/`waterGerstner` são cópia literal da fonte única `waterSurfaceWgsl.ts` (conferida por `tests/render/shadowWater.test.ts`). ⚠️ O uniforme da água leva `model`/`view`/`projection` separados em float nas DUAS rotas (no CSM, `view` = identidade e `projection` = viewProj): o Gerstner precisa de `M·p` no mundo, e o MVP em double dos outros casters não dá isso. O pipeline e a ordenação usam `ShadowDisplacement` (`nenhum | vento | água`).

**Vento na sombra (SPEC-0795).** `render::WindStore` (`wind_store.h`, no molde do `alpha_clip_store`, sem GPU) guarda nó → `WindParams { strength, flex, yScale, yOffset }` e as `WindGlobals` do quadro. A shim é `shims/shadow_wind_shim.cpp` (`__cortexShadowWind`). O store é limpo no `build` do espelho e podado no `removeNode` (`eraseIf`). Gate (`shadow_pass_gate.cpp`): nó com `kNodeWind` sem parâmetros no store sai da lista (consulta `WindPresence`; antes recusava como `position-node`, ADR-0809), e com parâmetros aceita. Os itens do desenho pegam `item.wind` pelo store, não pela flag, então um `setWind` depois do build também chega à sombra. Variantes de pipeline instanciadas com vento (± recorte alfa) recebem o WGSL colado (`SHADOW_WIND_INPUTS`), e o vento ocupa floats sem uso do `ShadowCasterUniforms`. Sem vento, essas variantes escrevem exatamente o de antes. As flags do espelho (`NodeFlag`, `SyncFlag`, `MainFrameFlag`, `ShadowSide`) agora ficam em `scene/scene_mirror_flags.h`, incluído por `scene_mirror.h`.

**Exposição por quadro (SPEC-0796).** A exposição do composite (`__cortexBloom`) pode ser reconfigurada por quadro, via
`PostFX.setExposure` ou pela config tone-only reaproveitada do horário; o host só grava floats (bloom.cpp).

## Regras do projeto (não quebrar)

1. **SOLID/clean code**: arquivo pequeno, responsabilidade única; condição de
   loop vira função nomeada (`isSurfaceTextureUsable`, `takeDueTimers`);
   parsing de descriptor grande vira sub-parsers (`parseVertexState`...).
2. **API fiel ao browser**: o JS nunca deve precisar saber que está no host.
   Nada de APIs "cortex-only" fora do namespace `gpuContext` (que simula a
   canvas — será substituído por um shim de canvas quando o Three entrar).
3. **Ownership de handles**: objeto JS embrulha handle via `napi_wrap` com
   finalizer que faz release no GC. Exceções NÃO-own (finalizeNoop): device e
   adapter (vivem no `HostGpu`, host libera no shutdown) e a textura da
   surface (host apresenta/libera 1x por frame em `presentIfAcquired`).
4. **Strings pra WGPUStringView**: a `std::string` precisa viver até a
   chamada wgpu (por isso os parsers recebem `std::string*` de fora).
5. **Deps pinadas** — nunca "latest". Atualização de versão é mudança
   deliberada (edite fetch-deps.ps1 e reteste os 3 marcos).

## Libs de terceiros no export nativo (regra de compatibilidade)

A promessa "o dev instala libs npm" continua, com a MESMA regra do React
Native (que roda milhares de libs sobre Hermes em produção):

- **JS puro funciona** (moment, dayjs, date-fns, lodash, uuid...) — sintaxe
  moderna é resolvida pelo pipeline (esbuild es2018 + Babel classes/arrows).
- **APIs de browser** funcionam SE estiverem nos shims (fetch, timers,
  TextDecoder, crypto...) — a lista cresce por demanda; faltou algo, é um
  shim novo, não um beco.
- **Não funcionam**: libs Node-only (fs/net), WASM, Intl pesado (Luxon;
  preferir dayjs/date-fns), e metaprogramação exótica (caso real: o CORE do
  zod v4 quebra no Hermes — resolvido trocando o runtime do engine pra
  `zod/v3` (subpath do próprio pacote v4), que roda no Hermes e valida DE
  VERDADE no host; o electron/Agent SDK segue no v4).
- Pendência de tooling: verificação de compatibilidade no BUILD (compilar a
  lib com hermesc + smoke) pra o dev descobrir na hora do bundle, não no
  console.

## Armadilhas conhecidas

- **O custo de GPU cresce com o monitor de quem joga** (ADR-0834). O alvo é `janela × renderScale`, e em tela cheia
  a janela é o monitor: com a escala padrão (2,0), 1080p dá 3840×2160 e 4K dá 7680×4320. No Backstitch (RX 6600,
  `subsolo`) isso é ~75 fps contra 15 a 30. Jogo afinado em 1080p declara `"maxRenderHeight": 2160` no `cortex.json`:
  a escala cai para 1,5 em 1440p e 1,0 em 4K, e o alvo fica igual nos três. Para reproduzir o custo de um monitor 4K
  num de 1080p: `CORTEX_WINDOWED=1 CORTEX_WINDOW_SIZE=3840x2160 CORTEX_WINDOW_OFFSCREEN=1` (a janela não cabe na
  tela; fora da área visível ela não recebe clique nem tecla de quem usa o PC).

- **O terreno cai no trimesh em silêncio** (SPEC-0759). O chão vira
  `HeightField` (`rn_collider_heightfield`) e o raycast vira `HeightGrid` só
  quando tudo confere: nó de `Terrain` sem giro, escala positiva, sem morph e com
  `(res+1)²` vértices, e host com `colliderHeightfield` e `addGrid`. Host antigo
  converte a grade em trimesh no `rapier-compat-heightfield.js` e manda o raycast
  pela `TriangleBvh`; o jogo anda igual, mas sem a economia de memória. Medir RAM
  num export com host velho mede o caminho antigo.
- **O encoder basis (WASM) recusa fonte acima de 12.582.912 texels, e o JPG
  precisa do tipo certo** (SPEC-0750, ADR-0751). O 5º argumento do
  `setSliceSourceImage` é o `ldr_image_type` (`cPNGImage` = 1, `cJPGImage` = 2):
  passar `true` lia todo JPG como PNG. O teto é o
  `BASISU_ENCODER_MAX_SOURCE_IMAGE_PIXELS` do `basis_wrappers.cpp`, fixo na
  compilação (4096² = 16,7 M não cabe; 4096×3072 cabe). Os dois casos devolviam
  `encode()` = 0 bytes, e o `ktx2-glb.mjs` engolia em silêncio: no Port Hollow só
  117 de 1.286 texturas de GLB saíam KTX2. Agora o `encode-ktx2.mjs` lê formato e
  dimensões do header (`image-header.mjs`), usa o WASM até o teto e, acima, o
  basisu NATIVO (`native/tools/basisu/basisu.exe`, compilado pelo
  `build-basisu.ps1` do mesmo commit) nas dimensões originais: **o cook nunca
  reduz textura**. Sem o exe, fonte fora dos blocos 4×4 ou outra falha, a textura
  fica com o original, com aviso por textura e contagem em `texKept`. O log do
  emscripten está silenciado (`print`/`printErr` no-op): pra diagnosticar um
  "0 bytes", ligue o `printErr` — o basis diz o motivo.
- **Imagem solta só vira KTX2 pela lista do jogo** (SPEC-0755, ADR-0756). O cook
  copia PNG/JPG soltos como estão, menos os que `cortex.json.cookTextures` casa
  (`native/scripts/cook-textures.mjs`): esses ganham `<arquivo>.ktx2` ao lado e o
  manifesto `assets/cooked-textures.json` no pak, que o `loadTexture` público lê
  no host (`src/scene/cookedTextures.ts`). O `flipY` da entrada vira o
  `setYFlip` do WASM e o `-y_flip` do basisu: textura comprimida ignora o flipY
  no upload, então a orientação tem que sair gravada no arquivo. Só o `loadTexture`
  público troca: o `AssetLoader.loadTexture` e o `TextureLoader` direto seguem
  com o PNG.
- **Com o basisu nativo instalado, ele encoda TODA textura, e o cook roda várias
  ao mesmo tempo** (SPEC-0763, ADR-0764). O WASM, numa thread e em série, levava
  ~25 s numa JPG de 2048², e o export a frio do Port Hollow passava de 1 h só nas
  imagens soltas. Agora:
  - abaixo do teto, o WASM é só reserva, para o exe ausente ou que não roda. A
    primeira textura abaixo do teto passa sozinha pelo nativo, como sonda: se ela
    falha na instalação, as outras vão direto ao WASM, com um aviso só;
  - o RDO do nativo roda numa thread (`-uastc_rdo_m`). O RDO multithread do CLI
    divide a imagem por thread, e a saída muda com os núcleos. Numa thread, o
    KTX2 sai igual ao do WASM byte a byte, e o cache não precisa ser refeito;
  - o WASM marca a transfer function do DFD pelo `srgb`
    (`setKTX2AndBasisSRGBTransferFunc`). Antes marcava sRGB também o dado
    linear, o que não aparecia na tela porque o loader ignora a marca (SPEC-0294);
  - o `cookAssets` cozinha os arquivos num pool de tarefas: os núcleos até 8, ou
    o `CORTEX_COOK_JOBS=N`. O manifesto sai ordenado, e cada GLB conta as próprias
    texturas mantidas para decidir o cache. Os dois caches gravam num temporário e
    renomeiam, e um export morto no meio da cópia não deixa item truncado.

- **`arraybuffers: … text=Nx/MB` do perf-log é TOTAL ALOCADO desde o boot,
  não memória viva** (SPEC-0321). Todos os contadores `pak/img/ktx2/io/files/
  text` só somam. Crescer linear não prova vazamento: o R0 do DDD 61 projetou
  OOM em 15–20 min a partir dessa rampa, e o soak de 12 min mostrou dente de
  serra — o GC velho do Hades só roda quando `alocado + external` passa do
  alvo, aí heap-js caiu 370→168 MB e external 351→291 MB (abaixo do início).
  Pra decidir vazamento × churn: `text-vivo:` (rasters não coletados, por
  origem) e o **vale** do `heap-js`/`external` depois de cada coleta — vale
  subindo de ciclo em ciclo é vazamento; pico subindo com vale parado, não.

- **O `rgba` de imagem PNG/JPG some depois do upload** (SPEC-0748 / ADR-0749).
  O bitmap do `createImageBitmap` e o `Image` fake (`shims/image.js`,
  `shims/image-pixels.js`) têm `rgba` como getter: a fila embrulhada no
  `requestDevice` (`webgpu-extras.js`) marca a fonte no
  `copyExternalImageToTexture`, e o `submit` solta os pixels de quem passou
  3 s sem upload novo; ler `rgba` de novo redecodifica dos bytes comprimidos
  (com o mesmo `flipY`). Não guarde `bitmap.rgba` esperando que continue o
  mesmo buffer; atribuir `rgba` à mão tira o bitmap do esquema. A linha
  `[image] img-solto=N/MB img-redecode=N pendentes=N` sai na saída do host;
  `img-redecode` subindo no jogo = textura de imagem reenviada em loop.

- **Canvas 2D custa no UPLOAD, não na chamada** (ADR-0312 / SPEC-0313). Com a
  rasterização adiada, `fillRect`/`fillText` só gravam; o trabalho aparece
  quando o three sobe a textura (`texture.needsUpdate = true` → `canvas.rgba`)
  — ou seja, dentro do **render**. Pra medir o custo de um canvas, meça o
  `_flush` do contexto, não as chamadas. Canvas DOM (radar/mapa de template)
  nunca é lido no host → custo ~zero, mas também **não aparece** (DOM inerte).
  Pra APARECER, o canvas vai pra UI de runtime (`<canvas>` → `UiCanvas`, ADR-0315):
  o `RendererUiBackend` sobe os pixels quando `canvas.__cortexVersion` muda (o
  contexto incrementa em todo `_enqueue` e o elemento em todo redimensionamento).
  Aí o custo vira REAL: radar do DDD 61 = 11,7 ms por desenho, mapa 1174×525 =
  ~394 ms por repintura (SPEC-0317). `drawImage` é o laço quente (`blitImage`);
  canvas redesenhado todo quadro precisa repintar só quando muda.
  O caro que sobra: `shadowBlur` (blur de caixa em JS) e muitos canvases
  repintados no mesmo quadro (painéis do metrô do DDD 61: até 8 × 760×170 1×/s).

- **Objeto que SÓ SE MOVE pagava o refresh completo do `three`** (ADR-0290 /
  SPEC-0291). O `NodeMaterialObserver` testa a matriz primeiro e sai na
  primeira diferença, então cada peça móvel (karts rivais) reavaliava ~55 update
  nodes e 16 bindings por frame: ~180 µs por peça no Hermes. Hoje
  `src/render/TransformOnlyRefresh.ts` (lado JS, ligado por padrão no host)
  atualiza só os nodes que não leem material vigiado e escreve o UBO de objeto
  num `writeBuffer`. Para medir o caminho antigo no mesmo bundle:
  `?transformOnlyRefresh=0`. Para diagnosticar POR QUE um objeto refaz, não
  presuma "porque andou": o material dos rivais NÃO tinha nodes (`hasNode`
  falso), e com o mundo parado eles custavam zero. Classifique pelo caminho do
  observer (probe `moving-objects`, `-Diagnostic`).
- **Cena com streaming: o registro de geometria tem de ACOMPANHAR o espelho**
  (SPEC-0289). O `CasterGeometryRegistry` varria a cena só no primeiro frame;
  todo LOD que o streaming trazia depois ficava fora dele, e o gate recusava o
  passe nativo por `geometria-ausente` PARA SEMPRE (o despejo do cache só fazia
  o registro encolher). Agora o `NativeSceneMirror` junta as geometrias de toda
  subárvore que entra (`drainNewGeometries`) e o registro as põe na fila. A
  recusa que sobra é `geometria=pendente` — o `three` ainda não subiu o buffer
  do LOD recém-carregado — e dura **1 frame**: o frame volta ao `three`, que
  desenha a sombra e sobe a geometria. Medido em voo pela ilha: 10 frames
  devolvidos em 2.310. Para diagnosticar recusa, ligue `perf`: o log diz QUAL nó
  e em que estado está a geometria (`registrada`/`pendente`/`desconhecida`).

- **O caminho de render nativo depende do COMPORTAMENTO INTERNO do `three`, e
  a quebra aparece como artefato, não como erro** (SPEC-0246). O passe de
  sombra (SPEC-0245) e o espelho de cena (SPEC-0234) substituem partes do
  `three` por dentro: o rótulo `ShadowDepthTexture`, o gate
  `needsUpdate || autoUpdate`, o clone da `LightShadow` por cascata, a inversão
  do lado da face (`_shadowSide`, a TABELA inteira, que decide o `cullMode` de
  cada caster), o filtro
  de `castShadow` DEPOIS da RenderList, o `_init` tardio do `CSMShadowNode`,
  quem chama `updateMatrices`, os eventos `childadded`/`childremoved`, a poda
  por `visible` e o ramo VSM. **Nada disso é API pública nem garantido pelo
  semver do `three`.** As dez premissas viraram teste de comportamento em
  `tests/native/three-contract.test.ts`, com uma **trava de versão**: subir o
  `three` quebra a suíte até alguém percorrer a lista. Ao atualizar o `three`,
  leia a SPEC-0246 — ela lista também o que **nenhum teste cobre** (a imagem, o
  `backend.get` do `GPUTexture`, caminhos novos de mutação de cena).

- **Exceção C++ na fronteira nativa mata o jogo — e o `terminate` do MSVC é POR
  THREAD** (ADR-0172 / SPEC-0173). Um crash real durante carregamento de fase
  saiu com 40 frames de backtrace e **zero** linha de causa. Mapa dos caminhos,
  medido:
  - exceção que **ninguém captura** → SEH `0xE06D7363` → `onCrash`
    ("CRASH (exceção nativa)"). **Não** passa por `terminate`.
  - `noexcept` violado / escape do callable de `std::thread` / exceção durante
    unwind → `terminate` → `abort` → `onAbort`.
  - `set_terminate` instalado no `main` **não vale pras outras threads**: toda
    thread criada pelo host precisa chamar `core::installThreadCrashHandler()`
    ao nascer, senão escape lá vira `abort` mudo.
  Blindagem em vigor: `njs::setMethod` embrulha **todo** binding num `try`/`catch`
  (funil único — é a única `napi_create_function` do host) e converte a exceção em
  erro JS; a worker do `io_pool` tem `try`/`catch` no corpo. Ao criar thread nova
  ou outro caminho de entrada nativo, repita as duas coisas.
- **`/EHsc` promete que `extern "C"` não lança** — e `napi_callback` é um typedef
  dentro de `extern "C"`. Um `try`/`catch` em volta de uma chamada por esse
  ponteiro pode ser considerado inalcançável pelo compilador. Por isso
  `src/napi/napi_util.cpp` compila com **`/EHs`** (sem o `c`), via
  `set_source_files_properties` no `CMakeLists.txt`. Não "limpe" essa flag.
- **O stderr do Rust não é o `stderr` do CRT.** `wgpu_native.dll` e
  `rapier_native.dll` escrevem panic por `GetStdHandle(STD_ERROR_HANDLE)`, que o
  `freopen_s` **não** redireciona — num exe sem console a mensagem
  ("Caused by: …") sumia, e sobrava só um backtrace sem explicação. O
  `installCrashHandler` agora faz também `SetStdHandle` pro `error_log.txt` e
  liga `RUST_BACKTRACE=1`.
- **Backtrace sem PDB mente.** O DbgHelp resolve para o **export público mais
  próximo**: nomes como `hermes::vm::JSOutOfMemoryError` ou
  `hermes_napi_load_module` com offset de `+0xa000`/`+0x67000` são ruído
  posicional, não a função real. O que é confiável: o **módulo** de cada frame
  (`launcher.exe` vs `wgpu_native.dll` — foi o que descartou o palpite de panic
  do wgpu) e símbolos de DLL com offset pequeno (`terminate+0x1e`). Leia a linha
  de causa, não os nomes.
- **O Hermes NÃO implementa o binding por iteração do `let`** — closure criada em
  `for (let i…)` enxerga o valor FINAL de `i`. Sonda no host:
  `for (let k=0;k<3;k++) probes.push(() => k)` → `3,3,3` (browser: `0,1,2`). É
  **silencioso**: build, typecheck e testes (que rodam em Node) passam; só o binário
  exportado adoece. Foi o que apagou a iluminação do Mundo 3 no export — o CSM do
  three indexa `this._shadowNodes[i]` dentro de closure e recebia `[4]` →
  `undefined` → exceção no build do shader → material preto. **Corrigido de vez**
  com `@babel/plugin-transform-block-scoping` no `bundle.mjs` (ADR-0146); a lista de
  transforms de lá precisa cobrir tudo que o Hermes não implementa direito — se
  aparecer outra divergência Studio ↔ export, suspeite dela primeiro.
- **Carga de fase roda numa ÚNICA virada de JS — rAF NÃO dispara no meio**
  (SPEC-0154). `fetch`/decodes são síncronos no host, então a cadeia de `await`
  de um load inteiro resolve em microtasks sem devolver o controle ao
  `runFrame` — um loop de render agendado via `requestAnimationFrame` (a tela
  de loading do engine/teste4) **nunca pinta durante a carga**, e o present do
  frame acontece DEPOIS do drain de microtasks (o que a carga deixar por último
  na RT é o que aparece). Modelo mental: **a tela durante uma operação pesada é
  o último frame APRESENTADO antes dela** — UI que precise estar visível tem de
  ser pintada e apresentada ANTES (pinta → `await` rAF → pinta → `await` rAF;
  dois quadros porque `backgroundImage` carrega assíncrono e só entra na 2ª
  pintura). Foi a arte do loading do teste4 sumindo no export.
- **Diagnóstico barato de divergência Studio ↔ export:** rode
  `dist-native/launcher.exe` com `CORTEX_LAUNCH_QUERY='?level=<id>'` (entra direto
  na fase) e leia o stdout — exceção de JS aparece lá com stack. Pra ler a linha
  culpada, gere o bundle à parte com `node native/scripts/bundle.mjs <out.js>
  <game>/main.ts`: o `export-game.mjs` apaga o `boot.bundle.js` após o `hermesc`.
  Um ciclo completo (build + export `CORTEX_NO_COOK=1` + rodar) leva ~40s, então
  bisectar hipóteses ligando/desligando features é prático.
- **FPS do gameplay é CPU-bound no RENDER (three.js WebGPU no Hermes), não na
  física nem no SSAA.** Medido no teste4 (fase-1, ~86 objetos): frame ~28ms →
  `world.tick` (física Rapier + scripts + ECS) ~3ms, **render ~20ms**, PostFX
  +4ms, UI ~2ms. O Studio (V8) faz o MESMO trabalho em ~13ms → 60-75fps; o
  native cai pra ~35 porque o Hermes (interpretador, sem JIT) roda o custo de
  CPU do WebGPURenderer (travessia da cena + avaliação de node materials +
  encoding por objeto) ~2× mais devagar. **Diagnóstico**: `CORTEX_RENDER_SCALE`
  1.0 vs 2.0 NÃO muda o FPS (⇒ não é fill de GPU) e present mode Mailbox também
  fica em ~35 (⇒ não é o cliff de meio-rate do vsync Fifo). **Alavancas** (todas
  reduzem o custo POR-FRAME de CPU do renderer, não a GPU): menos objetos
  (merge/instancing da geometria da fase), materiais mais simples, e desligar/
  reduzir o PostFX no native (~4ms/~6fps). Sombras quase não pesaram aqui (~1ms).
- **PostFX pesado saiu pro C++ (ADR-0147/SPEC-0148).** O bloom e a vinheta rodam
  no host (`webgpu/bloom.cpp` + o composite do `supersample.cpp`), com o WGSL em
  `native/shaders/bloom.wgsl` como fonte única. space-1 foi de 58 → **75 fps** com
  o bloom ligado. ⚠️ O bloom nativo é **LDR**: o formato do offscreen é do three
  (ele monta os pipelines com o formato da canvas), e trocá-lo pra `RGBA16Float`
  fazia o wgpu PANICAR com "pipeline targets are incompatible with render pass".
  **Resolvido (ADR-0149):** o JS renderiza a cena numa RenderTarget HDR própria
  (`renderSceneHDR`) e entrega a textura ao host por `__cortexSceneHdr` — mesmo
  mecanismo da UI (ADR-0105). O host faz bloom + ACES em HDR, e o export passa a
  brilhar IGUAL ao Studio. A RT tem formato próprio (HalfFloat), independente da
  canvas, então não há conflito de formato. Sem bloom, o caminho LDR do offscreen
  segue igual.
- **O caro do PostFX é o BLOOM, e o custo é de PASSADA (encoding), não de pixel.**
  Medido no teste4 (space-1, 2 cascatas): com bloom 57-58fps, sem PostFX **75fps**
  — ~17fps. O bloom do three (`BloomNode`) faz uma pirâmide de **5 mips × 2 blurs
  ≈ 12 passadas**. Duas provas de que não é fill: `CORTEX_RENDER_SCALE=1.0` (contra
  o padrão 2.0, ou seja ¼ dos pixels) deu **o mesmo FPS**, e o **FXAA é de graça**
  (uma passada só). Então, num host CPU-bound em encoding, ligar bloom custa caro
  em qualquer resolução — e desligar SSAA não compra nada de volta. Alavanca real
  seria reduzir os mips do bloom (hoje fixo em `_nMips = 5` dentro do three).
- **CSM: cada cascata é uma PASSADA de render a mais** — no host, que é CPU-bound
  no render, o custo é por passada, não por texel. Medido no teste4 (space-1, na
  largada): sem CSM 15,2ms · 2 cascatas 18,3ms · 4 cascatas 25,5ms — ≈**2,5ms por
  cascata** (39 fps contra 54). Baixar o shadow map de 4096 pra 2048 **não mudou
  nada**, o que confirma o diagnóstico. Como cada cascata redesenha os casters,
  `shadowCascades` é uma das alavancas mais fortes de FPS numa cena com sol.
  ⚠️ **Correção de um engano que ficou documentado aqui:** antes se lia que 1
  cascata "apaga as sombras". Era o **far plane curto** (armadilha abaixo), não a
  cascata. Com o far correto: **1 cascata 70 fps · 2 cascatas 58 fps, com a MESMA
  sombra na tela**. Toda medição de sombra anterior àquele fix está contaminada —
  o far curto descartava casters, dando FPS alto com sombra errada. Ao mexer em
  sombra, confirme por SCREENSHOT, nunca só pelo FPS.
- **CSM: o `far` da sombra tem de cobrir `lightMargin + shadowDistance`.** As
  cascatas clonam `light.shadow`, e o three planta a luz de cada uma recuada de
  `lightMargin`. Com o `far` do caminho sem CSM (`shadowArea*4` = 240) contra a
  margem padrão (200), sobravam ~40u úteis: a sombra saía **cortada por uma
  reta**, e o corte **aparecia e sumia conforme a câmera se movia** (a caixa da
  cascata desliza no espaço da luz e cruza o limite) — reproduzido no Studio
  movendo só a câmera do editor. Corrigido no `OutdoorLighting`, travado por
  `tests/scene/OutdoorLighting.test.ts`. ⚠️ Corrigir CUSTA fps: os casters que o
  far descartava voltam a desenhar.
- **`wgpuInstanceWaitAny` → panic "not implemented"** (wgpu-native v29).
  Aquisição assíncrona SEMPRE com `AllowProcessEvents` + loop de
  `wgpuInstanceProcessEvents` (ver `acquireAdapter`/`acquireDevice`).
- **`setImmediate` ausente = async/await morto**: o Hermes (fila de jobs
  nativa inativa) agenda continuações via `setImmediate`. Sem o shim, o boot
  morre com `ReferenceError` depois do primeiro `await`.
- **O Hermes NÃO tem sintaxe `class`** (nem async arrows). Por isso o
  bundle.mjs roda Babel depois do esbuild: `plugin-transform-classes` em
  **loose** (o modo spec usa Reflect.construct e morre com "super() hasn't
  been called") + `plugin-transform-arrow-functions` **no mesmo passe**
  (se o esbuild rebaixar arrows antes, ele iça `var _this = this` pra antes
  do super() e o transform de classes quebra). NÃO usar `-Xes6-class` do
  hermesc: o bytecode exige um runtime compilado com a flag
  (`HermesES6Internal` não existe na hermes.dll da Microsoft).
- **Booleans JS não passam em `napi_get_value_double`**: flags de descriptor
  (`mappedAtCreation`, `depthWriteEnabled`...) SEMPRE via `njs::getNamedBool`
  — foi bug real (buffer nunca mapeado → panic no getMappedRange).
- **`writeBuffer` tem 5 argumentos** na spec: (buffer, bufferOffset, data,
  dataOffset, size) com dataOffset/size em **elementos** do TypedArray.
  O Three usa todos — ignorar os dois últimos estoura o buffer.
- **`SDL_SetMainReady`/`SDL_main.h`**: não usamos; `main` puro funciona no
  SDL3. Incluir `SDL_main.h` redefine `main` e quebra o link.
- **hermes.exe é x86** (roda via WOW64) — caminho `tools/native/release/x86`.
  O bytecode gerado é portátil; a dll do runtime é x64.
- **vcvars64 obrigatório** pro CMake/Ninja acharem o `cl.exe` (Build Tools
  em `C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools`).
- **Color space do swapchain**: o browser SEMPRE reporta o formato de canvas
  SEM `-srgb` (o Three converte gamma no shader). O wgpu-native reporta
  `bgra8unorm-srgb` como preferido → aceitar isso causa DUPLA conversão sRGB
  (iluminação/gamma erradas). `getPreferredCanvasFormat` faz `stripSrgb`
  (navigator.cpp) pra igualar o browser.
- **UI NÃO pode passar pelo tone mapping do jogo** (cores do menu "lavadas/frias"
  no export): a UI de runtime (RendererUiBackend) desenha pela MESMA
  câmera/renderer do jogo, que tem `ACESFilmicToneMapping` ligado
  (`outdoorLighting`). Cor de INTERFACE é sRGB autorada, NÃO cena — o ACES
  esfria/dessatura. Fix: **`material.toneMapped = false`** nos três materiais da
  UI (box do painel, texto, imagem) — inclusive no `colorNode` custom do painel
  (MeshBasicNodeMaterial), onde FUNCIONA (validado medindo o export). NÃO
  alternar `renderer.toneMapping` por frame: além de desnecessário, arrisca
  recompile de shader → FPS. No DOM (Studio) não ocorre (CSS puro). **Além
  disso:** a opacidade dos widgets tem que casar com o DOM — botão com
  `fillOpacity` < 1 deixa o backdrop claro vazar e LAVA a cor (era um `*0.96`
  fantasma). Regressão travada em `tests/ui/RendererUiBackend.test.ts`
  (toneMapped=false + opacidade).
- **Blend de TRANSPARÊNCIA da UI: linear no native vs sRGB no DOM** (ADR-0105).
  O `WebGPURenderer` do Three blenda num buffer linear interno; o CSS/DOM
  (DomUiBackend, Studio) compõe em sRGB/gama. Medido: scrim `#0a2a3c`@0.6 sobre
  branco = **(170,172,175)** no native (linear) vs **(108,127,138)** no Chrome
  (sRGB). Só translúcidos divergem (opacity < 1: scrim, overlays, botão
  desabilitado); cor OPACA é bit-idêntica. Por isso os menus de resultado/pausa
  saíam "com muito brilho/pouco contraste" no native. NÃO é MSAA/SSAA/HDR/ICC (o
  monitor é sRGB puro; Chrome faz identidade). **RESOLVIDO (ADR-0105):** a UI de
  runtime vai pra uma **RenderTarget própria** do three (escreve LINEAR, sem OETF,
  sem tocar estado global do renderer) e o **blit compõe EM GAMA** sobre o jogo
  (`out = game·(1−a) + OETF(ui/a)·a` — supersample.cpp). O engine entrega a textura
  da RT via `__cortexUiLayer` (navigator.cpp). Medido: scrim (170,172,175)→(108,127,138)
  = DOM; opacos bit-exatos; jogo intacto. **ARMADILHA (tentativa 1 falhou):** togglar
  `outputColorSpace` por frame pra pular o OETF NÃO funciona — o three faz o OETF num
  passe de saída do FRAME INTEIRO (buffer de trabalho linear), então togglar escurece o
  JOGO (o cache de pipeline do host serve o shader do jogo sem OETF de forma
  persistente). Regra geral: **nunca togglar estado global do renderer por frame** (vale
  pra `outputColorSpace`, `toneMapping`, etc. — vaza pro jogo via os caches three×host).
- **MSAA precisa de `resolveTarget`**: com `antialias:true`, o Three renderiza
  numa textura multisampled e resolve pro swapchain via `resolveTarget` no
  color attachment. Sem parsear esse campo (commands.cpp), o antialias vira
  no-op → serrilhado nas bordas.
- **Fullscreen + `SDL_SyncWindow`**: o host abre em fullscreen na resolução
  do desktop (sharp, tamanho fixo). Pega o tamanho de
  `SDL_GetDesktopDisplayMode` (`w * pixel_density`), NÃO de
  `SDL_GetWindowSizeInPixels` — este devolve o tamanho inicial da janela até
  a transição assentar. E chama `SDL_SyncWindow(window)` logo após criar:
  sem ele, o engine cria os alvos a 1280×720 (tamanho de criação) enquanto a
  swapchain assume a resolução do display (1920×1080) → mismatch depth×color
  → crash. `CORTEX_WINDOWED=1` abre em janela pra debug.
- **Bind group liberado no finalizer do GC = PANIC** (SPEC-0202): buffers e
  texturas já tinham destruição adiada (ADR-0153), bind groups não — o
  finalizer podia rodar no meio de um frame cujo pass ainda referenciava o bind
  group, e o wgpu-native aborta (`BindGroup[...] is no longer alive`). Agora
  entram na MESMA fila (`deferReleaseBindGroup`). Apareceu com o editor dentro
  do host (troca de gizmo descarta material), mas vale pra qualquer cena que
  descarte material sob pressão de GC.
- **Veículo raycast PORTADO** (SPEC-0209): `createVehicleController` funciona no
  host — jogo de carro roda no export e no preview nativo. Junto vieram
  `setAdditionalMassProperties`, `isDynamic`/`isFixed`, `numColliders`/
  `collider(i)` + grupos de colisão, `resetForces`/`resetTorques`,
  `setEnabledRotations`, `world.vehicleControllers` e os construtores
  `HTMLElement` & cia no dom-lite. **Falta** o filtro de raycast por callback
  (`updateVehicle(dt, flags, groups, PREDICATE)`): os grupos passam, o
  predicate é ignorado.
- **Raycast de MUNDO portado** (SPEC-0216): `world.castRayAndGetNormal` e
  `castRay`, com `QueryFilter` nativo e `Collider.isSensor()`/`parent()` pro
  `filterPredicate`. **Sem ele o jogo de carro não ANDAVA**: o `followGround`
  lançava exceção todo frame, ela subia até o rAF e abortava o tick INTEIRO —
  carro parado, pickups sem girar e UI sem responder a clique, três sintomas de
  um erro só. Junto vieram `world.gravity`, `getRigidBody`, `removeRigidBody`,
  `RigidBody.mass()` e `wheels`/`wheelCount` do controlador.
  - Quando o `filterPredicate` **recusa** um acerto a busca CONTINUA (origem
    avança além do ponto e relança). Parar na primeira recusa fazia o carro
    **afundar no asfalto**: os gates de checkpoint são sensores SOBRE a pista, e
    o predicate do jogo os recusa.
  - Lição de método: pare de descobrir API faltando um export por vez. Cruze
    TODAS as chamadas `body.*`/`collider.*`/`world.*` do jogo e do engine contra
    o shim de uma vez — foi o que fechou esta lista.
- **Operação nova de corpo = CÓDIGO novo, não função C nova.** `rn_body_set`
  (`what` 0..11) e `rn_body_get` (`what` 0..8; 8 = `isSleeping`, SPEC-0337) despacham por código; o shim
  manda o número e o `rapier.cpp` nem muda. `setEnabled`/`isEnabled` entraram
  assim (SPEC-0314: `bodySet` 11, `bodyGet` 7 — o boot do DDD 61 morria no
  `ParkTrunks`). Cuidado: no `rn_body_set`, código desconhecido cai no `_ =>`, que
  desde a SPEC-0660 não faz nada (antes era setTranslation: shim novo com
  `rapier_native.dll` velha teleportava o corpo pra origem). No `rn_body_get` o
  padrão ainda é a translação. Rebuild do crate é obrigatório (`yarn build:host` já
  faz o cargo antes do CMake), e o export recusa DLL mais velha que o crate.
- **Sonda com `?.()` mente sobre o shim** (SPEC-0337): `b.isSleeping?.()` sem o
  método dá `undefined` e conta TODO corpo como acordado — o R2b culpou o sono
  dos cinemáticos por isso. E cinemático nunca dorme no Rapier mesmo (browser
  e host): o custo real era o broad-phase, resolvido no patch da ADR-0336.
- **O shim do Rapier é dividido** (SPEC-0671): `rapier-compat.js` (corpos, colliders,
  World) instala no `World.prototype` as consultas de `rapier-compat-queries.js`
  (raycast, contatos) e o veículo de `rapier-compat-vehicle.js`. O veículo guarda o
  estado de cada roda por GERAÇÃO (invalidada em `updateVehicle` e nos setters de
  roda): uma chamada `vehicleWheelState` por roda por quadro, não uma por getter.
- **O `rapier-compat` cobre um SUBCONJUNTO do Rapier** (SPEC-0208): o que falta
  aparece só em runtime, como `undefined is not a function` no meio do setup do
  jogo — sem dizer qual função. Foi assim que o `forEachRigidBody` apareceu
  (kart-racer morrendo no `createCar`) e, depois, todo o raycast de mundo da
  SPEC-0216. O controlador de veículo JÁ foi portado (SPEC-0209). Contatos do
  narrow-phase (`world.contactPairsWith`/`contactPair`, manifold só com
  `numContacts`/`contactDist`) vieram na SPEC-0393: a falta deles deixava o DDD 61
  na tela "Aquecendo os gráficos…" (exceção já no 1º tick, sem nenhum quadro).
  Setters de corpo (`setBodyType`, `enableCcd`, `setLinear/AngularDamping`: códigos
  12–15 do `rn_body_set`) e de collider (`setRadius`, `setHalfHeight`, `setDensity`,
  `setFriction`, `setRestitution`: `rn_collider_set`) vieram na SPEC-0394. A falta
  deles matava o tick do DDD 61 ao bater o carro num poste: o caminho só roda
  dirigindo, então rodada a pé não pega. O cruzamento tem que ser **por classe**
  (métodos do `.d.ts` do compat × chamadas do jogo × `Classe.prototype.X` do shim):
  `setFriction` existia só no `ColliderDesc` e um grep por nome não acusava.
  Antes de exportar um jogo novo, cruze TODAS as chamadas `world.*`/`body.*` do
  jogo com o shim de uma vez (grep), em vez de descobrir uma por export.
- **Propriedade faltando no shim NÃO dá erro — escrita vira propriedade JS
  solta.** `world.timestep` não existia: `world.timestep = 1/75` passava calado
  e o passo nativo seguia em 1/60, então o passo semi-fixo do engine
  (`RapierPhysics.advance`, ADR-0257) só funcionava no Studio. Agora é
  getter/setter sobre `rn_world_timestep`/`rn_world_set_timestep`. Método que
  evitaria: para toda propriedade que o engine ESCREVE no Rapier, conferir que o
  shim a define com `defineProperty` — `undefined is not a function` só pega
  método faltando, nunca propriedade.
- **Para saber o que o Hermes tem**, compile um `.js` com o `hermesc`, troque o
  `boot.hbc` de um export por ele e rode: o `print` sai no stdout. Foi assim que
  a hipótese "Hermes não tem `TypedArray.from`" caiu (ele tem).
- **O host só tinha `setTimeout`** — `setInterval` faltava e a chamada
  explodia em runtime (`Property 'setInterval' doesn't exist`), derrubando o
  boot inteiro se acontecesse cedo. Implementado na SPEC-0204 (reagenda ANTES
  de disparar, pra `clearInterval` de dentro do callback funcionar). Ao portar
  código de browser, confira se a API existe no shim antes de assumir.
- **`await import()` não compila no Hermes** (SPEC-0202): `Invalid expression
  encountered` no `hermesc`. O `TauriSceneFileWriter` usa import dinâmico e
  sobrevive ao tree-shaking quando o editor entra no bundle — o `bundle.mjs`
  o substitui por um stub. Qualquer módulo novo com `import()` dinâmico quebra
  o export do mesmo jeito.
- **Preview nativo no Studio: PAUSADO.** O host embutido numa janela da
  IDE (HWND externo, canal de linhas com o Studio e controle de geometria
  da janela) saiu do host — não havia mais nada na main que o usasse. O
  trabalho está preservado na branch `feature/preview-nativo-no-studio`,
  com as specs que o descrevem; retome de lá se o preview voltar.
- **RE-configurar a surface pra outro tamanho = CRASH** ("Invalid surface" no
  `wgpuSurfaceConfigure`, D3D12/wgpu-native). **RESOLVIDO na SPEC-0199**: em vez
  de reconfigurar, o host **RECRIA** a surface a partir do HWND
  (`core::recreateSurface`) — e o QUANDO importa tanto quanto o COMO: a troca
  acontece no início do `acquireSurfaceTexture`, o único ponto **sem textura de
  surface viva**. Foi por isso que tentativas anteriores de recriar falharam:
  aconteciam no meio do frame. Validado com 100 resizes seguidos, sem crash e
  com VRAM estável (975 MB antes e depois). `CORTEX_WINDOWED=1` agora abre a
  janela **redimensionável**; o fullscreen segue de tamanho fixo.
  O host injeta o tamanho no JS (`__cortexWidth/Height`) antes do boot e avisa
  cada mudança por `__cortexResize` (a canvas DOM-lite dispara `resize` e o
  engine reconfigura o renderer). **High-DPI** (`HIGH_PIXEL_DENSITY`) continua
  desligado — depende de re-config e não foi exercitado pela SPEC-0199;
  nitidez em monitor com escala segue resolvida pelo **SSAA** (canvas maior).
- **SSAA usa o modelo de dpr do browser** (ADR-0103), NÃO um innerWidth
  inflado. O host injeta `innerWidth/Height = nativo` (px lógicos) +
  `devicePixelRatio = renderScale`; o three multiplica logical × dpr pro backing
  (= offscreen SS = `gpu.width × renderScale`). Assim o depth (backing) casa com
  o color (offscreen) e a UI, que faz layout em px lógicos, NÃO encolhe.
  - Tentativa 1 (abandonada): `innerWidth = SS`, dpr=1. Casava depth×color mas
    a UI (px absolutos num canvas SS) ficava minúscula depois do downscale.
  - O viewport da UI (`Game.ts`) tem que ser o tamanho LÓGICO
    (`renderer.width/height` = `getSize()`), não `canvas.width` (backing = SS).
  - `__cortexResize` passa o tamanho LÓGICO (nativo); o dpr persiste no three e
    leva pro SS. Passar SS aqui dobraria a escala.

- **SSAA: presente SÓ quando o JS renderizou o frame** (`ssaaPending` em
  host_gpu.h). O `offscreenView` é persistente; se o present blitasse todo frame
  (checando só `offscreenView != null`), o vsync travaria o host em ~60fps MESMO
  sem frame novo — serializando trabalho assíncrono que renderiza pouco (uma
  carga de ~0,7s virava ~18s). `getCurrentTexture` marca `ssaaPending=true`; o
  `presentIfAcquired` só blita/apresenta se está marcado (e limpa). Foi o que
  fazia o "menu congelado mó tempão": o menu criava o offscreen e o `buildScene`
  seguinte ficava gated a 60fps.
- **`cancelAnimationFrame` é obrigatório** (não só `requestAnimationFrame`): o
  `game.stop()`/`GameLoop.stop()` o chama; sem ele dava `ReferenceError` e
  ABORTAVA o teardown de cena (trocar de fase/voltar ao menu). O shim
  (animation_frame.cpp) devolve um id no rAF e o cancela por id.
- **Loop de render durante carga = carga MAIS LENTA** (present = vsync). O loop
  principal do host só bloqueia no `wgpuSurfacePresent` (FIFO/vsync) QUANDO algo
  desenhou no frame; sem render, ele gira livre e pompa timers/microtasks (onde
  o carregamento assíncrono avança) na velocidade máxima. Por isso a tela de
  loading (`runWithLoadingScreen`) desenha SÓ nas trocas de etapa: renderizar
  todo quadro travaria o host em 60 fps e serializaria o `buildScene` (carga de
  ~1,5 s virava ~25 s). O último quadro apresentado fica na tela no intervalo.
- **"Trava depois de N quadros" quase sempre é exceção no tick, não o host**
  (SPEC-0348). Uma exceção em `game.onUpdate`/sistema sobe até o rAF e o tick
  morre sem crash; a mensagem só sai no `error_log.txt` (`[raf] excecao JS`).
  Leia-o antes de suspeitar de shim/render. Se a exceção cai no **1º** tick, o
  jogo nunca sai da tela de carregamento e parece "aquecimento infinito"
  (SPEC-0393). Já o `ReferenceError` de global faltando no boot sai no stdout
  (`[game] ERRO no boot`), não no `error_log.txt`. Caso real: o spike de `SkinnedMesh`
  do DDD 61 buscava ossos por `'Thigh.R'`, mas o `GLTFLoader` sanitiza o nome
  (`PropertyBinding.sanitizeNodeName` tira o `.`) → `ThighR`. Skinning com
  `AnimationMixer` roda no export (120 pessoas, 32 tipos, 20 ossos).
- **Personagem skinado com translação/giro em dobro só no export — RESOLVIDO na engine
  (SPEC-0782).** Com o espelho, o `matrixWorld` vem do C++ e o `SkinnedMesh.updateMatrixWorld`
  do `three` não roda, então o `bindMatrixInverse` (`bindMode` `attached`) ficava com a matriz
  do carregamento (boneco flutuando à frente, de costas, longe da câmera). Hoje o próprio
  espelho (`src/core/sceneMirror/skinBinds.ts`, chamado em `NativeSceneMirror.update` logo
  depois do `api.update`) refaz `bindMatrixInverse = inverse(matrixWorld)` nos skinados
  visíveis — registro O(1) por slot, sem traverse nem alocação por quadro; vale para o render
  nativo e para o `three` em JS no host. Jogo novo **não** precisa mais do remendo
  `scene.onBeforeRender = () => skinRoot.updateMatrixWorld(true)`; quem ainda o tem continua
  igual (idempotente).

## Superfície WebGPU coberta (2026-07-06)

O shim cobre a API que o Three.js WebGPURenderer usa, incluindo:
- **Render**: pipelines (render/compute, + versões async), bind group/pipeline
  layouts explícitos, render pass (color+depth, viewport/scissor,
  draw/drawIndexed, index/vertex buffers), **render bundles**
  (createRenderBundleEncoder/executeBundles — o three gera **mipmaps** com
  eles; sem isso, environment/skybox quebram) e **compute pass**
  (beginComputePass/dispatchWorkgroups).
- **Recursos**: buffers (map/mapAsync/getMappedRange, size/usage), texturas
  (createTexture com width/height/format/mip/sampleCount expostos; views com
  descriptor; samplers), copies (buffer↔buffer, texture↔texture,
  writeTexture, copyExternalImageToTexture).
- **Sinais**: onSubmittedWorkDone, popErrorScope (resolvem sincronamente — o
  host submete/apresenta no mesmo frame).

**Imagens/texturas** (fora do WebGPU): `Image`/`HTMLImageElement` fake
(shims/image.js) — fetch+stb_image, herda de ImageBitmap; é o que faz o
TextureLoader (skybox, environment, cáusticas, backgrounds) funcionar.
Sem ele, TODA textura por URL falhava em silêncio (água/céu sumiam).

**Impossíveis por design (não são shim)**: JIT/eval, WASM (por isso Rapier
é nativo), DOM real com layout/CSS (a UI é a de runtime, ADR-0102). Deltas
visuais restantes são de RENDER (wgpu-native vs Dawn), não de API — o
environment default (IBL do céu) foi adicionado no engine (SceneBuilder)
porque metais ficavam pretos sem ele, o que divergia entre preview e export.

## Como estender (receitas)

**Expor uma API WebGPU nova pro JS** (ex.: `createBuffer`):
1. Escolha o arquivo por responsabilidade (recursos → `device.cpp`;
   gravação → `commands.cpp`; apresentação → `surface.cpp`).
2. Escreva o callback `napi_value fn(napi_env, napi_callback_info)` usando
   `njs::` (unwrapThis pro handle nativo, getNamed* pro descriptor).
3. Enum novo em string? Adicione o par em `enums.*`.
4. Anexe com `njs::setMethod` no objeto certo (device/encoder/pass).
5. Compartilhado entre .cpp? Declare em `internal.h`.
6. Exercite no `boot.js`, recompile (o `.hbc` regenera sozinho) e rode.
7. Atualize a tabela acima se criou arquivo novo.

**Shim de browser novo** (ex.: `performance.now`): arquivo novo em `shims/`
com par `register*()`/`run*()` se precisar de tick do loop; registre no
`main.cpp`.

## Pré-requisitos (toolchain — instalação à parte, NÃO vêm no fetch-deps)

Regra de deps: **libs pequenas e livres** (SDL3, wgpu, hermes, stb, miniaudio,
basisu, NSIS) → `fetch-deps.ps1` (baixadas, pinadas, gitignoradas). **Toolchains
grandes/licenciados** → **pré-requisito**, o dev instala uma vez (não dá pra
vendorizar por tamanho/licença/integração com o VS):

- **Visual Studio / MSVC (x64)** — headers/libs do Windows (build num prompt `vcvars64`).
- **LLVM/clang-cl** (`winget install LLVM.LLVM`) — **compilador OFICIAL do host**
  desde 2026-07-18: o interpretador do Hermes fica ~20% mais rápido que no MSVC
  (fase 1 do teste4: 58-62 → 70-73 fps). Configure com
  `-DCMAKE_C_COMPILER=clang-cl -DCMAKE_CXX_COMPILER=clang-cl` (ainda dentro do
  `vcvars64` — o clang-cl usa headers/libs do MSVC). Os patches de compat do
  hermes moram em `native/patches/hermes-upstream.patch` (fetch-deps aplica).
  Build só-MSVC continua funcionando (fallback), só mais lento.
- **Rust (cargo)** — compila o `rapier-native` (`cargo build --release` lá).
- **Steamworks SDK** (só pro release **PC/Steam**) — baixe em
  partner.steamgames.com (atrás de login de parceiro, como o GDK; **não** vem no
  fetch-deps). Extraia p/ `native/third_party/steamworks` (ou defina
  `STEAMWORKS_SDK`). Habilita overlay/conquistas/cloud via `-DCORTEX_STEAM=ON`.
- **Microsoft GDK** (só pro export **console/Xbox**, M3) — SDK grande (GB+),
  licenciado, integra com o VS. **Público** (`Gaming.Desktop.x64`) cobre todo o
  dev de app-model **sem NDA**; os alvos de console (`Gaming.Xbox.*`) exigem
  **ID@Xbox** + GDKX (sob NDA). Instalação: https://github.com/microsoft/GDK#installation
  (via winget: `winget install Microsoft.Gaming.GDK`). O Studio **detecta** o GDK
  (env `GameDK`/`GRDKLatest`) e orienta — **não** instala.

## Validar uma mudança no export (rodar, logar, capturar)

**Atalho de frente (SPEC-0525):** `native/scripts/setup-worktree.sh <wt>` prepara a worktree
(deps, junção só de `third_party`, **host compilado da própria worktree** — o do checkout
principal pode estar velho: o de 2026-10-09 derruba o DDD 61 no 1º tick, SPEC-0505) e
`native/scripts/check-stage.sh <wt> <tag> [--flag '&k=v']` faz a checagem inteira de uma
sub-etapa do renderer nativo (export, paridade na mesma execução na galeria
`native/fixtures/material-gallery` e no jogo de dia e de noite, fumaça com autopiloto) e devolve
**uma linha** de veredito. Censo do que o renderer nativo cobriria: `?rendererCensus=1`
(+ `native/scripts/perf/census-report.mjs`); WGSL de cada estado do `three`: `?wgslDump=1`.

**⚠️ O export NÃO usa o `vendor/` do jogo.** O `bundle.mjs` resolve
`cortex-game-engine` para o **`src/` do engine do repo de onde o script roda**
(`resolve('src/index-runtime.ts')`). Consequências:

- Re-vendorizar o jogo **não** muda o export — serve pro Studio/`vite dev`.
- Pra testar uma mudança do engine no export, rode o `export-game.mjs` **da
  worktree que tem a mudança**. Em worktree, o host compilado vem por junction
  (`native/build`, `native/third_party`, `native/rapier-native` → repo
  principal); desfaça as junctions antes de apagar a worktree.
- Sem isso o teste mente: dois exports feitos de repos diferentes parecem
  "idênticos" porque os dois usaram o mesmo `src/`, não o código sob teste.

```powershell
node native/scripts/export-game.mjs D:/jogos/<jogo> --out <scratchpad>/dist-<motivo>
```
Nunca exporte por cima do diretório onde o usuário joga (export concorrente
quebra o build dele).

**Ligar o log no export:** `?cortexDebug=` chega pelo `CORTEX_LAUNCH_QUERY` —
o host monta `location.search` a partir dele e o `debug()` (`src/core/debug.ts`)
lê de lá. `console.log` do JS sai no stdout do host, então redirecione pra um
arquivo e leia.

```powershell
$env:CORTEX_WINDOWED='1'                      # janela 1920x1080 (SPEC-0515) em vez de fullscreen
$env:CORTEX_LAUNCH_QUERY='?cortexDebug=1'     # 1/true/* = TODOS os escopos
& "<dist>\launcher.exe" 2>&1 | Out-File "<dist>\run.log" -Encoding utf8
un.log" -Encoding utf8
```
⚠️ Prefira `=1` (todos) a uma lista `a,b`: a filtragem por escopo depende do
`URLSearchParams` do shim e uma lista pode não pegar o escopo esperado — numa
sessão isso fez um probe parecer "não executado" quando só não estava ligado.
Instrumentação temporária: use um escopo próprio (`debug('probe', …)`) e
**remova antes do commit**. No Hermes, `console.log` com muitos argumentos
imprime lixo — monte a mensagem numa template string única.

**Capturar a janela:** use **`PrintWindow` com a flag 2**
(`PW_RENDERFULLCONTENT`) sobre o `MainWindowHandle` do processo `launcher`. Ela
captura **só a janela do jogo, mesmo atrás de outras janelas e sem foco** — que
é o comportamento certo quando o usuário está usando a máquina. Não use
`CopyFromScreen` (pega o que estiver por cima: já capturou o navegador do
usuário) nem `SetForegroundWindow` (o Windows costuma ignorar) nem `SendKeys`
(cai na janela errada). O launcher iniciado em background é reportado como
**exit 255 mas segue vivo**; espere em loop pelo `MainWindowHandle` (a janela
sobe depois da splash + assets) e só então capture. Artefatos de validação vão
pro `.cortex/` do jogo.

## Build & run

```powershell
powershell -File native/scripts/fetch-deps.ps1   # 1x (baixa deps pinadas)
# num prompt com vcvars64:
cmake -G Ninja -S native -B native/build -DCMAKE_BUILD_TYPE=Release `
  -DCMAKE_C_COMPILER="C:/Program Files/LLVM/bin/clang-cl.exe" `
  -DCMAKE_CXX_COMPILER="C:/Program Files/LLVM/bin/clang-cl.exe"
cmake --build native/build
native/build/cortex_host.exe
```

⚠️ **O compilador oficial do host é o `clang-cl`, e ele precisa vir por caminho
COMPLETO** — não está no PATH do `vcvars64`, e omitir os dois `-DCMAKE_*_COMPILER`
faz o CMake escolher o `cl.exe` da Build Tools sem avisar. Aí você valida num
compilador diferente do que gera o release (as flags `/EH` por arquivo do
ADR-0172, por exemplo, não significam o mesmo nos dois). Trocar de compilador
depois exige **apagar a pasta de build**: o CMake recusa mudar
`CMAKE_CXX_COMPILER` num cache já existente.

**Release Steam (PC)** — opt-in, exige o Steamworks SDK (pré-requisito acima):
```powershell
cmake -G Ninja -S native -B native/build-steam -DCMAKE_BUILD_TYPE=Release -DCORTEX_STEAM=ON `
  -DCMAKE_C_COMPILER="C:/Program Files/LLVM/bin/clang-cl.exe" `
  -DCMAKE_CXX_COMPILER="C:/Program Files/LLVM/bin/clang-cl.exe"
cmake --build native/build-steam   # linka steam_api64; copia dll + steam_appid.txt (480 dev)
```
**NÃO existe `-DCORTEX_STEAM_APPID`** (ADR-0174): o app id é DADO do jogo, lido do
`cortex.json` em runtime — um mesmo host serve qualquer título. Aqui se decide só
se o SDK é linkado. Com o cliente Steam aberto: `[steam] init OK (app N)`.

**App id do jogo:** *Configurações do jogo* no Studio → campo **Steam App ID**,
gravado como `steamAppId` no `cortex.json` do projeto. Sem ele o export `--steam`
FALHA (é o portão). Use 480 (Spacewar) pra testar.

**Onde o SDK mora (ADR-0176).** A licença da Valve proíbe publicar o SDK e este
repo é público — então ele vive em `BuuhV-Projects/cortex-steamworks-sdk`
(**privado**) e chega ao CI por uma *deploy key read-only* (secret
`STEAMWORKS_SDK_KEY`), clonado em `native/steamworks-sdk` e apontado pela env
`STEAMWORKS_SDK`. A versão é **pinada como toda dep**:
`native/steam/sdk-version.txt` diz qual (`1.65`) e o checkout usa a tag
`v<versão>`. Atualizar o SDK = bumpar esse arquivo (commit `fix:`/`feat:` já
publica release do engine). Localmente nada muda: quem tem o SDK em
`native/third_party/steamworks` (baixado do site) segue igual.

Com isso o **CI compila o host Steam** e o `electron-builder` o embarca em
`native/build-steam`, ao lado do desktop — o **Studio instalado passa a exportar
pra Steam**. Sem a secret (fork/PR de terceiro) o passo é pulado e o instalador
sai sem esse host: o export erra com mensagem clara, mas o CI não fica vermelho
(`ensure-host-dirs.mjs` garante a pasta pro electron-builder não abortar).

**Watcher:** `steam-sdk-watch.yml` roda diário, lê o feed **público** de anúncios
do grupo *Steamworks Development* e abre uma issue quando sai SDK novo. O
download não é automatizável (login de parceiro com 2FA) — só a detecção.

**Export modo Steam:** `node native/scripts/export-game.mjs <gameDir> --steam`
usa o host `build-steam`, inclui a `steam_api64.dll` e propaga o `steamAppId` pro
`cortex.json` do build. **Recusa exportar** se o projeto não declarar app id. O
`steam_appid.txt` (dev) NÃO vai no release — ele sobrepõe o id que o cliente Steam
informa, e a Valve manda tirar. Sem `--steam` é o export desktop normal, e o campo
some do `cortex.json` do build.

**Capacidades no jogo (SPEC-0175):** conquistas, stats, overlay, jogador e idioma
via a fachada `Steam` do engine (`src/core/steamworks.ts`) sobre as globais
`__cortexSteam*` (`native/src/shims/steam_api.cpp` → `core/steam_stats.*` e
`core/steam_user.*`). Fora do export Steam tudo vira no-op — o mesmo bundle roda
no PC puro. **Save na nuvem:** Steam Auto-Cloud, sem código — os saves já vão em
`SDL_GetPrefPath(<id>, "saves")`; no painel use Root `WinAppDataRoaming`,
Subdirectory `<id do jogo>/saves`, Pattern `*`.

**Upload (SteamPipe):** `node native/scripts/steam-upload.mjs <distDir> --depot <id>`
gera o `app_build.vdf` e chama o `steamcmd`. O app id sai do `cortex.json` do
PRÓPRIO build — não há como subir um artefato pro app errado. `--dry-run` imprime
o `.vdf` sem subir; `--branch <nome>` publica no branch (o `default` é recusado de
propósito — publique pelo painel); `--user <login>` usa a sessão do steamcmd
(senha nunca vai por argumento). O binário sai de
`third_party/steamworks/tools/ContentBuilder/builder/` ou do PATH. (Registro do
app + o Steam Direct de US$100 + a página da loja são no Steamworks; parte sua.)

**App model do GDK (M3)** — opt-in, exige o GDK instalado (pré-requisito acima):
```powershell
cmake -G Ninja -S native -B native/build-gdk -DCMAKE_BUILD_TYPE=Release -DCORTEX_GDK=ON
cmake --build native/build-gdk   # linka xgameruntime.lib; XGameRuntimeInitialize no boot
```
O CMake acha a maior versão do GDK em `C:\Program Files (x86)\Microsoft GDK\*\windows`.
Compila+linka e o `XGameRuntimeInitialize` retorna OK no desktop.

**Empacotar como app GDK** (`MicrosoftGame.config` + logos):
```powershell
node native/scripts/gdk-package.mjs <layoutDir> "<AppName>" <exe.exe>  # gera config + logos
# valida (config-level): makepkg validate /d <layout> /pd <out>
# registrar p/ rodar (dev): wdapp register <layout>\MicrosoftGame.config
```
`gdk-package.mjs` gera um `MicrosoftGame.config` válido (Identity/Executable/
ShellVisuals + `<DesktopRegistration><DependencyList><KnownDependency VC14>` — o
VC++ Redist que o exe/dlls puxam) + logos placeholder nas dimensões exatas que o
validador exige (Square44/150/480, StoreLogo 100², Splash 1920×1080).

**✅ App model validado de ponta a ponta no PC (sem NDA):** `wdapp register` do
loose layout → rodar o exe → `XGameRuntimeInitialize OK` + **package identity**
(`XPackageGetCurrentProcessPackageIdentifier`). Com identidade, XUser/XGameSave/
achievements passam a funcionar. (`wdapp register` exige **Modo de Desenvolvedor**
ligado; `wdapp unregister <id>` desfaz.)

**XGameSave** (`user_storage.*`): o backend de save já tenta o XGameSave sob GDK
(`XUser` + `XGameSaveFilesGetFolderWithUi`) e **cai pro arquivo** sem SCID/usuário
— validado: compila+linka e faz fallback no dev PC (log `[storage] XGameSave
indisponível`). Ativa com um **título configurado** (SCID via `CORTEX_SCID`) +
usuário Xbox assinado (Partner Center/ID@Xbox).

**Portões/próximos:**
- **Binary scan** (`makepkg validate`): o exe precisa do **build platform completo
  `Gaming.Desktop.x64`** (props do GDK: extension libs, flags) — hoje é CMake plano
  linkando só o `xgameruntime.lib`. **Próximo passo técnico** (antes de XGameSave).
- **`makepkg validate` completo** (submission validator) precisa de `XtfApi.dll`
  (tooling de console, não vem no GDK **público**).
- **Console** (`Gaming.Xbox.*`): ID@Xbox + GDKX (NDA) + o backend gráfico D3D12X
  (risco nº 1 — wgpu não serve lá).

Saída esperada hoje (M0, Marco C): janela com triângulo violeta, e no console
`[js] [boot] pipeline criado — WGSL compilado no backend D3D12`.

**Env vars do host** (export/atalho ou debug):
- `CORTEX_WINDOWED=1` — abre em janela (padrão é fullscreen na resolução do desktop).
- `CORTEX_WINDOW_SIZE=<L>x<A>` — tamanho da janela do modo `CORTEX_WINDOWED` (SPEC-0455; padrão 1920x1080 (SPEC-0515), limites 320x200 a 7680x4320; parser puro em `core/window_size.h`). O alvo de desenho é janela × `CORTEX_RENDER_SCALE` (1920x1080 → 3840x2160).
- `CORTEX_RENDER_SCALE=<n>` — fator de SSAA (ADR-0103). Padrão `2.0`; `1.0`
  desliga; teto `4.0`. Regula nitidez do contorno × custo de fill-rate.
- `CORTEX_LAUNCH_QUERY=<query>` — vira `location.search` (deep-link de fase, ex.:
  `?level=fase-1`); vazio = fluxo normal (menu).

## Estado e próximos marcos

**M0 CONCLUÍDO em 2026-07-05** — conceito CortexNative validado de ponta a
ponta: Three.js WebGPURenderer renderizando cubo girando (MeshNormalMaterial,
depth, perspectiva) em bytecode Hermes sobre D3D12, sem browser.

- ✅ A: janela SDL3 + clear via WebGPU nativo (D3D12)
- ✅ B: Hermes embutido (bytecode .hbc), JS comanda o frame
- ✅ C: triângulo WGSL 100% definido em JS via navigator.gpu
- ✅ D: vertex buffer + uniform + bind group (triângulo girando)
- ✅ E: **cubo do Three.js girando** — bundle esbuild+Babel do three/webgpu,
  prelude de shims JS, layouts explícitos, depth texture, index buffer,
  viewport/scissor, mapeamento de buffer, error scopes

Limitações conhecidas: mapAsync (readback) e copyTextureToTexture não
existem; MSAA não testado.

**M1 — engine cortex completo no host**, validado com o jogo real teste4.
Plano completo com inventário e ordem de ataque:
`docs/cortex-native/m1-inventario-teste4.md`. Estado:
- ✅ Frente 1 — event bus (CustomEvent via document) + DOM-lite inerte
- ✅ Frente 2 — input: keydown/keyup/pointer SDL→JS (validado com tecla real)
  + Gamepad API standard sobre SDL_Gamepad
- ✅ Frente 3 — fetch/assets: GLB do kit do teste4 renderizado COM textura
  (files.cpp + stb_image + writeTexture/copyExternalImageToTexture +
  TextDecoder/atob/Blob/createImageBitmap em JS)
- ✅ Frente 4 (core) — Rapier NATIVO: crate Rust `native/rapier-native`
  (C ABI achatada, scratch compartilhado) + shims/rapier.cpp + adaptador
  `rapier-compat.js` com a forma da API compat (o bundle aponta o import
  do @dimforge/rapier3d-compat pra ele). Smoke: bola repousa no chão.
  **Pendências**: DynamicRayCastVehicleController (carro) e
  setAdditionalMassProperties — lança erro claro se usados.
- ✅ Frente 5 — áudio: decode via miniaudio (wav/mp3/flac, pinado) +
  playback por streams SDL3 (gain/pitch nativos, loop realimentado por
  frame); WebAudio-lite em JS com a forma que o THREE.Audio usa.
  OGG via stb_vorbis e atenuação por distância do PannerNode (SPEC-0700).
  **Pendência**: pan estéreo (ganho por canal no host).
- ✅ Frente 6 — **UI de runtime (ADR-0102) implementada e provada no jogo**:
  `src/ui/runtime/` no ENGINE (UiLayer + Panel/Label/Button ancorados, foco
  d-pad/setas NA API, `game.ui`) com DomUiBackend (Studio) e
  RendererUiBackend (host: cena ortográfica + `__cortexRasterText` via
  stb_truetype/Roboto pinada; **descarte de textura ADIADO 2 frames** —
  dispose imediato derruba o frame em voo). teste4 migrado (MainMenu +
  HUD do RushSystem): menu navegável e HUD ao vivo no host (screenshots).
  LoadingScreen (createLoadingScreen) e DialogueUI (createUiDialogueUI +
  opção `ui` no startDialogue — escolhas navegáveis por d-pad/A) migrados;
  Speedometer fica pós-M1 JUNTO do vehicle controller (só tem uso com carro
  e precisa de widget de imagem/rotação). Pendência menor: texto maior que
  o botão não recorta.

**TESTE PRÁTICO (2026-07-05): o teste4 REAL é JOGÁVEL no host.** Pipeline:
`node native/scripts/bundle.mjs <out> D:/jogos/teste4/main.ts` (CORTEX_LEVEL
opcional pula o menu) → hermesc → `cortex_host.exe D:\jogos\teste4`.
Menu nativo navegável → fase com visual COMPLETO (texturas embutidas via
URL/objectURL; blend ok) → HUD ao vivo (moedas/cronômetro).

**M1 CONCLUÍDO (2026-07-06).** Export empacotado:
`node native/scripts/export-game.mjs <gameDir>` → `<gameDir>/dist-native/`
com `<jogo>.exe` + dlls + Roboto + boot.hbc (-O) + assets/ + scenes/*.json —
validado: teste4.exe roda STANDALONE da pasta dist. Re-vendor de projeto:
build:engine completo + tsc → copiar dist-engine/* e .d.ts conforme
VENDOR_TYPE_MODULES (o teste4 já recebeu os tipos da UI).
Pós-M1 (feito): **save persistente no host** — `localStorage` sobre
`user_storage.*` (`SDL_GetPrefPath`), SPEC-0106. O `SaveGame` do teste4
(progressão da spec 0003) agora persiste entre sessões no `.exe`.
Pós-M1 (feito): **export nativo embarcado no Studio Windows** (TDR-0003) — o
`.exe` instalado exporta nativo sem dev. O host compilado + o toolchain de
export auto-contido (`native/export-toolchain/`) + o `src/` da engine vão no
instalador via `electron-builder.json#win.extraResources`; o CI (composite
`.github/actions/build-native-host`) compila o host no runner Windows
(Rust+MSVC+Ninja/CMake → `fetch-deps` → `cargo` → `cmake`) antes do
`electron:build`. macOS/Linux ficam sem export nativo (host é D3D12/Windows).
Desde o **TDR-0005** essa mesma composite roda também **antes do merge**, no
workflow `.github/workflows/pr.yml` (trigger `pull_request` pra `main`): o job
`native-host` compila o host no runner Windows e, logo depois, builda e executa
o alvo puro `cortex_host_tests` (TDR-0004) — os testes do C++ deixaram de
existir só no `yarn test:native` da máquina do dev. O host Steam não entra no
PR (é um segundo build completo, e a secret não existe em fork).
Pós-M1 (feito): **instalador PC** — `native/scripts/make-installer.mjs` empacota
o `dist-native/` num `<jogo>-setup.exe` (NSIS portátil do fetch-deps; template
estático `installer.nsi` com valores por `/D`). Instala POR USUÁRIO
(`%LOCALAPPDATA%\Programs\<app>`, sem admin): atalhos + Adicionar/Remover +
desinstalador. Também: **KTX2** cozido no export (ADR-0108) e save persistente
(SPEC-0106/0107).
Pós-M1 (aberto): Speedometer+vehicle controller; espacialização do Panner;
mapAsync/copyTextureToTexture/MSAA; formatos BC no host (VRAM); persistência no
CONSOLE (trocar o backend de user_storage por XGameSave).

Build do Rapier nativo: `cargo build --release` em `native/rapier-native/`
(1x; o CMake linka `target/release/rapier_native.dll.lib` e copia a dll).
