# Arquitetura do cortex-game-engine — como tudo se conecta

> **Fonte de verdade viva.** Este doc descreve como as peças do engine + IDE se
> encaixam (o "porquê" e o "como se conecta", não a API detalhada). **Leia antes de
> mexer numa área; ATUALIZE ao mudar a arquitetura** (novo subsistema, mudança de
> fluxo, nova armadilha). Detalhes finos de decisão ficam nos ADRs (`docs/adrs/`) e
> TDRs (`docs/tdrs/`); a API pública em `engine-api.md` (curada) e `api/` (gerada).

## 1. Visão geral

Dois artefatos: o **engine** (biblioteca, roda no jogo) e o **IDE/studio**
(Electron, edita o jogo). O engine é **vendorizado** dentro de cada projeto
(ADR-0009): o projeto importa `cortex-game-engine` de `vendor/cortex-game-engine/`,
sem `npm install`.

```
 IDE (Electron)                     PROJETO DO JOGO (vendoriza o engine)
 ┌─────────────────┐  postMessage   ┌──────────────────────────────────────┐
 │ Painéis nativos │◀──ADR-0056────▶│  Game ── GameLoop ── World (ECS)      │
 │ (Hierarquia/    │   (ponte)      │   │                     │             │
 │  Inspector/Chat)│                │   │   buildScene(defs, overlay)       │
 │ electron/main   │  cria/vendor   │   │     · level.json (DADO da cena)   │
 │  (fs, IPC)      │───────────────▶│   │     · scene-data.json (overlay)   │
 └─────────────────┘                │   └── attachEditor (F2, só em dev)    │
                                     └──────────────────────────────────────┘
```

**Princípio central:** a **cena é DADO** (`level.json`), não código. O `buildScene`
é o **único ponto de instanciação**. O editor escreve um **overlay** que **vence**
o código/JSON. Lógica de jogo vive em `Systems`/`Components` (ECS).

## 2. Núcleo ECS (`src/ecs/`)

- **`Entity`** — id + um `Map<string, Component>`. A chave é `component.type` =
  **`constructor.name`** (string). `getComponent(Classe)` busca por `Classe.name`.
- **`Component`** — só dados. ⚠️ **NÃO crie um campo chamado `type`** — sombreia o
  getter `type` da base (a chave do ECS) e a entidade some das queries.
- **`System`** — `requiredComponents` (vazio = todas), `priority` (ordem crescente),
  `update(entities, dt)`. `pauseWhen = () => game.editorActive` pausa no editor.
  ⚠️ O `World` lê só o campo `system.pauseWhen`: sistema que recebe `options.pauseWhen`
  deve ligá-lo **ao vivo** (`() => this.options.pauseWhen?.()`), não copiar no construtor —
  senão trocar a pausa depois (menu do jogo) se perde (SPEC-0306, `VehicleControlSystem`).
- **`World`** — guarda entidades/sistemas; `tick(dt)` roda cada sistema com as
  entidades que casam `requiredComponents`. `query(...classes)`, `hasSystem`.
  O perfil por sistema (`enableSystemProfile`, SPEC-0236) acumula por
  `system.profileLabel ?? constructor.name`: todo sistema da engine declara o seu
  `profileLabel`, senão o bundle minificado mostra `fx`, `DBe`… (SPEC-0671).
  A consulta do `tick` fica em cache por `requiredComponents` e só remonta quando a
  estrutura muda (entidade criada/destruída, componente adicionado/removido — o contador
  de `ecs/structureVersion.ts`; ADR-0676). ⚠️ O array que o `update` recebe é
  **compartilhado** entre sistemas e quadros: não mute (`world.query` público continua
  devolvendo array novo). É o único contador de estrutura (SPEC-0673/0674/0675 usam o mesmo).
  O `Object3DSyncSystem` (SPEC-0673) guarda os pares Transform × Object3D enquanto o array
  não troca e só escreve no `Object3D` o que difere do transform (sem recalcular quaternion
  em entidade parada). Entidade **congelada** (`Object3DComponent.frozen`, SPEC-0684) fica fora
  dos pares: o `mergeStaticScene` congela, depois de fundir, as estáticas que tratou como
  cenário (classificação única em `scene/staticClassification.ts` + `components/staticEntity.ts`).
  O `freeze` sincroniza uma vez antes de tirar do laço; `Object3DSyncSystem.unfreeze` devolve; ganhar
  componente fora do conjunto estático descongela no `_rebuild` (conferido por
  `Entity.componentsVersion`, só na troca de estrutura). Sem merge (browser/Studio), nada congela.
- **Passo máximo (`World.maxStepMs`, ADR-0832/SPEC-0833, opt-in)** — `Infinity` por padrão: o `tick` entrega o
  quadro inteiro (até 100 ms, teto do `GameLoop`). Com um valor finito (`game.world.maxStepMs = 1000 / 60`), o quadro
  longo vira até 8 passos iguais e **todos os sistemas rodam uma vez por passo**: a simulação não muda com o fps.
  Sem isso, a 10 fps o pulo do `PlatformerPhysicsSystem` sobe um terço a menos e a queda atravessa plataforma fina.
  `onUpdate`/`onLateUpdate` continuam por quadro.
- **Ordem do frame no `Game`** (SPEC-0351): input → `onUpdate` → `world.tick` →
  `onLateUpdate` → UI → editor → render. Quem anda o personagem é System (dentro do
  `world.tick`): lógica do jogo que **lê** esse movimento (animar pelo passo, seguir um
  corpo) vai no `onLateUpdate` — no `onUpdate` ela vê o frame anterior, e num engasgo o
  corpo pula antes do que depende dele.
  Dentro do `world.tick`, **quem move vem antes do `Object3DSyncSystem` (10)**: o
  `ThirdPersonControlSystem` roda em 6 (SPEC-0352) — em 20, a câmera saía do transform
  novo e o boneco desenhado do antigo, e num engasgo o personagem tremia na tela.

### 2.1 Scripts anexáveis (MonoBehaviour — ADR-0085/0086)

Camada de **comportamento por objeto** em cima do ECS: `ScriptBehavior`
(`onStart/onUpdate(dt em s)/onDestroy` + `static fields` editáveis no Inspector) →
`ScriptComponent` (N slots por nó) → **`ScriptHostSystem`** instancia/roda (pausa no editor).
O jogo **auto-registra** a pasta `scripts/` no boot (SPEC-0096):
`registerScripts(import.meta.glob('./scripts/*.ts', { eager: true }))` — o nome no
Inspector/cena é o **nome do arquivo** (estilo Unity; `static scriptName` sobrepõe,
`class.name` só em arquivo multi-script — minifica em prod!). `registerScript(nome,
classe)` manual continua valendo. Nó declara `scripts: [{ type, fields }]` no
`level.json`; overlay `data.scripts[id]` vence. ⚠️ O nome do script é DADO persistido —
renomear arquivo/scriptName exige atualizar as cenas que o usam.

**Ciclo de vida (ADR-0143):** Play instancia → `onStart` → `onUpdate`; **Stop DESTRÓI**
(`onDestroy` + descarte da instância) e o Play seguinte recria com estado limpo, como na
Unity. Por isso o `ScriptHostSystem` **não usa `pauseWhen`** (o `World` pularia o sistema e
ele não veria a transição) — o gate é o `isEditing` do construtor; não sete `pauseWhen`
nele. Efeito colateral que sai do script (material, textura, listener no `document`) tem
que ser desfeito no `onDestroy` — senão vaza pro modo edição. Para o caso mais comum,
"este mesh não é chão/parede", use **`this.disableRaycast()`**, que a base restaura
sozinha no Stop.

**Quando usar System (ECS) vs Script** (regra de ouro — detalhe no ADR-0086):
- **System** = simulação/infra pra **muitas** entidades, reutilizável, sensível à ordem do
  frame/física, ou que roda no editor (física, câmera, render, character, **veículo**). É o
  "built-in" estilo Rigidbody/WheelCollider.
- **Script** = comportamento **de UM objeto**, específico do jogo, anexável/configurável no
  Inspector, roda só no Play (porta, NPC, invocar carro, soco). Era a cola do `main.ts`.
- **Híbrido** (carro): simulação = System (`setupVehicle`/`VehicleControlSystem`); orquestração
  = Script (`CarroController`). Não fragmentar em micro-scripts.

**Handoff script↔infra:** scripts não têm args de construtor → o boot expõe handles em
`object3d.userData` (ex.: `cortexCarRig`, `cortexControl`) e o script lê; infra→script via flag
no rig. Genéricos: `this.ctx` (world/input/gamepad/scene/camera), `this.object3d`, `world.query`.

⚠️ **Módulo público novo** (incl. um System/Component novo do engine): além de exportar no
`index-runtime.ts` + `docs:engine`, **registre em `VENDOR_TYPE_MODULES`** (`electron/main/vendorTypeModules.ts`),
senão o **editor do Studio** não resolve o tipo (runtime funciona, IntelliSense não).

## 3. Cena data-driven (`src/scene/`)

- **Superfícies toon e céu (SPEC-0195):** `preserveGloss` mantém clones PBR em
  superfícies metálicas/polidas dentro do preset toon (contornos preservados).
  Céu da cena: cor → degradê (`skyTop`…) → HDRI (`hdri`, fundo + IBL); por cima,
  `outdoorLighting.skybox` (panorama PNG/JPG, só fundo; luz com `skyboxLighting`,
  ADR-0295). O template de projeto novo traz `assets/sky/ceu-tropical.png`.
  O skybox gradiente segue equirectUV: V=0 chão, V=1 zênite; não inverter as linhas
  da DataTexture sem também mudar sua convenção de amostragem.
  Seu panorama é 2:1, altura mínima 32: PMREM deriva a resolução da largura / 4;
  uma textura 1×N é inadequada para a geração de reflexos.

- **Preset de material é COMPARTILHADO (`Materials.ts`, SPEC-0196):** o
  `applyMaterial` cacheia o material derivado por (material de ORIGEM × config) e
  a rampa de tom por config. Malhas que vieram do mesmo `.glb` (o cache do
  `loadGLB` compartilha material entre os clones) e têm a mesma config apontam
  pro MESMO material. Isso não é só memória: material único por malha multiplica
  bind groups por frame e **neutraliza o `mergeStaticScene`**, que agrupa por
  material. Medido no `kart-racer`: 1816 → 1102 materiais e 989 → 2 texturas de
  rampa. Consequência: mutar uma propriedade do material FORA do `applyMaterial`
  afeta todos que compartilham — o caminho suportado é aplicar uma config nova.
  Ciclo de vida: preset e rampa nascem `userData.cortexCached` (o
  `Scene.disposeAll` preserva) e saem no `clearSceneAssetCaches`.

- **Ajuste PBR opt-in (`pbrTuning.ts`, SPEC-0781):** `{ type: 'standard' }` aceita
  `roughness`/`metalness`/`normalScale` (multiplicam o material ORIGINAL; os dois
  primeiros limitados a [0, 1]) e `envMapIntensity`/`aoMapIntensity`/`anisotropy`
  (valores). Sem campo = `clearMaterial`, exatamente como antes. Com campo, vira
  preset do mesmo cache (origem × config), só em `MeshStandardMaterial`/Physical
  (os outros materiais ficam intactos). A anisotropia usa uma cópia da textura por
  (textura × valor), residente e despejada junto dos presets. O padrão da cena é
  `materialDefaults` no `level.json`, resolvido por `withMaterialDefaults(defs)`
  (`materialDefaults.ts`) ANTES do `buildScene`: preenche o `material` dos nós
  `model` que não têm `material` próprio. O overlay vence o nó, que vence a cena.
  ⚠️ Rodar depois do build não serve: no host nativo a fusão estática já agrupou
  por material. Ainda não é chamado pelo `buildScene`: o jogo chama. Nativo:
  roughness/metalness/normalScale são params do `standard` (WGSL igual) e a
  anisotropia vem do sampler do three. `envMapIntensity` ajustado recusa
  (`standard:envMapIntensity`), porque o host não desenha o reflexo do ambiente.
  `aoMapIntensity` só age com `aoMap`, que o classificador já recusa.

- **Shadow caster culling (`ShadowCasterCulling.ts`, SPEC-0197):** com CSM a
  cena é percorrida uma vez por cascata — cada malha custa `1 + N` draws/frame.
  O filtro tira do shadow pass quem tem tamanho angular (`raio ÷ distância da
  câmera`) abaixo de `outdoorLighting.shadowCasterMinRatio` (default 0.05; `0`
  desliga). Roda dentro do `CameraFollowingCSM.updateBefore`, a cada
  `SHADOW_CULL_INTERVAL` frames — é o único ponto que vê a câmera DO FRAME, o
  que faz valer também no editor F2. **A autoria vence**: o `castShadow` do nó
  fica em `userData.cortexShadowAuthored` e o filtro só tira, nunca dá. Skinned
  e `InstancedMesh` ficam de fora (bounding sphere não descreve o conjunto).
  Medido no `kart-racer`: 2807 → 1966 draws, sem diferença visível.

- **CSM escalonado (`scene/CameraFollowingCSM.ts`, SPEC-0675):** sem espelho nativo
  (Studio/navegador), a cascata 0 redesenha todo quadro e as distantes a cada
  `shadowFarCascadeInterval` quadros (default 2), revezando. A cascata que pula fica
  com mapa e `shadow.matrix` do mesmo quadro anterior (o `three` só recalcula a matriz
  no `updateShadow`). Desde a SPEC-0690 o passe nativo (`scene/csm/CsmNativePass.ts`)
  aplica o mesmo intervalo: o `updateMatrices` só roda dentro do desenho da cascata, e o
  receptor nativo guarda a matriz do último desenho. ⚠️ Cascata nunca desenhada ou
  recusada no último quadro é desenhada no quadro corrente (`!receiver.enabled`), senão
  a faixa distante amostraria mapa vazio.

- **Pré-aquecimento de pipeline (`Renderer.precompile`, SPEC-0196):** o three
  compila o pipeline na PRIMEIRA aparição de cada material — numa largada de
  corrida, tudo no mesmo frame (o travadinho ao iniciar). O `buildScene` chama ao
  final (opt-out `opts.precompile`); pro que o jogo cria depois do build (carros
  montados por código), chame `game.precompile()` ainda sob o loading.
  **`game.precompile()` desenha UM QUADRO REAL (ADR-0262)**, com tudo visível e
  sem culling, pelo caminho de render do jogo. O `compileAsync` (que o
  `Renderer.precompile` e o `buildScene` usam) tem três defeitos medidos no host:
  leva segundos (um objeto por quadro), compila `side=2` para transparente de
  duas faces quando o render usa dois passes (`side=1` e `side=0`), e compila
  para um alvo só. A chave de pipeline inclui formato/amostras/espaço de cor do
  alvo: um efeito de pós que desenha a cena num `pass()` próprio recompila a
  cena inteira na primeira vez que liga — force-o e aqueça de novo.
  **No navegador o quadro cria os pipelines em PARALELO (ADR-0310 / SPEC-0309):**
  `drawWithParallelPipelines` troca `_pipelines.updateForRender` do three por
  `getForRender(ro, promessas)` só durante o quadro — cada pipeline vira
  `createRenderPipelineAsync`, todos no mesmo quadro — e o `precompile()` espera
  as promessas. Antes o Chrome compilava em série DEPOIS do retorno e o 1º quadro
  do jogo congelava atrás (DDD 61: ~6 s). Host nativo: síncrono, como antes.
  **Armadilha (SPEC-0617):** só os objetos da cena aquecida ficam assíncronos. Os
  renders internos do three (panorama→cubemap do fundo, PMREM, transformação de
  cor) rodam em OUTRA cena, uma vez só; assíncronos, eram pulados e o céu ficava
  preto em cache.
  **Armadilha do renderer próprio (SPEC-0585):** o espelho de cena e a projeção
  em C++ só se instalam no 1º tick do loop. Um `precompile()` chamado antes do
  `start()` (o DDD 61 faz assim) desenhava o aquecimento todo pelo three, e os
  pipelines do renderer próprio nasciam nos primeiros quadros do jogo e em
  pools escondidos ao longo da partida. Com `?nativePrecompile=1` o
  `precompile()` instala e atualiza o espelho antes do quadro, e depois dele
  `precompileNative` percorre a cena inteira (visível ou não) e cria a receita
  de cada malha elegível em todos os passes.
  **Armadilha 2 (SPEC-0653):** o espelho também não se instalava sob
  `setLoading(true)` — e é aí que o template e os jogos chamam o `precompile()`.
  O aquecimento ia todo pelo three: no Port Hollow, ~290 ms por pipeline no host
  (um shader por `InstancedMesh`) e minutos de tela parada. Agora o quadro de
  aquecimento instala o espelho mesmo na carga (`canInstallSceneMirror`) e, no
  host, desenha antes um quadro de preparo sem casters (`withoutShadowCasters`):
  o three cria o mapa de sombra vazio e o passe em C++ assume a sombra no quadro
  revelado (senão ele devolvia com `sem-mapa` e o three sombreava a cena inteira).
  **Armadilha 3 (SPEC-0658):** o host recompõe a matriz de cada nó pelo TRS local
  que o espelho manda. Nó com `matrixAutoUpdate = false` e pose escrita direto em
  `matrix` (as peças avulsas das células de fusão do Port Hollow) tinha TRS
  identidade e caía na origem do mundo — só no export. O espelho agora decompõe a
  `matrix` desses nós (build e sincronização); escrever em `matrix` depois do
  install não suja o nó.
  **Com o editor (F2) ativo, `game.precompile()` não faz nada (SPEC-0657):** no
  Port Hollow o quadro de aquecimento custava ~40 s a cada reload no Studio, sem
  largada nenhuma pra proteger. O preço é travar no 1º Play dentro do editor —
  pra medir travada de largada, boote com `?play=1`.

- **Acabamento toon (`Materials.ts`, SPEC-0194):** `shading: 'cel'` usa dois
  patamares e uma transição curta filtrada na rampa de luz. Sem o campo, mantém
  as bandas antigas. Schema/Inspector/overlay preservam o modo; `gradientSteps`
  só controla o modo `bands`. Reutiliza `MeshToonMaterial` e suas sombras.

- **Contornos toon/unlit (`Materials.ts`, SPEC-0193):** cascas TSL deslocadas
  pela normal em unidades de mundo, sem escalar geometria ou alterar bounds.
  `cortexOutline` exclui cascas de picking, sombras e trimeshes do Rapier.
  `cortexMaterialConfig` guarda o preset efetivo para partes carregadas depois
  (ex.: rodas de garagem). O swap preserva emissão/alpha/mapas do asset e libera
  apenas os recursos que criou; texturas originais continuam compartilhadas.

- **`SceneDefinition`** (Zod) — o schema do `level.json`: nós `model`/`primitive`/
  `mesh`/`light`/`water`/`background`/`sprite`/`terrain`, cada um com campos
  (`transform`, `collider`, `player`, `character`, `rapierBody`, `material`,
  `matte`, …). O nó **`mesh`** é a malha de blockout editável (ProBuilder, SPEC-0071):
  carrega uma **receita de forma** (`shape`) OU geometria explícita
  (`positions`/`faces`); ver §11.
- **`buildScene(scene, defs, opts)`** — **único ponto de instanciação**. Instancia
  os nós (via `instantiate`), aplica `place`, resolve os **`attach`** (encaixe por
  socket — ver abaixo) e — se há `world` — cria as **entidades ECS** (corpos de
  física, sprites animados, terreno). Marca cada nó com
  `obj.userData.cortexSceneNode = true` (o editor usa pra saber o que é
  autorável). Lê o **overlay** e aplica suas precedências. **No host nativo**,
  ao final, funde a geometria ESTÁTICA por material (`mergeStaticScene`,
  SPEC-0121; opt-out `opts.mergeStatic`) e envolve o resultado num `BundleGroup`
  (`wrapStaticInBundle`, SPEC-0136; opt-out `opts.renderBundles`) — menos draw
  calls e menos travessia NAPI, física/visual intactos. Os dois ligam sozinhos
  **só no host nativo** (`isNativeHost()`, SPEC-0196 — antes o default era
  `false` e nenhum jogo passava a flag, então a infra do M-perf-2 estava inerte);
  nunca rodam no Studio (o F2 precisa dos objetos individuais).
  ⚠️ **Gatilho (`collider.solid: false`) fica FORA do merge** (ADR-0220/SPEC-0221):
  é objeto de jogo, não cenário — o jogo mede o bbox dele, esconde e consome.
  Fundido, sobrava um `Group` VAZIO: `Box3.setFromObject` devolvia caixa vazia
  (centro em 0,0,0 → a coleta nunca acertava) e `visible = false` não escondia
  nada (a arte tinha ido pra `static-merged-N`). Como a malha fundida herda
  `cortexSolid`, a geometria do gatilho ainda entrava no trimesh de colisão —
  o poder do kart-racer PARAVA o carro no export e funcionava no Studio.
  ⚠️ **Objeto criado em CÓDIGO que se mexe depois do build = `userData.cortexDynamic
  = true`** (SPEC-0316). A fusão pega tudo que está na cena no fim do `buildScene`,
  inclusive o que o `main.ts` adicionou ANTES dele (comum: o jogo põe o cenário
  procedural antes pra física do Character enxergar). Sem entidade ECS, a engine
  não sabe que aquilo vai andar: o carro do DDD 61 perdeu a lataria no export (foi
  pra `static-merged-N`, parada no spawn). Quem cria o objeto marca a raiz.
  ⚠️ **Nó do `level.json` que o jogo procura pelo nome, mexe ou usa como parede de
  raycast = `"dynamic": true` no nó** (SPEC-0799). Fundido, ele sai da cena com o
  nome junto, e só no export (no navegador a fusão fica desligada): o INFERNO parou
  no boot com "nó estrada-… não está na cena". A fusão lê o campo pela definição
  do nó (`userData.cortexNodeDef`), em `staticClassification.ts`.
  `InstancedMesh`/`BatchedMesh` ficam fora sempre (o bake perderia as instâncias).
  A malha fundida herda `cortexSolid` **e `cortexRoad`**: o `setupVehicle` roda
  depois do build e monta o chão do carro do `cortexRoad` — perdido, o carro caía.
- **Água (`Water.ts`, SPEC-0131)** — nó `water`: plano PBR finito (`size`, default
  400) com cáusticas tiled animadas. **Segue a câmera** no XZ por padrão (o
  `buildScene` passa `options.camera`), então a borda quadrada fica sempre a
  `size/2` e some no fog — mar "infinito". As cáusticas ficam ancoradas ao mundo
  (compensação de UV em tiles) pra não escorregarem com o plano. `follow: false` no
  nó = água fixa (lago/poça). O `update()` (chamado pelo `SceneHandle.update`) faz
  o recentro + o fluxo. **Modo `cartoon` (ADR-0280 / SPEC-0281):** `Water` delega
  o material TSL a `CartoonWaterMaterial` e os oito eventos locais a `WaterRipples`.
  Ondas são deslocamento na GPU, com normais analíticas e espuma de contato;
  `addRipple` só preenche um slot do pool. Não há passe extra, consulta de profundidade
  nem simulação volumétrica. Parâmetros ficam no nó `water`; o modo simples é o
  default compatível. As ondas usam posição mundial e os limites da geometria
  incluem a amplitude. O exemplo `examples/cartoon-water` compara os modos por
  `?simpleWater`. `WaterShoreline` extrai o contorno da geometria no nível médio
  e rasteriza uma máscara limitada a 1024 pixels por lado (ADR-0282/SPEC-0283).
  O builder gera a máscara antes do merge; o material anima espuma somente nela
  e nos impactos. Mar aberto e objetos totalmente submersos não geram espuma.
  Após editar o terreno, chame `Water.refreshShoreline()` ou reconstrua a cena.
  **`RealisticWater` (ADR-0807 / SPEC-0808):** módulo separado do `Water` (que segue igual): a classe
  `RealisticWater` (oceano) e `material: { type: 'realisticWater' }` nos nós (rio) usam o `WaterSurfaceMaterial` (`MeshBasicNodeMaterial` transparente). A matemática é UM WGSL
  (`src/render/native/models/waterSurfaceWgsl.ts`): o TSL chama as funções por `wgslFn` e o modelo nativo
  `cortexWaterSurface` (registrado por `registerNativeMaterial`) as concatena — Studio e export desenham o mesmo. Os
  parâmetros são 13 linhas `vec4` (uniforms TSL num `WeakMap`); sol e céu são globais (`setWaterLighting`). O rio lê o
  atributo `waterFlow` (`waterFlow.ts`: direção do traçado e posição na seção) e anda por *flow map* de duas fases. A
  espessura vem da geometria (perfil do rio, máscara do `WaterShoreline` no oceano). **Reflexo da cena e refração
  (ADR-0811 / SPEC-0812, opt-in `reflection`/`refraction`):** `waterShadeScreen` (`waterScreenWgsl.ts`) sai do
  `waterShade` por troca de trechos com âncora; lê a **cópia da cena** (`src/render/SceneCopy.ts`: cor + Depth32Float dos
  opacos), tirada uma vez por render pelo `copyFramebufferToTexture` do three antes da primeira água — no navegador pelo
  `updateBefore` de um `TextureNode`, no export pelo RenderServer, que despeja o lote e chama `captureScene` antes da
  entrada nativa com `sceneCopy` (o three reabre o passe com `load`; o lote lê o `currentPass` a cada trecho). Exige
  profundidade copiável: com o pedido, o PostFX põe o `pass()` em `FloatType` (navegador) e a RT HDR com Depth32Float
  (host). **Armadilha:** o three declara a profundidade copiada conforme o alvo (MSAA) e, no host, em modo de
  compatibilidade como `texture_2d<f32>`: o tipo do parâmetro do `wgslFn` é escolhido no build (`depthTypeFor`), senão o
  naga recusa o shader. **Armadilha:** `forceWebGL` não roda o material (`wgslFn`). O tempo é o `shaderTime` (relógio do
  jogo = `view.time` do nativo).
  O detalhe das normais usa ruído suave atenuado pela distância (SPEC-0284):
  senoides curtas e regulares produziam faixas repetidas de brilho no mar aberto.
- **Toques na água (ADR-0837 / SPEC-0838, opt-in `touches`):** `touchWater()` escreve num pool circular de 8 (`waterTouches.ts`),
  duas linhas `vec4` por toque no fim do bloco do material; o `waterTouch` (`waterTouchWgsl.ts`) devolve inclinação e espuma, que
  o `waterShade` recebe em `touch` (zero constante sem a opção). Nada roda por quadro na CPU: a idade sai do `shaderTime`.
- **Espuma pela inclinação (ADR-0817 / SPEC-0818, opt-in `slopeFoam`):** o `waterShade` recebe a linha `slope` e o Y
  normal da malha (`geoN`): soma `slopeFoam · smoothstep(1−cos 20°, 1−cos 50°, 1 − geoN.y)` à energia da espuma e, nas
  faces inclinadas, troca a textura pela `waterFallFoam` (a mesma espuma, nos planos verticais do mundo, rolando para
  baixo); o `prepareWaterMesh` suaviza a normal da lâmina (`smoothWaterNormals`), que no nó `mesh` é por face. No
  nativo só a variante `slope` (opção ligada e malha com `normal`) lê a normal; nas outras `geoN` = (0, 1, 0) e o termo é 0.
  Armadilha: as bordas da linha `slope` ficam preenchidas mesmo desligada (`smoothstep` com bordas iguais dá NaN no WGSL).
- **Estrada por spline (`RoadBuild.ts` + `src/road/`, ADR-0630 / SPEC-0631)** — nó `road`
  com os pontos da curva (mundo, metros). O `instantiate` só cria a malha vazia; o
  pós-passo `buildRoads` (depois de todos os nós no lugar e do heightmap do overlay
  aplicado) gera a fita e molda os terrenos. Greide = **base** do terreno sob o eixo
  (`Terrain.baseHeightAt`, nunca a malha já cortada — senão o corte realimenta) ou o Y
  dos pontos (`grade: 'points'`), alisado e limitado a `maxSlope`. Corte/aterro = delta
  por vértice (`moldHeightfield`, só células perto de cada segmento) somado à base
  (`Terrain.setRoadMolding`): `getHeights()`/overlay salvam só a base, sem cicatriz.
  Molda **todo ladrilho** que a estrada cruza; o delta depende só da posição no mundo,
  então bordas de ladrilho casam. Junto da moldagem, `clearRoadVegetation` esconde (escala 0,
  `Vegetation.setHidden`) as árvores a menos de `width/2 + clearance` do eixo — busca por
  grade de hash (`RoadCorridor`), dado das instâncias intacto. Vãos `bridge` (SPEC-0631 §3c): greide
  reto entre as cabeceiras; os vértices cujo segmento mais próximo é de vão só cortam (delta ≤ 0, `GradePoint.bridge` no `moldHeightfield`), nunca aterram. `bridgeParts` (ADR-0649): `RoadBridgeParts` clona os modelos do jogo ao
  longo de cada vão como filhos da malha da estrada (herdam `cortexRoad`); `applyRoad` devolve a promessa delas. A fita leva `userData.cortexRoad` (chão do carro:
  `setupVehicle` faz trimesh; o merge estático preserva). Overlay `data.road[id]` vence
  o nó. Opt-in da SPEC-0780: `normalTexture`/`armTexture` (cache linear `roadDataTexture`, à parte do de
  cor), `roughness`, `uvAcross: 'meters'` (U em metros na fita) e `profile` (acostamento/valeta no
  `moldHeightfield`, depois o talude); sem esses campos, material, UV e delta são os de antes. ⚠️ O trimesh do carro é montado no `setupVehicle`: editar a estrada no F2 só
  vale pra física do carro depois de recarregar.
- **Partículas (`Particles.ts`, ADR-0168 / SPEC-0169)** — nó `particles` e a API
  `ParticleEmitter`/`spawnParticles`: fagulha, poeira, fumaça, respingo, clarão.
  Pool de tamanho fixo em arrays planos (nada alocado por partícula) desenhado
  como quads billboard de um `InstancedMesh` — **um draw call por emissor**, o
  mesmo instancing da vegetação. O `update(dt, camera)` entra no
  `SceneHandle.update`, junto de água e animator; a câmera orienta os quads.
  **Duas limitações de propósito**, ambas registradas no ADR: não há cor/alpha por
  partícula (`instanceColor` é vertex color de instância, que o `naga` do host
  nativo miscompila — o fade é por ESCALA, e gradiente se faz com dois emissores),
  e a partícula vive no espaço do emissor (sem rastro de emissor móvel). Sem
  `texture`, o emissor gera um disco suave por código (`DataTexture`, sem
  `canvas` — que não existe no host).
- **Kit / sockets (`Kit.ts`, ADR-0053)** — `parseKit` valida o `kit.json`
  (role/tags/gameplayRole/size/collider/anchors por asset); com `opts.kit`, nós
  `model` podem declarar `attach { socket, to, toSocket }` e o `buildScene`
  resolve o transform **deterministicamente** (ordem de dependência; `connect`
  alinha as `dir` se encarando; `surface` pousa sem girar) via
  `resolveAttachTransform` (matemática pura, unit-testável). **Falha alto** em
  alvo/socket ausente ou ciclo. Precedências: override do editor
  (`objects[id]`) **vence o attach**; collider efetivo = overlay > nó > preset
  do `role` no kit.
- **Overlay** (um `SceneFileV1`; caminho em **`game.sceneDataUrl`**, default
  `assets/scene-data.json` — **um arquivo POR FASE** em jogos multi-fase, senão
  `added`/`deleted` vazam entre fases e o auto-save de uma sobrescreve a outra;
  o jogo define o caminho após escolher a fase e ANTES do `buildScene`,
  SPEC-0094) — as edições do editor:
  `objects[id]` (transform exato) + `data.*` por concern:
  `deleted`, `added`, `colliders`, `physics`, `matte`, `material`, `terrain`
  (heightmap), `terrainPaint` (pintura de textura/splat, SPEC-0063), `animation`,
  `playerAnimations`. **Precedência: overlay > nó/código** (SPEC-0058) —
  o `buildScene` lê `editorX[id] ?? node.X`. Ex.: `data.physics[id].type` é
  autoritativo (dá pra desligar/trocar física cravada no JSON).

## 4. Editor embutido (`src/editor/`, F2 — só no bundle de dev)

- **`attachEditor(game)`** — o **compositor**: cria câmera livre, gizmo, outliner,
  HUD, o **overlay** (semeado de `game.sceneDataUrl` — ⚠️ **substitui
  `overlay.data`**, ver §8; re-semeia e retroca o writer quando o jogo muda o
  `sceneDataUrl`, SPEC-0094), o `persist` (salva o overlay) e instancia as
  **autorias**.
- **Autorias** (`src/editor/authoring/`, ADR-0060) — cada concern numa factory
  `createXApi(ctx)` que mexe **só no seu pedaço** do overlay e aplica ao vivo:
  `MatteAuthoring`, `MaterialAuthoring`, `PhysicsAuthoring`, `ColliderAuthoring`
  (+ heightfield injetado), `TerrainAuthoring` (pincel com **modo**: esculpir altura
  ou **texturizar/pintar** — escolhe/importa textura, SPEC-0063), `AnimationAuthoring`,
  `MeshAuthoring` (forma de blockout: params da receita + override de geometria; §11),
  `RoadAuthoring` (estrada: grava `data.road[id]`, refaz a pista, remolda o terreno;
  `RoadDrawSystem` desenha a spline no terreno, `RoadEditSystem` arrasta os pontos com
  `editorState.editingRoad` — o `ObjectEditSystem` cede; SPEC-0631).
- **PostFX com dois backends** (`src/core/PostFX.ts`, ADR-0147) — a API é a MESMA
  nos dois ambientes (`new PostFX(renderer, scene, camera, {bloom, vignette, …})`),
  mas o **contrato é o do host nativo**: se `__cortexBloom` existe (ponte em
  `src/core/nativePostFX.ts`, que NÃO importa three de propósito), o pós-FX é
  delegado ao C++; senão monta a cadeia TSL. A matemática do bloom mora num WGSL
  único (`native/shaders/bloom.wgsl`). ⚠️ No caminho nativo, renderize pelo
  `Renderer` do engine — o `threeRenderer` cru pula o `clear()` e a cena sai pela
  metade.
- **Embaixo d'água é estado do `Renderer`** (`renderer.setUnderwater`, SPEC-0726/ADR-0727): resolução pura em
  `src/core/underwater.ts` (sem three), aplicação em `src/core/UnderwaterPass.ts`. No navegador, só com `amount > 0`
  o `Renderer.render` desvia para um `RenderPipeline` próprio (pass → UV ondulada → `renderOutput` → tinta em tela);
  com 0 é o render direto de sempre. No host o estado vai ao `__cortexUnderwater` (só quando muda) e o blit final
  (`supersample.cpp`) aplica nos caminhos LDR e HDR, com a UI na UV original. O `UnderwaterPass` usa o namespace `TSL`
  do `three/webgpu` só na criação preguiçosa: importar `three/tsl` quebraria os testes que mockam o `three/webgpu`.
- **Gizmo de transform** (`ObjectEditSystem`) — `1`/`2`/`3` trocam mover/girar/escalar
  e **`X` alterna os eixos entre locais (do objeto, DEFAULT) e globais (mundo)**, como
  o Global/Local da Unity (SPEC-0144). O default é local porque cena com peças
  **rotacionadas** (fase autorada em percurso diagonal, com `rotY` em cada plataforma)
  fica intransitável com eixos de mundo — eles não seguem o objeto; sem rotação os dois
  coincidem. `scale` é sempre local, limitação do `TransformControls`.
- **Blockout / ProBuilder** (SPEC-0071) — paleta de formas (`EditorShapePanel`) cria
  nós `mesh`; o `MeshEditSystem` faz a **edição de elementos** (vértice/aresta/face +
  extrudar) com gizmo próprio. Ver §11.
  - **`EditorAuthoringContext`** (`AuthoringContext.ts`) — o **OverlayStore**
    compartilhado: `ctx.record<T>(key)` devolve `overlay.data[key]` (lido
    **dinamicamente**), `ctx.persist()`, `ctx.game`, `ctx.three`.
- **`EditorModel.describeInspector(obj, ctx)`** — descreve o Inspector como **dado
  declarativo** (seções + campos + handlers), sem DOM. Fonte ÚNICA pros dois
  renderizadores: o painel in-canvas (`EditorInspector`/`EditorModelDom`) e os
  painéis nativos da IDE.
- **Multi-seleção (SPEC-0117)** — Ctrl/Cmd+click **alterna** o objeto no conjunto
  (viewport, outliner e hierarquia da IDE — a mensagem `select` da ponte leva
  `additive`). `EditorSelection.items` guarda o conjunto (último = **primário**,
  que continua em `current` — consumidores antigos seguem corretos). Gizmo no
  primário + `BoxHelper` nos demais; mover carrega o grupo (mesmo delta);
  `Delete` remove todos. No Inspector, **Sombra/Matte/Shader/Física (tipo)**
  aplicam a TODOS os selecionados válidos (loop pelas `*Api` por-nó — as
  autorias não mudaram); as demais seções editam só o primário. ⚠️ Ctrl+click no
  vazio NÃO desseleciona (proposital: errar o clique não descarta o conjunto).
- **Ponte (ADR-0056, `EditorBridge`)** — quando roda dentro do iframe da IDE,
  publica o `describeInspector`/outliner por **postMessage**; os painéis nativos da
  IDE (`electron/renderer/EditorPanels.ts`) renderizam e mandam de volta `field`/
  `button`/`select` → a ponte chama o handler → re-descreve → republica.
  - A `state` leva **`loading`** (`inLoadingScope()` do `frameYield`: `setLoading`
    ou `buildScene` em curso, SPEC-0695). O Preview do Studio
    (`previewLoadingFlow.ts`) mantém o aviso "Montando a cena…" sobre o palco até
    ele virar `false`; sem o campo (engine vendorizado antigo), fecha na 1ª `state`.
  - Campo **`file`** (importar asset, ex. textura do terreno): o file picker abre
    **no frame do renderizador** (clique do usuário = user activation; abrir no
    iframe do engine via postMessage seria bloqueado) e o conteúdo viaja como JSON
    `{ name, dataUrl }`; o handler sobe pro projeto via `POST /__upload-asset`
    (plugin Vite, grava em `assets/textures/`).
  - Selects com **opções dinâmicas** (ex.: lista de texturas) entram na chave de
    estrutura dos renderizadores — senão a opção nova não aparece (o updater só
    troca o valor).
- **Renomear objeto (SPEC-0091, `RenameAuthoring`)** — seção "Objeto" do
  Inspector com campo de texto (kind `text`, novo nos dois renderizadores;
  commit no Enter/blur). **Só nós adicionados no editor** (id vive em
  `data.added` → sobrevive ao reload); nome validado (`[A-Za-z0-9_-]`, único) e
  o rename **migra todas as chaves do overlay** (`objects` + `NAME_KEYED_DATA`
  + `added`/`deleted`), com undo. Nó de código: nome vira nota. ⚠️ Nova chave
  de `data.*` por nome → atualizar `NAME_KEYED_DATA`.
- **Picker "Adicionar modelo (.glb)" (SPEC-0093)** — modal com busca (reusa o
  `EditorTexturePicker`, que vive no frame do jogo → funciona no standalone e no
  Studio) listando todos os `.glb` do projeto; escolher adiciona pelo fluxo do
  painel Add (persiste/seleciona/CTRL+Z). Gatilhos: botão na paleta de Formas e
  menu Cena → "Adicionar modelo (.glb)…" (ponte `openModelPicker`).
- **Copiar/colar (SPEC-0095, `clipboardNode.ts`)** — CTRL+C no modelo selecionado
  captura o def do nó (`userData.cortexNodeDef`, guardado pelo `makeNode`) + o
  transform ATUAL; CTRL+V cola pelo fluxo do drag-and-drop (`addSceneNode` +
  `data.added` + CTRL+Z), com offset 1m em X/Z e sem `player`/`character`
  (singletons). Autorias por nome do original são clonadas pro nome novo.
  Só `model` (.glb) na v1; scripts/física da cópia valem no próximo Play/reload.
- **Arrastar asset pra cena (SPEC-0090, `assetDrop.ts`)** — o **posicionamento é
  sempre do engine**: raycast da câmera do editor pelo cursor → o modelo nasce
  **na geometria sob o mouse** (ignora chrome `editorInternal`; fallback plano
  y=0), persiste em `overlay.data.added`, seleciona, CTRL+Z. Duas rotas de
  captura: **standalone** = DnD nativo no canvas (MIME
  `application/x-cortex-asset`; `text/plain` absoluto só é aceito com segmento
  `assets/` — recorta a URL dali); **Studio** = ⚠️ o Electron NÃO entrega DnD
  através da fronteira do iframe (🚫 no cursor) — o `FileTree` anuncia o drag
  (`asset-drag`), o `Preview` arma um **overlay transparente sobre o palco** que
  captura o drop e a posição normalizada viaja pela ponte (`dropAsset`) até o
  mesmo fluxo de posicionamento.

## 5. Física

Hoje **em transição** (TDR-0002): conviviam 4 "mundos" caseiros (core/Physics
RigidBody, 2.5D Collider2D+PlatformerBody, CharacterBody, Kinematic+Terrain). O
alvo é **Rapier** (WASM) como motor dinâmico único, estilo Unity.

- **Modelo em camadas (a regra):** física é **DADO da cena** — declarada nos campos
  do nó (`collider`/`player`/`character`/`rapierBody`), **visível e editável no
  Inspector** (que grava no overlay, autoritativo). **NUNCA** cravar
  `addComponent(new ...Body)` só no `main.ts` (some do Inspector). O editor **só
  deixa autorar NÓS** (`cortexSceneNode`) — objeto criado em código mostra aviso.
- **Rapier** (`src/physics/RapierPhysics.ts`) — wrapper headless do `@dimforge/
  rapier3d-compat`. `create()` é async (carrega o WASM **sob demanda**, ver §6).
  - **`RapierBodyComponent`** (dado: `bodyType` dynamic/fixed/kinematic + `shape`
    auto/box/ball/capsule + material). ⚠️ é `bodyType`, não `type` (ver §2).
  - **`RapierPhysicsSystem(physics)`** — passo fixo + **escreve o `Object3D`**
    (pos+quaternion). **O Rapier é DONO do transform** desses objetos: NÃO os ponha
    também no `Object3DSyncSystem`. Recebe o `RapierPhysics` já criado (síncrono no
    tick). `pauseWhen = () => game.editorActive`.
  - **buildScene** cria o corpo pra nós `rapierBody` (ou override `physics.type=rigid`)
    e registra o sistema sozinho (lazy). `physicsPaused` pausa no editor.
  - **Corpo parado no host nativo** (ADR-0336): o Rapier do export é 0.22 com
    patch — fixo e cinemático parado quase não custam por passo. No Studio (WASM
    0.19) cinemático parado AINDA custa (o Rapier nunca o tira do conjunto ativo).
    `Vehicle.keepUpright` não escreve nada com o carro nivelado (SPEC-0337).
  - **Chão do terreno em grade de alturas** (SPEC-0759, ADR-0760):
    `addTerrainFromObject(obj)` percorre a cena; para cada nó de `Terrain`, o
    `terrainHeightfield` lê o Y do atributo `position` (column-major, a diagonal do
    `gridIndex`) e devolve a `TerrainHeightfieldGrid`, e o `addHeightfield` cria o
    `ColliderDesc.heightfield` num corpo fixo, sem vértices, índice nem BVH do
    trimesh. O que não é grade (estrada, props, nó que a grade recusa) segue
    `addTrimesh`, e um Rapier sem `ColliderDesc.heightfield` (Studio ou host
    anterior à SPEC-0759) leva tudo como trimesh. No export, o `rapier-compat`
    chama o `rn_collider_heightfield` do crate; com host antigo (sem o
    `colliderHeightfield`), converte a mesma grade em trimesh
    (`rapier-compat-heightfield.js`). O raycast nativo da câmera e do personagem
    tem o par dele: a geometria com `userData.cortexHeightGrid` vai pelo
    `addGrid` do host (`HeightGrid`, ver o mapa do `native/`).
  - **Veículo** (ADR-0081): `createVehicle` → `Vehicle` (raycast do Rapier), de
    **simulação**. Um carro só: `VehicleControlSystem` (input + câmera + passo).
    **Arcade / vários carros (ADR-0256, SPEC-0259):** `VehicleArcadeSystem(physics)`
    + `ArcadeVehicleComponent(vehicle, adhesion?)` + `Object3DComponent`. O mundo
    anda UMA vez por passo para a frota inteira (prioridade 8); pilotos (input do
    jogador a 30, `ScriptBehavior` de IA a 50) só escrevem motor/freio/esterço.
    `GroundAdhesion` restringe altura/pitch/roll ao chão e cancela a gravidade ao
    longo da pista — o feel de kart. Com a frota, o `VehicleControlSystem` do
    jogador vai com `stepPhysics: false` (senão o mundo anda duas vezes).
    Carro com `poseOwner = 'external'` (SPEC-0687) sai da lista compacta do
    sistema: quem marcou escreve a malha (trilho cinemático, congelado).
    **Motos (SPEC-0735, ADR-0734):** `Vehicle` de 4 rodas; cada roda gira com o
    próprio raio, e a inclinação na curva é SÓ visual (`VehicleLean`, num nó filho,
    pela guinada do corpo). Vale no `VehicleControlSystem` (`lean`) e na frota
    (`ArcadeVehicleComponent.lean`, atualizado mesmo dormindo); o corpo nunca inclina.
    **Progresso em rota** (volta, posição, IA): `src/scene/Route.ts`, funções puras
    sobre uma rota fechada — as regras da corrida ficam no jogo.
  - **Piloto no veículo (ADR-0274, SPEC-0275):** `VehicleSeatAttachmentComponent`
    (parenteia no anchor `assento`), `VehicleAnimatorComponent` (mixer PRÓPRIO,
    não o `SceneAnimator`; estado derivado de `VehicleDriveParams`) e
    `ProceduralDriverPoseComponent` (ajuste fino aditivo em Spine/Chest/Head), todos
    processados por UM `VehicleDriverSystem` (prioridade 55) na ordem fixa
    assento → mixer → pose. `setupVehicleDriver` valida a convenção de nomes
    (`src/scene/VehicleDriver.ts`) e lança se o assento faltar. **Sem IK em
    runtime:** mãos no volante e pés nos pedais vêm baked em cada clipe do Blender.
    ⚠️ a pose é aditiva no referencial do piloto (+Z frente); o sistema desfaz a
    própria aditiva em bone sem track, senão ela acumula frame a frame.
    Validação visual: `yarn dev:vehicle-driver` (`examples/vehicle-driver/`).
  - **`physics.advance(dt, antesDeCadaPasso)`** — passo semi-fixo (≤ 1/60, N
    passos iguais; ADR-0257). Use no lugar de um `step()` por frame, que amarra a
    velocidade da física ao fps.
    Teto de `physics.maxStepsPerFrame` passos (default 3, ADR-0672): acima de 50 ms
    o excedente é descartado e a física desacelera, em vez de espiral de subpassos.
    O cálculo puro é `physicsSubsteps`; o `RapierPhysics.ts` delega a módulos
    internos (`rapierRuntime`, `vehicleInternals`) fora do `.d.ts` público (SPEC-0671).
- **CharacterBody** (`CharacterBodyComponent`+`CharacterPhysicsSystem`) — controller
  cápsula (gravidade/pulo/step) com **chão por raycast** + piso `groundY` de
  fallback, e **colisão de parede** (horizontal): depenetra a cápsula de geometria
  marcada `userData.cortexSolid` (posta pelo `buildScene` em nós **static**) por
  raycasts em ±X/±Z (`resolveWallPush`, puro/testável). É o que faz o **blockout
  estático virar parede de verdade** no FPS (SPEC-0071). **Custo em mapa grande
  (SPEC-0302):** a cena é varrida (listas de chão/parede/terreno) só a cada
  `COLLECT_INTERVAL_MS` (250 ms), e cada raio só testa as malhas cuja esfera em
  mundo alcança o personagem (`physics/nearMeshes.ts` → `NearMeshIndex`, com folga
  `MOVING_MARGIN` = 5 m só pra malha que se moveu desde a varredura anterior — a parada
  usa `STATIC_MARGIN` = 0,5 m, SPEC-0323). **Só o sujo (SPEC-0674):** com a mesma lista da varredura
  anterior, o `rebuild` pula a malha parada (mesma `matrixWorld`, exato) e só a que mudou troca de célula na
  grade; a varredura é o `CharacterSceneCollector` (`physics/characterCollect.ts`, pilha explícita, mesma poda e
  ordem do `traverseCollidable`); os troncos só são relidos quando a `Vegetation.version` muda e o empurrão
  consulta a `TrunkGrid` (`physics/trunkGrid.ts`) em ordem de índice, com volta ao laço linear se a soma dos
  empurrões passar da folga. Visibilidade e flags de `userData` mudam sem evento (streaming, editor), por isso
  continua uma varredura periódica, e não lista por `childadded`. Os 12 raios de parede só vão contra a malha
  cujos triângulos tocam a caixa que eles varrem (`touchingBox`: 1 `intersectsBox` da
  BVH por candidata, exato; sem árvore ou instanciada passa direto) — no meio da rua não
  sai raio de parede nenhum (SPEC-0323). **Quadro longo (SPEC-0648):** o `GameLoop`
  corta o passo em 100 ms, e no export isso acontece. O raio de chão sai acima dos pés de
  ANTES da queda do quadro, e o passo horizontal maior que meio raio é varrido eixo a eixo
  contra os sólidos (a partir da XZ resolvida no quadro anterior), antes do chão.
  Armadilha: de dentro de uma caixa `cortexSolid` nem o empurrão nem o raio de chão a veem
  (`FrontSide`), e o personagem cai no que houver embaixo. Foi o "afunda no chão" do Port Hollow,
  que só aparecia no nativo; o spring arm da 3ª pessoa faz o mesmo e tem um
  2º raio na altura do peito (parede baixa). **Braço sem atravessar (SPEC-0625,
  `systems/thirdPersonCameraArm.ts`):** raio da câmera (centro + 4 raios deslocados de
  `CAM_RADIUS`), sem mínimo que empurre pra dentro da parede, encolher imediato (só a
  volta é suavizada, SPEC-0311) e desvio de yaw quando nem 0,8 m cabe (modo `free`,
  no sentido do giro do jogador); o ombro encurta antes de bater na parede ao lado. Custo
  (SPEC-0646): os 6 raios do braço usam UMA lista de candidatas (`alongRay` pela linha
  média com `pad` = `lowDrop/2 + CAM_RADIUS`) e as sondas do desvio uma lista em volta do
  alvo (`nearXZ`), roteadas uma vez (`prepareCandidates`) e disparadas com
  `firstHitPrepared` — uma chamada ao C++ por raio, sem o laço JS por candidata. A câmera
  não refaz índice da cena: a varredura publicada (`publishScan`) leva o `groundIndex`
  da física e o resto (`rest` = visível que não é chão), e a câmera só indexa o resto
  (o próprio jogador sai por um `Set`). A copa da vegetação (`cortexVegetationSub`) não
  entra na varredura visível nem nos alvos do braço: a câmera passa pela folhagem (SPEC-0647;
  antes ela encolhia até dentro do jogador embaixo de árvore). **Raio × índice (SPEC-0328):** o índice
  tem uma grade XZ (células de `GRID_CELL` = 8 m; malha que cobre > 16 células fica
  numa lista "larga" testada sempre), então `nearXZ`/`alongRay` não varrem os ~900
  alvos. Câmera, chão e anti-clip usam `firstHit(raycaster, índice, skip?)`: só as
  malhas cuja caixa/esfera o SEGMENTO cruza, ordenadas pela entrada na caixa, e para
  quando a próxima entra além do melhor acerto; respeita `layers` como o
  `intersectObjects`. Os raycasters de colisão ligam `firstHitOnly` (BVH para no 1º
  triângulo). ⚠️ quem precisar de TODOS os acertos não pode usar esses raycasters.
  **No export nativo (ADR-0346 / SPEC-0347)** o `firstHit` e os raios de parede do
  `CharacterPhysicsSystem` passam por `firstHitAmong` (`physics/nativeRaycast.ts`):
  com `__cortexRaycast` no host, as malhas que o C++ reproduz fielmente vão numa
  chamada só por raio (BVH própria no host, matriz lida do espelho); as demais seguem
  o caminho JS na mesma consulta e o menor acerto vence. Malha atendida pelo nativo
  não ganha árvore do three-mesh-bvh. `?nativeRaycast=0` desliga;
  `?nativeRaycastCheck=1` roda os dois e conta divergências.
  Malha que um raio de colisão CRUZA ganha árvore a partir de 64 triângulos
  (`CROSSED_MIN_BVH_TRIS`; a varredura segue com 512) — um ônibus de ~400 tris sem
  árvore custava 1,4 ms/quadro na câmera. O `rebuild` do índice reaproveita esfera e
  caixa da malha com `matrixWorld` e esfera local idênticas às da varredura anterior.
  **Uma varredura só:** o `CharacterPhysicsSystem` publica as malhas visíveis da raiz
  (`publishScan`) e a câmera da 3ª pessoa reaproveita (`recentScan`, mesma raiz, até
  250 ms) em vez de descer na cena de novo; sem publicação recente, varre sozinha. O braço tem **memória** (SPEC-0311):
  o raio dá só o alvo — encolhe a 12 m/s, segura 1 s e volta a 3 m/s; `setOrbit`
  é corte e encaixa. Sem isso, viga/poste cruzando o raio (trem andando, câmera
  girando) vira salto de distância a cada quadro. ⚠️ objeto novo vira chão/parede em até
  250 ms — `refresh()` força na hora. ⚠️ **escondido não colide** (SPEC-0307): a
  varredura (`traverseCollidable`) poda a subárvore do gizmo do editor
  (`editorInternal` na raiz) e a subárvore `visible = false` — exceto o objeto
  escondido que é ele mesmo `cortexSolid` (nó `visible: false` + `collider` = malha
  de colisão invisível). O BVH das escondidas ainda é montado na varredura, pra não
  pesar no quadro em que o culling as mostra — mas **uma vez por raiz escondida**
  (SPEC-0320): a varredura seguinte não desce de novo nela (`visit` devolve `false`;
  ~90% dos nós do DDD 61 estão escondidos), e a câmera da 3ª pessoa nunca desce.
  Malha que entra depois numa subárvore já escondida só ganha BVH ao aparecer
  (ou após `refresh()`). ⚠️ **BVH só no que pode colidir**
  (SPEC-0308): `ensureBoundsTree` pula malha com `raycast` sobrescrito por função SEM
  parâmetros (o `noRaycast` dos jogos, `mesh.raycast = () => {}`); embrulho que
  repassa `(ray, out)` ao padrão (ex.: `hiddenNotSolid` do Detetive) COLIDE e mantém
  a árvore — não generalize pra "qualquer sobrescrito"; e
  `traverseCollidable` não desce em subárvore `userData.cortexNoCollide = true`
  (decoração declarada: fora do chão/parede/câmera e sem BVH). ⚠️ a árvore BVH (`ensureBoundsTree`) é montada
  com `indirect: true` e **nunca altera a geometria**: o modo padrão do three-mesh-bvh
  reordena/cria o índice, e numa malha já na GPU o WebGPU desenhava com índice que
  não subiu (tela preta no editor, SPEC-0304). `InstancedMesh.raycast` também é
  trocado (`physics/instancedRaycast.ts`, SPEC-0305): descarta instância pela esfera
  em cache (refeita quando muda `instanceMatrix.version`, `count` ou a `matrixWorld`)
  antes do teste da geometria — o do three transformava a esfera de TODAS as
  instâncias em cada raio. ⚠️ o `FirstPersonCameraSystem`
  posiciona a câmera a partir da posição **já depenetrada** (antes de aplicar o
  movimento do frame) — senão a câmera aparecia "dentro" da parede por 1 frame.
  ⚠️ Marcar **static** (Inspector → Física) cria um Collider2D (mundo 2.5D, que o
  Character ignora) **e** a flag `cortexSolid` (que o Character usa) — é a flag que
  bloqueia o player. ⚠️ `collider.solid: false` (gatilho) **não** recebe
  `cortexSolid` (ADR-0220): declarar "não sou parede" e ser marcado como parede
  era contradição — e vazava pra quem monta colisão a partir da flag (o trimesh
  da pista do kart-racer engolia os poderes). Pro player/NPC simples até a migração pro CharacterController do Rapier.
  - ⚡ **Raycast acelerado por BVH** (`src/physics/raycastAccel.ts`, SPEC-0108): os
    ~13 raycasts/frame testam a **geometria real** — O(triângulos). Num prop denso
    (ponte de corda ~2000 tris) isso derrubava o FPS **no export nativo (Hermes)**.
    `three-mesh-bvh` constrói uma árvore por geometria (>512 tris **ou espalhada**:
    esfera local ≥ `SPREAD_BVH_RADIUS` = 10 m, SPEC-0320) na varredura (`CharacterSceneCollector`) →
    O(log n). ⚠️ a fusão estática gera malha de POUCOS tris espalhada pela cidade: a
    esfera contém quase todo raio e o three testava os tris um a um (336 tris =
    0,54 ms/raio no Hermes, 7 ms/quadro só nela) — por isso o critério de espalhada. Patch global seguro (cai no raycast padrão sem árvore). **Não** use mesh
    detalhado como colisão achando que é de graça — agora é barato, mas frestas na
    malha (vãos entre tábuas) ainda deixam o raycast de chão passar (tunneling).
  - ⚠️ **Autoridade única de chão pro Character = o raycast.** O `TerrainCollisionSystem`
    (que aterra pela altura **bilinear** `heightAt`) **não** trata Character — só
    `Platformer`/`Kinematic`. Os dois aterrando o mesmo corpo faziam ele **quicar** em
    rampas (raycast pousa no triângulo da malha, `heightAt` interpola → divergem). O
    raycast já mira o terreno (é filho da cena), então cobre o caso. O sistema guarda a classificação (terrenos/corpos)
    e só refaz quando o contador de estrutura do ECS (`ecs/structureVersion.ts`: entidade criada/destruída,
    componente posto/tirado) ou a lista recebida muda — o passo comum não busca componente (SPEC-0674).
  - ⚠️ Pra **pausar no editor**, o `buildScene` precisa do `physicsPaused`
    (`() => game.editorActive || game.gameplayPaused`). **Sem ele a física do
    Character roda no F2** — o player cai/treme editando e o autosave do editor
    persiste em **loop**. O `setupFirstPerson`/template já passam isso.
  - **Câmera/controle FPS** (`FirstPersonCameraSystem` + helper `setupFirstPerson`,
    SPEC-0064) — mouse-look (pointer lock) + WASD + pulo sobre o CharacterBody. É o
    **demo padrão de projeto novo** (`templates/new-project/`): terreno vazio + player
    cápsula em 1ª pessoa (alinha com o "engine 3D por padrão" do ADR-0062). O
    movimento/look é **wiring de gameplay no `main.ts`** (não dado da cena); só a
    física do player (nó `character`) e o terreno (nó `terrain`) são dado.
  - **Câmera/controle 3ª pessoa** (`ThirdPersonControlSystem` + `setupThirdPerson`,
    SPEC-0074) — porta o Unity StarterAssets ThirdPerson: câmera orbital por mouse + WASD
    relativo à câmera + Shift corre + Espaço pula; o personagem vira pra direção do
    movimento e **anima** (idle/walk/run/jump/fall via `deriveLocomotion`/`SceneAnimator`).
    Player = nó `model` `.glb` rigado marcado `character`. ⚠️ a **arte** do StarterAssets é
    placeholder sob **Unity Companion License** (só vale junto com a Unity) — substituir
    por arte própria/CC0. GLB do personagem vai no template via Git LFS.

## 6. Build & vendoring

- **`yarn build:engine`** → 3 bundles em `dist-engine/`:
  - `index.js` (runtime) e `index.dev.js` (runtime + editor) — ESM, com `three`
    embutido. Entry: `src/index-runtime.ts` / `src/index-dev.ts`.
  - `rapier.js` — chunk **separado** do Rapier (WASM inline). O bundle base faz
    `import('./rapier.js')` **sob demanda** (rollup `external` + `output.paths`),
    então projetos **sem física pagam 0** (TDR-0002).
- **Contrato de glifos da UI** (`ui-font-glyphs.json`, ADR-0170/SPEC-0171): quais
  codepoints a fonte do export nativo tem. É **versionado** em
  `src/ui/runtime/ui-font-glyphs.json` (a fonte em `native/third_party/` é
  gitignored, então gerar no build falharia em clone limpo) — `yarn glyphs:ui`
  regenera da `Roboto-Medium.ttf` e `yarn glyphs:publish` leva pro `dist-engine/`
  como **último passo** do `build:engine` (depois dos vite builds, senão o
  `emptyOutDir` apaga — mesma armadilha do `rapier.js`).
- **Vendoring** (`electron/main/engineVendor.ts` → `vendorEngine`): copia os 3 bundles + os
  `.d.ts` (lista `VENDOR_TYPE_MODULES`) + `index.d.ts` + o plugin de Vite + o
  `ui-font-glyphs.json` pra `<projeto>/vendor/cortex-game-engine/`. Roda ao
  **criar** e ao **re-vendorizar**. No fluxo de dev deste repo, re-vendorizamos à
  mão pros projetos de teste (`D:/jogos/*`) após mudar o engine.
- **Doc da API** é **gerada** (`yarn docs:engine`, TypeDoc → `api/`). `engine-api.md`
  é curado; o MCP `cortex` serve o índice (`engine_api_index`: título + faixa de linhas
  + símbolos por seção, derivado em runtime por `mcp/engineApi/engineApiIndex.ts`) e as seções e
  símbolos sob demanda (SPEC-0737). Mantenha o doc ao mudar a API — o índice deriva dele
  automaticamente, sem passo de build.

- **Pacotes de textura** (ADR-0640 / SPEC-0641): bibliotecas de material ficam
  FORA da engine e do template — um repo GitHub por pacote, texturas num zip do
  Release. O jogo declara em `cortex.json#packages` (versão exata); o Studio
  (`electron/packages/`, IPC `packages:*`) baixa (HTTPS público → `gh` pra repo
  privado; nunca lê token), confere o SHA-256, instala em `assets/packages/<id>/`
  e grava `cortex-packages.lock.json`. Abrir projeto (`project:setActive`) instala
  o que falta. O editor mostra um item por material (`src/editor/packageTextures.ts`)
  e o export só leva os materiais citados pelo jogo (`native/scripts/package-usage.mjs`
  → filtro do `cookAssets`).

## 6a. Hot reload em dev (ADR-0698 / SPEC-0697)

Salvar um script ou um `.glb` troca **ao vivo**, sem recarregar a página (estilo Fast
Refresh). O jogo não escreve `import.meta.hot`: o **plugin de Vite**
`createHotReloadPlugin()` (`src/vite/hotReloadPlugin.ts`, Node-only, `apply: 'serve'`,
vendorizado em `vendor/.../vite/` como o `sceneSavePlugin`) gera as fronteiras.

- **Script** (`scripts/**.ts|js`): o `transform` acrescenta um `import.meta.hot.accept`
  que chama `hotReplaceScripts(caminho, módulo)` (`src/scripts/ScriptHotReload.ts`). Ele
  re-registra a classe e, em todo `ScriptHostSystem` vivo, troca o protótipo das
  instâncias (`Object.setPrototypeOf`): **mesma instância, estado preservado**, campo
  novo vem do inicializador novo (no schema: o slot, senão o `default`), `onStart` não
  roda de novo, `onHotReload()` roda. Script que sumiu do módulo é destruído e sai do registro.
  Fora do Play só troca o registro.
- **GLB/glTF** sob a raiz: o `hotUpdate` manda `cortex:model-changed { url }`; o cliente
  injetado no `<head>` do `index.html` (antes do `main.ts`) liga o registro
  (`enableModelHotReload`, `src/scene/modelHotRegistry.ts` — **desligado por padrão**,
  custo zero em produção/nativo) e chama `hotReloadModel(url)`
  (`src/scene/ModelHotReload.ts`). Ele despeja os caches da URL, recarrega e troca os
  **filhos** de cada raiz viva de `instance(loadGLB(url))`, **mantendo a raiz**
  (componentes, scripts, `byId`) e repetindo o `userData.cortexLook` gravado
  (matte/material/sombra/fog, na ordem). Só os filhos vindos do GLB trocam: o que o jogo
  prendeu na raiz fica. O GLTF velho não é liberado na troca (vegetação e personagem
  modular o usam fora do registro): vira órfão liberado no `clearSceneAssetCaches`.
  `onModelHotReload(cb)` avisa o jogo para religar refs a filhos.
- **Cai em reload completo** (como antes): `main.ts`, sistemas, módulo de script que
  exporta não-script, que declara `#privado` nativo ou que é base de script de outro
  arquivo, criar/apagar script, JSON de cena, textura avulsa, GLB de
  `new AssetLoader()` do próprio jogo. **Pulada com `console.warn`** (Reiniciar resolve):
  raiz animada ou presa a ECS.
- O `hotUpdate` descarta mudança sob `.claude/` ou `node_modules/`; fora da raiz segue o fluxo normal do vite.

## 6b. IA do Studio: Claude Code + MCP `cortex` (ADR-0736, SPEC-0737/0738)

O Studio não tem chat próprio (o Chat IA saiu no ADR-0736). A IA é o Claude Code do dev, e o que só o
Studio sabe fazer vai num servidor MCP stdio, `mcp/`:

- **Tools** (`mcp/tools/`, definições neutras `{ name, description, schema, scope, handler }` em
  `mcp/toolDef.ts`): `list_kits`/`list_kit_assets`/`import_kit` (kits empacotados, ADR-0053),
  `measure_glb` (bbox em **Node puro**, `mcp/assets/measureGlb.ts`; skinned = bbox da bind pose),
  `inspect_assets` (thumbnail + medida via Blender headless, `mcp/assets/renderThumbnails.ts`; grava em
  `.cortex/asset-thumbs/` e NÃO devolve imagem inline), `validate_scene` e `engine_api_*` (índice,
  seção, símbolo TypeDoc e busca, `mcp/engineApi/`). Tool de escopo `project` ganha `projectDir`
  opcional; o padrão é o `cwd` em que o Claude Code abriu. Caminho que sai do projeto e kit que não
  existe voltam `isError`.
- **Runtime**: `yarn build:mcp` (`vite.mcp.config.ts`) gera `out/mcp/cortex-mcp.mjs` e
  `out/mcp/cortex-setup.mjs` com as dependências dentro; o `electron-builder` copia para
  `resources/mcp/`. Rodam com o exe do Studio em modo Node (`ELECTRON_RUN_AS_NODE=1`), sem Node no PATH.
  Recursos (`kits/`, `docs/cortex-game-engine/`) = `CORTEX_RESOURCES` ou a pasta acima do script.
  stdout é o protocolo: diagnóstico só em stderr.
- **Instalador** (`build/installer.nsh`, `mcp/setup/`): no fim da instalação o `cortex-setup` checa
  Claude Code ≥ 2.0, Blender ≥ 4.0 e Git, registra o MCP (`claude mcp add --scope user cortex`) e mostra
  o relatório (`$INSTDIR\requisitos.txt`); na desinstalação, remove o registro. **Armadilha:** o
  `ELECTRON_RUN_AS_NODE` precisa ser desligado depois do `nsExec`, senão o "executar o Studio" do fim do
  instalador herda o modo Node e a janela não abre.
- **`validateScene`** (`src/scene/validateScene.ts`, ADR-0112): validação estática (dados, sem GPU) —
  interpenetração, flutuação, tombado, vão impulável, attach. 0 erros é pré-requisito antes de qualquer
  validação visual. Thresholds default vivem no próprio `validateScene`; a chamada sobrescreve por
  parâmetro. O relatório completo vai para `.cortex/validation/`.
- **Ganchos de inspeção no engine** continuam (para o `playtest` headless do backlog): `Game.inspect`
  (`src/core/InspectCamera.ts`, câmera livre que vence a do jogo no render) e
  `window.__cortexPlaytest.play()` (aperta ▶ Play como o usuário faria; o parâmetro `play` da URL pula a transição
  edição → jogo, onde jogos reconstroem estado — SPEC-0277).
- **Skills/agentes** do `.claude/` servem ao Claude Code aberto neste repositório; o instalador não os
  leva mais (backlog da SPEC-0737).
- **Ponte local do auto-rig** (SPEC-0746, ADR-0747): as tools `rig_*` (`mcp/tools/rig.ts`) mexem no painel
  "Auto-rig de personagem" do Studio **aberto**. O main sobe um HTTP só em `127.0.0.1` (porta livre, token;
  `electron/main/rigBridge/`) e publica `{ port, token, pid }` em `~/.cortex-studio/rig-bridge.json`
  (`CORTEX_RIG_BRIDGE_FILE` troca); o MCP (`mcp/rigBridgeClient.ts`) faz `POST /rig { cmd, args }`, o main
  repassa por `rigRemote:command` e o `RigRemote.ts` do renderer responde por `rigRemote:reply` (prazo 15 s; 180 s
  no gravar do GLB). Só responde com a aba Animações à mostra. **Armadilha:** a foto lê o canvas no mesmo quadro
  em que desenha (o WebGL não preserva o buffer); dois Studios abertos: o último a subir é o do arquivo, e o que
  sai só apaga o arquivo se o `pid` é o dele.
- **Animação por IA** (ADR-0765, SPEC-0766): o Claude autora o clipe por **poses-chave**, sem modelo de ML e sem o
  Studio aberto. `anim_skeleton` lê os nós do GLB com a pose de descanso no espaço do modelo
  (`mcp/anim/glbSkeleton.ts`); `anim_write_clip` interpola as poses por spline, amostra a 30 fps e leva o giro dos
  **eixos do modelo** ao local do nó (`mcp/anim/keyposes.ts`: `descanso · W⁻¹ · D · W`), gravando pelo
  `replaceAnimations` do ADR-0705; `anim_preview` renderiza a folha de quadros no Blender headless
  (`mcp/anim/renderClip.ts`) a partir de uma cópia do GLB só com aquele clipe. O resultado é um clipe comum do GLB.
  O `anim_preview` aceita `hide` (nós sem malha na cópia, ex. a arma que o jogo não liga) e a vista `eye`, a câmera de
  primeira pessoa no olho com `eyeOffset` (SPEC-0798).
  **Armadilhas:** o deslocamento vai ao espaço do pai pela inversa da matriz de mundo dele (cobre o `Armature` em
  0,01 do Mixamo e escala desigual); em GLB com a malha no nome do osso, o canal vai para a junta pelo índice; a
  fonte das poses não fica guardada; o Blender roda com o stdout descartado, porque o stdout do servidor é o protocolo.
  Em clipe que anda (SPEC-0773) a câmera da prévia acompanha o deslocamento horizontal do ponto médio das juntas,
  medido contra a primeira coluna e só acima de 15% do quadro; o que sobe (pulo) aumenta o quadro. O quanto o
  personagem andou vem só no texto da resposta.
- **Clipe base** (ADR-0769, SPEC-0770): pose escrita sobre o descanso sai dura, então o `anim_write_clip` aceita
  `base` (um clipe que o GLB já tem, em geral mocap). O clipe novo copia todos os canais do base, reamostrados
  (`mcp/anim/baseClip.ts`), e as poses mexem só nos nós citados: `blend: replace` põe a pose relativa ao descanso no
  lugar do canal, `blend: add` soma o giro por cima do base (`(Wp⁻¹ · D · Wp) · base`). **Armadilhas:** com `loop`,
  o ciclo só fecha se a duração cobrir um número inteiro de voltas do base (a resposta avisa); canal de morph não é
  copiado.
- **Biblioteca de clipes e retarget** (ADR-0771, SPEC-0772): `anim_import_fbx` converte uma pasta de FBX (Mixamo sem
  skin) num GLB só com esqueleto e um clipe por arquivo (Blender headless por arquivo, `mcp/anim/importScript.ts`; a
  junção é o `replaceAnimations`). O `anim_write_clip` aceita `baseGlb`: o clipe base vem desse outro GLB e é levado
  ao esqueleto de destino em Node (`mcp/anim/retarget.ts`), casando os ossos pelo nome sem o prefixo `mixamorig`:
  `W_dst(t) = W_org(t) · W_org_descanso⁻¹ · A · W_dst_descanso`, quadril na proporção das alturas, osso auxiliar com
  metade do giro do irmão. **Armadilhas:** o alinhamento `A` (pose T contra pose A) vale só para braço, perna e falanges dos dedos (SPEC-0800);
  aplicado à coluna e ao pescoço ele inclina o corpo, porque ali a diferença é de onde a junta foi posta; a busca do
  Mixamo devolve clipe sentado para nomes como `Talking` e `Pointing`: conferir a prévia; os dois modelos precisam
  olhar para +Z.
- **Pacote de animações** (ADR-0774, SPEC-0775): a biblioteca de mocap NÃO fica na engine. É um pacote em repositório
  próprio (ADR-0640), com `kind: "animations"` no `cortex-package.json` (`src/io/packages/manifest.ts`), declarado no
  `cortex.json` do jogo e instalado pelo Studio em `assets/packages/<id>/`. As ferramentas de animação o leem por
  `package:<id>` ou `package:<id>/<biblioteca>` onde o GLB é só lido (`anim_skeleton`, `baseGlb`):
  `mcp/anim/animPackages.ts` acha o GLB pelo manifesto. O `anim_import_fbx` grava ao lado do GLB um catálogo JSON
  (`mcp/anim/libraryCatalog.ts`: tipo = subpasta, duração, menor altura do quadril, deslocamento) e tira o canal
  parado no descanso. Projeto criado pelo Studio já declara `cortex-mixamo-animations` (SPEC-0777:
  `DEFAULT_PROJECT_PACKAGES` em `electron/main/engineVendor.ts`); projeto antigo acrescenta a linha. **Armadilhas:** o MCP não instala pacote (é o Studio, ao abrir o projeto); o export do jogo
  não leva o pacote de animações, e não precisa: o clipe usado fica no GLB do personagem; catálogo e GLB são gerados
  juntos e publicados juntos numa versão do pacote.
- **Pacote de modelos** (SPEC-0831): cenário pronto e pesado, refeito a cada ajuste de arte, fica num pacote `kind: "models"` em vez do git do
  jogo. O nó cita `assets/packages/<id>/<arquivo>.glb`; o export leva só o `.glb` citado (cena, código ou `.json` na raiz de `assets/`) e **para**
  se ele não estiver instalado.
- **Mocap primeiro, pose nova se faltar** (SPEC-0776): `anim_library` procura no catálogo por palavras
  (`mcp/anim/librarySearch.ts`: casa sem o sufixo `ing`/`e`/`s`, ordena por palavras casadas, postura e nome mais
  enxuto). O `anim_write_clip` aceita `baseSearch`: usa o clipe que casa **todas** as palavras; sem nenhum, as poses
  vão sobre o `idle` do próprio GLB com `blend: add`, ou sobre o descanso, e sem poses é erro com os mais próximos.
  **Armadilhas:** a busca é por palavra em inglês, não por sentido; casar o nome não garante o movimento (o `Reload`
  do Mixamo é recarga correndo, com 11,9 m de deslocamento): a resposta nomeia o clipe e a conferência é a prévia.
- **Auto-rig pelo MCP** (ADR-0767, SPEC-0768): `anim_rig` cria esqueleto e skin de um GLB que não tem, com as juntas
  dadas pelo Claude (nome, pai, posição em metros). `mcp/anim/rigBones.ts` valida e completa as caudas;
  `mcp/anim/rigScript.ts` é o script do Blender (bone heat, até 4 influências, GLB novo `<nome>-rigged.glb`). O
  `anim_preview` sem clipe mostra a pose de descanso com a medida de cada vista, e `skeleton` desenha os ossos por
  cima. Só para malha que deforma (NPC, animal, cauda, bandeira); peça rígida anima pelo nó. **Armadilhas:** no glTF
  os vértices vêm duplicados por face e a malha fica em ilhas soltas, então o bone heat roda numa **cópia soldada** e
  os pesos voltam por posição (sem isso: 0 vértices resolvidos); o importador do Blender cria uma `Icosphere` de 1 m
  para exibir os ossos, que fica fora do enquadramento; GLB com textura externa precisa da URI absoluta na cópia
  temporária da prévia; o rig reexporta o GLB pelo Blender, então riga-se o arquivo de origem, antes do cook.

## 7. Fluxo de ponta a ponta (um nó vira jogo)

```
level.json (nó)  ──buildScene──▶  Object3D (mesh)  + Entidade ECS (componentes)
   + overlay (edições)                  │                    │
   (overlay vence)                      │            Systems (tick) movem/animam
                                        ▼                    │
                                  renderizado          quem escreve o transform?
                                                        · Rapier → escreve no Object3D
                                                        · resto → TransformComponent
                                                          + Object3DSyncSystem
```

## 8. Armadilhas conhecidas (já mordemos)

- **Terreno que volta para trimesh sem avisar (SPEC-0759).** `terrainHeightfield`
  devolve `null`, e o nó vira trimesh com a memória de antes, quando o nó de
  `Terrain` tem giro, escala não positiva, morph ou o `position` fora de `(res+1)²`
  vértices. O mesmo vale para o Studio ou o host anterior à grade (sem
  `ColliderDesc.heightfield` / `colliderHeightfield`) e, no raycast nativo, para
  o host sem `addGrid` ou o buffer que o `HeightGrid` recusa (X diferente numa
  coluna, Z numa linha). O chão continua certo; só a economia some. Para medir a
  RAM da grade, confira que o terreno não caiu nesse caminho.
- **Vite do projeto varrendo as worktrees em `.claude/` (SPEC-0696).** O padrão do
  vite parte o pré-bundle de todo `.html` da raiz e observa a raiz inteira. Com 43
  worktrees do jogo em `.claude/worktrees/` (66 mil entradas), o 1º Play do DDD 00
  com cache frio passou de 240 s sem responder: 10 mil operações de disco na fila e
  50 mil observadores. O template agora fixa `optimizeDeps.entries: ['index.html']`
  e ignora `.claude`/`.cortex`/`.cortex-cache` DA PRÓPRIA RAIZ por caminho absoluto
  (o glob `**/.claude/**` cegaria o vite de cada worktree): 3 s. Projetos antigos
  precisam da mesma mudança no seu `vite.config.ts`. O Preview ainda reinicia o vite
  sozinho até 2 vezes se ele não responder em 60 s.
- **Host nativo: GLB carregado guarda cópia em RAM do que já está na GPU.** O
  `gltf.parser` retém o GLB inteiro e os mips KTX2 transcodificados ficam em
  `mipmaps[i].data` depois do upload — tudo memória externa do Hermes (teto 2 GB).
  Um mapa com streaming de LOD (crash-racer, 14 assets × 3 LODs) chegou a
  2,19 GB e caiu com `HermesGC: OOM`. `AssetLoader.loadGLTF` agora remove o
  parser e chama `releaseKtx2DataAfterUpload` (SPEC-0286): 1,76 GB → 349 MB nas
  42 combinações. Consequência: textura KTX2 de GLB **não** pode ser reenviada
  (`needsUpdate`) depois do upload. Ao medir memória, use o `external` do
  `perf-log.txt`; os contadores `arraybuffers:` da mesma linha são ACUMULADOS,
  não memória viva.
- **Soltar um GLB um por um: `AssetLoader.release(url)` e a `AssetResidency`** (SPEC-0753,
  ADR-0754). O `dispose()` do three solta a GPU mas não fecha a imagem decodificada
  (`ImageBitmap`, o bitmap do shim nativo): só o `release(url)` (e o
  `disposeObjectResources(root, { closeImages: true })`) chama o `close()`. Imagem
  fechada não sobe de novo: um clone ainda vivo perde a textura. Por isso a
  `AssetResidency` (GLBs sob demanda, orçamento em bytes, LRU) só solta o que tem
  contador 0 (`acquire`/`unref` por clone vivo) e nenhum dono (`hold`/`unhold`), e o
  `trim()` roda no fim de cada carga, não por quadro. O `AssetLoader` divide a carga em
  andamento da mesma URL (uma promessa por URL até terminar).
- **Imagem solta em BC7 só pela lista do jogo** (SPEC-0755, ADR-0756). O cook converte
  para KTX2 só o PNG/JPG que o `cortex.json.cookTextures` casa, e grava o manifesto
  `assets/cooked-textures.json`. No host, o `loadTexture` público (`scene/cookedTextures.ts`)
  troca a URL pela versão BC7 e solta os dados da CPU depois do upload. Depois disso, um
  `needsUpdate` vira no-op com aviso e um `clone()` sobe vazio. O flip vai gravado no
  arquivo (`flipY` da lista, padrão `true` como o PNG), porque a textura comprimida ignora
  o `flipY` no upload. Quem lê os pixels na CPU, ou usa a imagem como dado, fica fora da lista.
- **Camada do terreno e textura de estrada: uma textura por URL, sem clone** (SPEC-0757,
  ADR-0758). As duas passam pelo `tiledTextureCache` (`scene/tiledTextures.ts`), que carrega
  pelo mesmo caminho do `loadTexture` (no host, o `.ktx2` do manifesto) e aplica o wrap, o
  sRGB e a anisotropia do uso uma vez, antes do upload. A estrada não clona mais (o clone de
  uma BC7 subiria vazio), e todas as estradas da mesma URL dividem a textura. A camada do
  terreno chega por promessa: o `Terrain` só a põe no nó se a camada ainda for a mesma. A
  carga que chega depois de um `clear()` do cache é descartada.
  A pintura do terreno (splat, camadas, pincel, serialização, material) mora em
  `scene/terrainPaint.ts`; o `Terrain` só delega. O cache de camada é **um por tipo e
  anisotropia** (`terrainLayerTextures.ts`, SPEC-0780): cor em sRGB, normal/ARM/normalRough
  lineares (`NoColorSpace`), e a anisotropia de um terreno não vaza para outro com a mesma URL.
- **Orçamento de 16 texturas do terreno no nativo** (SPEC-0780). O WebGPU padrão dá 16
  texturas amostradas por estágio, e o grupo 1 já usa 6 (as cascatas de sombra): o grupo 2 do
  `terrainSplat` tem 10. Splat + 4 cores + DFG = 6; cada tipo de textura de camada ligado
  (normal, ARM ou normalRough) soma 4. Dois tipos juntos (14) fazem o modelo **recusar** e o
  terreno volta ao three em JS (censo: `terrainSplat:textureBudget`) — o fps cai sem erro.
  Normal + rugosidade variável no nativo = `normalRough` (uma textura). Mais que isso exige
  `texture_2d_array` (backlog da SPEC-0780).

- **Glifo exótico na UI aparece no Studio e VIRA CAIXINHA no export.** O
  rasterizador nativo (`text_raster.cpp`) tem UMA fonte (`Roboto-Medium.ttf`, 2772
  codepoints) e **nenhum fallback**: codepoint fora da `cmap` desenha o `.notdef`.
  O DOM do Studio esconde isso caindo numa fonte de símbolos do sistema, então o
  preview **não** é prova. Foi o ícone `✦` do Guarda-roupa do teste4 (e antes o
  `★` das estrelas do placar). Não confie no olho: `↑` e `↓` **estão** na fonte,
  `←` e `→` **não**. Use só glifos do contrato (`ui-font-glyphs.json`,
  ADR-0170) — `› ‹ » « × · • ° ◊ † ‡ § ¶ ↑ ↓ ∆ ∞ ≈ ±` valem;
  `✦ ★ ← → ✓ ✗ ⚙ ● ○ ■ ◆ ♪ ♥` não. Ícone figurativo se faz com
  `backgroundImage`/painéis, não com glifo. O lint que trava isso está em
  `tests/native/font-glyphs.test.ts` (engine) e no `tests/uiGlyphs.test.ts` de
  cada jogo. Com **fonte de arquivo do jogo** (`loadUiFont`/`@font-face`,
  ADR-0715) vale a mesma regra para ela: o contrato é por fonte
  (`font-glyphs.mjs emit <fonte.ttf> <saida.json>`).
- **Fonte de arquivo por widget (ADR-0715/SPEC-0716).** Família registrada uma vez
  (`loadUiFont(família, url)` ou `@font-face` no template) e usada por
  `fontFamily`/`font-family`/`ctx.font`. DOM: `FontFace` + `document.fonts`. Nativo:
  `__cortexLoadFont` lê pelo `readAssetBytes` (pak ou solto) e guarda em
  `native/src/shims/font_registry.cpp` (família → `stbtt_fontinfo`, "" = Roboto);
  `__cortexRasterText` recebe a família no 4º argumento e `__cortexFontMetrics` dá
  ascent/descent em EM pro canvas 2D. **Armadilha:** os caches do canvas 2D
  (máscara, medida, métrica) guardam por família o que acharam na 1ª consulta —
  desenhar com a família ANTES do `loadUiFont` deixa a Roboto presa no cache.
- **Host nativo: glb INTERLEAVED renderiza esticado (espeto de mesh).** O
  `WebGPURenderer` no host (wgpu-native) renderiza ERRADO geometria com atributos
  interleaved (POSITION/NORMAL/UV num bufferView com byteStride) — triângulos
  gigantes atravessando a cena. É a mesma razão do `mergeStaticScene` de-interleavar
  (SPEC-0136). Ao carregar um `.glb` DIRETO no host (sem passar pelo merge — ex.:
  cidade assada, SPEC-0140), aplique `deinterleaveGeometry()` em cada mesh antes de
  renderizar. O dado pode estar 100% correto; o bug é só o layout.
- **Export: o cook INTERLEAVA os glb — `attribute.array` cru vira lixo no PC.** O
  cook (ADR-0108) lê e regrava cada `.glb` com `gltf-transform` pra converter as
  texturas em KTX2, e na regravação os atributos saem num bufferView ÚNICO com
  `byteStride`. O `GLTFLoader` então entrega `InterleavedBufferAttribute`, cujo
  `.array` é o bloco INTEIRO (posição, normal, uv, joints e pesos juntos) — não a
  fatia do atributo. Código que percorre `attribute.array` direto funciona no
  Studio (assets fonte, densos) e **quebra só no export**: lê valores de outros
  atributos e ESCREVE por cima da geometria. Use sempre `count` +
  `getComponent`/`setXYZW`, que resolvem stride e offset (e o `normalized`) nos
  dois layouts. Mordido no guarda-roupa do teste4: toda peça de roupa re-skinnada
  sumia do boneco no PC e só o capacete (peça rígida, que não toca em buffer)
  aparecia — spec 0029 do jogo.
- **Host nativo: `COLOR_0` (vertex color) num MeshStandardMaterial → prédio BRANCO.**
  O naga (WGSL do wgpu-native) miscompila o caminho vertex-color+map (o Dawn/browser
  tolera), e o material renderiza branco (textura ignorada). Evite `COLOR_0` nos
  assets do export nativo, ou dropar no carregamento (SPEC-0140).
- **`window.confirm`/`alert` quebram o foco do renderer no Electron** — os diálogos
  síncronos do Chromium fazem os inputs da página pararem de aceitar teclado até a
  janela perder e recuperar o foco (foi o "input do chat travado até CTRL+R" após
  limpar o histórico). No renderer da IDE use **sempre** a ponte IPC:
  `window.electronAPI.confirmDialog/infoDialog/errorDialog` (handlers `dialog:confirm`/
  `dialog:info`/`dialog:error` no `electron/main/prefsDialogsIpc.ts`, via `dialog.showMessageBox`/
  `showErrorBox` nativos, que não têm o bug).
- **Renomear o Studio move o `userData` e zera o usuário** — o diretório de dados
  (`preferences.json`, `chats/`, `sessions/`) sai do **nome do app**, que no build
  empacotado vem do `productName` do `electron-builder.json`. Trocar o nome do
  produto faz o Studio abrir num diretório novo e vazio, sem erro nenhum. Por isso
  o `main.ts` fixa o caminho no boot (`app.setPath('userData', …)` com
  `APP_DATA_NAME`, SPEC-0179). Duas sutilezas: **(a)** fixar com `app.setName()`
  também funcionaria, mas o nome do app é o **título default** de janelas sem
  `<title>` (a splash apareceria no Alt+Tab com o nome antigo); **(b)** `setPath`
  **sobrescreve** o `--user-data-dir` da linha de comando — sem a guarda
  `commandLine.hasSwitch('user-data-dir')`, rodar o Studio com perfil separado
  (validar UI sem sujar o perfil real) escreve calado no diretório real.
- **Electron não entrega drag-and-drop nativo pra DENTRO do iframe do Preview** —
  arrastar da IDE pro viewport mostra 🚫 e o `drop` nunca dispara no documento do
  jogo (em browser puro funciona). Qualquer feature de DnD IDE→viewport precisa
  capturar o drop **no documento da IDE** (overlay sobre o palco) e repassar pela
  ponte postMessage (ver SPEC-0090).
- **Studio morto à força corrompe o disk cache do Chromium** — `Ctrl+C` no
  `electron-vite dev`, fechar o terminal ou um crash de renderer deixam o índice
  **blockfile** (cache HTTP + code cache) inconsistente, e o boot seguinte cospe
  `Critical error found -8` (= `ERR_INVALID_LINKS`, enum interna do disk cache,
  não `net::Error`) + `No file for <hash>`. É ruído inócuo — o Chromium recria o
  cache sozinho — mas mascara erro de verdade. O `electron/cacheHygiene.ts`
  detecta o shutdown sujo por sentinela (`<userData>/cortex-session.lock`) e
  purga `Cache`/`Code Cache` no boot, **antes da primeira `BrowserWindow`**
  (depois disso o índice já está aberto e mexer vira corrida). A purga **esvazia
  o conteúdo e mantém a raiz** — apagar a raiz cai no delete-pending do Windows
  (mesma armadilha do ADR-0101). Ver ADR-0141.
- **Studio agora é instância única** (`requestSingleInstanceLock`, ADR-0141) —
  abrir de novo foca a janela existente. Duas instâncias dividiriam o mesmo
  `userData` (disk cache, `preferences.json`, `chats/`, `sessions/`) com a última
  escrita vencendo em silêncio.
- **`overlay.data` é SUBSTITUÍDO no seed** do `attachEditor` (`overlay.data = f.data`,
  async). Por isso o `OverlayStore` lê `overlay.data` **dinamicamente** — capturar
  por referência fazia a autoria escrever num objeto órfão e o save perder tudo.
- **Campo `type` em Component** sombreia a chave do ECS (§2) — a entidade some das
  queries. Use outro nome (`bodyType`).
- **Autoria de física só em NÓS** — objeto criado em `main.ts` não persiste (o
  `buildScene` só reconcilia nós). O Inspector bloqueia com aviso.
- **Rapier é dono do transform** — não misturar com `Object3DSyncSystem` no mesmo
  objeto.
- **Persist tem debounce (500ms)**; trocas de física usam `persist(true)` (imediato)
  pra sobreviver a reload/Play logo em seguida.
- **Character visível afunda se o mesh tiver origem no centro.** O `CharacterBody`
  ancora os **pés** no chão. Modelos de personagem têm origem nos pés (ok), mas as
  **primitivas** (cilindro/box/esfera) têm origem no **centro** → sem compensar, o mesh
  afundava metade da altura. O `buildScene` calcula `footOffset` (origem→base) do bounds
  e o `CharacterPhysicsSystem` ancora `t.y − footOffset`. No FPS não aparecia (corpo
  escondido); apareceu no top-down (corpo visível). ⚠️ A **autoria ao vivo** (Inspector
  → Física → Character, `PhysicsAuthoring.addCharacterEntity`) calcula o **mesmo**
  `footOffset` — senão um Character criado pelo Inspector afundava no Play (`footOffset`
  0) enquanto o declarado no JSON não. **Nota de design:** Character é p/ quem **anda**
  (player/NPC com gravidade); NPC/prop **parado** deve ser `static`, não Character (o
  Character é dirigido pela física, então o gizmo "briga" com ele no editor).
- **Raycast por-frame NUNCA pode incluir `SkinnedMesh`** (ADR-0118). O `three`
  computa o skinning **por vértice na CPU a cada raio** (`boneTransform`) e o BVH
  (SPEC-0108) pula skinned de propósito — um personagem denso na cena derrubou o
  export nativo (Hermes) de ~40 pra **4,7 fps** (~190 ms/frame só de raycast), e
  o raycast do three **não pula objeto invisível** (o mannequin oculto sob a casca
  cute custava igual). Filtrar **ANTES** do `intersectObjects` (montando a lista
  de alvos sem skinned — ver `isSkinned` em `raycastAccel.ts`), nunca só nos hits
  (`isUnder`/`isCamIgnored` rodavam DEPOIS da interseção já paga). O picking do
  editor pode raycastar skinned (custo pontual de clique). Colado nisso: o
  `GameLoop` **limita o deltaTime a 100 ms** — sem o clamp, um frame lento faz a
  gravidade integrar um passo maior que o `stepHeight` e o personagem atravessa o
  chão (era o "respawn infinito" do export a <9 fps).
- **Teto de fps num monitor com vsync (ADR-0257 / SPEC-0258).** `game.maxFps`
  usa **alvo acumulado** (`proximoAlvo += orçamento`); a forma "pula se passou
  menos de 1/maxFps desde o último frame" entrega **37,5 fps quando se pede 60**
  a 75 Hz, porque todo vsync de 13,3 ms cai abaixo do orçamento. E só divisores
  do refresh dão frames iguais — 60 a 75 Hz acerta a média com judder de 1 frame
  em 5 (avisado por `debug('loop')`; `game.refreshHz` dá o número).
- **Filtro das rodas por callback não existe no host (SPEC-0209).** O shim
  nativo ignora o `predicate` do `updateVehicle` (só avisa no console): o
  fantasma de respawn do kart-racer, feito por monkey-patch com predicate, **só
  funcionava no Studio**. Filtrar rodas é por **grupos**
  (`vehicle.wheelFilterGroups`). O shim também não tem
  `wheelSuspensionRestLength`/`Stiffness` — o `Vehicle` guarda a própria cópia.
- **`GroundAdhesion` lança o raio central da BASE dos pneus, não da origem.** O
  `followGround` original lançava da origem do corpo porque o `.glb` do kart
  tinha a origem embaixo; num modelo com origem no centro do chassi o raio não
  alcançava o chão e o carro nunca aderia.
- **Física do veículo amarrada ao fps (corrigido, ADR-0257).** O
  `VehicleControlSystem` dava um `physics.step()` por frame com o timestep
  padrão do Rapier (1/60): a 75 fps o carro andava 25% rápido demais, e um teto
  de fps mudaria a jogabilidade. Agora é **semi-fixed** (N passos iguais ≤ 1/60,
  `world.timestep` restaurado depois). Passo fixo SEM interpolação não serve: a
  75 Hz, 1 frame em 5 fica sem passo e o carro parado nele.
- **O 1º tick do world roda ANTES do 1º render — e o three só computa
  `matrixWorld` no render.** Qualquer raycast nesse tick enxergava TODO mesh na
  **identidade** (origem = tipicamente o spawn do player): o spring arm da câmera
  de 3ª pessoa "colidia" com um objeto a 50u dali e abria o jogo com a câmera
  **colada** no player por 1 frame. O `buildScene` fecha com
  `updateMatrixWorld(true)` na cena (e o `addSceneNode` no objeto adicionado) —
  raycast funciona no frame 0 sem depender de render prévio. Ao criar outro
  caminho que **monta objetos e raycasta no mesmo tick**, garanta a mesma passada.
- **Dentro do `render` a cena está com `matrixWorldAutoUpdate = false` (SPEC-0680, ADR-0681).** O
  `installSingleMatrixUpdate` (`src/render/SingleMatrixUpdate.ts`, instalado no construtor do `Renderer`) faz UMA
  travessia por render de fora de cada cena e desliga o auto-update até o fim dele, para os renders aninhados (cascatas
  de sombra) não percorrerem a árvore de novo. Quem MOVE pose no meio do render (callback de render, `updateBefore` de
  nó — o CSM com as luzes das cascatas) atualiza a matriz do que moveu; fora do render a cena volta ao normal. Com o
  espelho nativo instalado o embrulho passa direto.
- **Raycast de gameplay tem que ignorar o chrome do editor.** O gizmo
  (`TransformControls`) e helpers ficam **na mesma cena** (bundle de dev). O
  `editorInternal` fica na **raiz** do helper, mas o raycast acerta as **peças
  filhas** (XYZ/X/Y/Z/AXIS…) sem o flag — então o `CharacterPhysicsSystem` "aterrava
  no gizmo" e o player **subia** ao andar (com o gizmo seguindo o player selecionado).
  Quem faz raycast na cena (`[three]`) deve pular `editorInternal` subindo a cadeia de
  **ancestrais** (não só o objeto-folha) — ver `isEditorChrome` no
  `CharacterPhysicsSystem` e `isEditorInternal` no `ObjectEditSystem`.
- **O chrome do editor tem que SOBREVIVER à troca de fase.** Voltar ao menu e entrar
  noutra fase chama `game.reset()` → `World.clear()` + `Scene.disposeAll()`. Os
  **sistemas/entidades** do editor sobrevivem via `keepOnClear` (câmera livre, seleção,
  gizmos, o "alvo" invisível — marcados em `attachEditor`). Mas os **objetos visuais**
  deles vivem na **mesma cena** e seriam apagados pelo `disposeAll` — foi assim que o
  **gizmo de seleção (eixos) sumia** ao trocar de fase (o sistema vivia, mas seu
  `TransformControls` fora desanexado + disposto). Regra: `Scene.disposeAll` **preserva**
  (não remove nem dispõe) filhos marcados `userData.editorInternal` (gizmo de eixos,
  contornos de collider/character/vegetação, anel de pincel) **ou** `userData.cortexKeep`
  (helpers de luz/câmera e a câmera do jogo — que ficam na **hierarquia**, então NÃO são
  `editorInternal`). Ao adicionar um overlay visual novo do editor à cena, marque um dos
  dois — senão ele some na 2ª fase. Em produção não há editor (nada marcado) → dispõe tudo.
- **Troca de fase NÃO pode vazar: todo listener de system sai no `dispose()`**
  (SPEC-0152). Um system que faz `addEventListener` no construtor (canvas/document)
  **tem** que sobrescrever `dispose()` com o `removeEventListener` — o `World.clear()`
  chama. Sem isso a closure retém o system → câmera → **raiz da cena da fase
  anterior inteira**, uma por fase (foi o caso do `mousedown` do
  `ThirdPersonControlSystem`/`FirstPersonCameraSystem`: memória e GPU cresciam a cada
  fase — e no host nativo ainda impedia o GC de liberar os wrappers de GPU). No mesmo
  pacote: `setPostFX(novo)` **dispõe o anterior** (pipeline/bloom vazavam por fase) e
  `reset()` zera o PostFX, chama o nudge de GC do host (`__cortexGC?.()`, ADR-0153) e,
  com `reset({ releaseAssets: true })`, despeja os caches de asset
  (`clearSceneAssetCaches`: GLTF/textura/áudio/BVH). Os caches por URL **não expiram
  sozinhos por design** (trocar de fase reusa peças de kit) — o platô é o conjunto de
  assets únicos; despeje nos pontos de troca larga (menu/mundo).
- **`onBeforeCompile` NÃO roda no `WebGPURenderer`** (o renderer do engine é
  node-based, mesmo no fallback `forceWebGL`) — falha **silenciosa**: sem erro, o
  efeito só não aparece. Efeito custom de shader tem que ser **TSL/NodeMaterial**
  (`colorNode` etc.; ex.: splat do terreno, SPEC-0063). Valide rendering no harness
  (`.design-proto/`) com `WebGPURenderer`, não com `WebGLRenderer` clássico.
- **Hot reload de script: módulo que exporta algo que não é `ScriptBehavior` recarrega a
  página** (SPEC-0697). Um `export const VELOCIDADE = 3` ou um helper exportado num arquivo
  de `scripts/` faz o `hotReplaceScripts` devolver `false` e o plugin chamar `invalidate()`
  — reload completo, o estado some. Constante/helper compartilhado vai para fora de
  `scripts/`; tipos podem ser exportados (somem na compilação).
- **Hot reload re-roda o TOPO do módulo de script a cada save.** Listener de `document`,
  `globalThis.__x`, `setInterval` ou cache de módulo no topo **duplicam** a cada save. Efeito
  vai no `onStart` e é desfeito no `onDestroy`.
- **Hot reload de GLB PULA raiz animada ou presa a ECS** (`userData.cortexAnim`, clipes no
  GLB novo, ou `Object3DComponent` apontando para ela: Character/Collider2D/Rapier). Bbox,
  corpo e mixer dependem da geometria velha; o aviso no console diz o nó. Reiniciar o Play
  resolve.
- **Watcher do Vite vendo `.claude/worktrees/`**: worktree aninhada no projeto faz qualquer
  edição lá recarregar o jogo. O template ignora as pastas de ferramenta da própria raiz
  por caminho absoluto no `server.watch` (`isToolPath`, SPEC-0696; o glob `**/.claude/**`
  cegaria o vite de uma worktree), e o `hotUpdate` do plugin descarta as mudanças sob
  `.claude/` mesmo em jogo antigo sem isso.

## 8b. Narrativa: diálogo + UI de runtime (`src/dialogue/`, `src/narrative/`) — ADR-0070

Primeiro pedaço de **UI de runtime** do engine e a base de jogos narrativos. Tudo
**desacoplado** do resto (sem ECS, sem Three): diálogo é **dado** (como animação,
SPEC-0054), não comportamento — passa no teste do ADR-0055 (não há conflito de dono;
não escreve transform).

- **`DialogueGraph`** (Zod) — grafo de conversa: nós (`text`/`speaker`/`choices`/`next`)
  com efeitos `set` (flags) e `give` (pista). `parseDialogueGraph` valida + checa
  integridade referencial.
- **`DialogueRunner`** — percorre o grafo. **Lógica pura/testável**: `start`/`choose`/
  `advance`/`done`. Aplica `set` no `StoryState` e emite `give` via `onClue`.
- **`StoryState`** (`src/narrative/`) — store de flags, serializável. **Base do save
  narrativo.** O engine **não** tem sistema de investigação/caso — isso é do jogo
  (decisão registrada no ADR-009 do DDD-61); a ponte é só o callback `onClue` (id de
  pista, string). O engine não sabe o que é uma pista.
- **UI** (`DialogueUI` + `startDialogue`) — **DOM overlay** (espelha
  `createDomLoadingScreen`, §6/`LoadingScreen`), não quads no Three. `startDialogue`
  liga runner+UI+teclado e devolve um handle com `active` (use em `pauseWhen`). ⚠️ O
  gameplay (WASD/mouse-look) deve **pausar/ignorar** input enquanto `active`.

## 8b2. UI de runtime: escala responsiva por resolução (`src/ui/runtime/`) — SPEC-0129

A UI de runtime (ADR-0102: `UiLayer` + `DomUiBackend`/`RendererUiBackend`) posiciona
cada widget em **px lógicos ancorados** — telas autoradas contra a resolução default
(**1920×1080**). Como o `viewport` cresce com a tela, sem escala a UI ficava
**minúscula em 4K** (menus, resultados, créditos, HUD). O fix (SPEC-0129):

- **`uiScale(viewport) = clamp(viewport.height / 1080, 0.5, 4)`** — 1080p → 1 (sem
  regressão), 4K → 2, 720p → ~0.67. Escala pela ALTURA.
- **Espaço de design**: `UiLayer` posiciona TUDO em `designViewport = real / scale`
  (altura sempre ~1080), então o layout é o mesmo em qualquer resolução; o backend
  **estica** esse espaço pro real pela escala.
  - `DomUiBackend`: `transform: scale(s)` na raiz — posições/fontes/bordas crescem
    juntas e vetoriais (nítido). `s === 1` ⇒ transform vazio.
  - `RendererUiBackend`: câmera no espaço de design, região de render/RT = `design ×
    scale` (nativo/console). Texto é upscalado (bitmap) — leve suavização em 4K.
- `UiBackend.sync(widgets, viewport, scale?)` — 3º param default 1. `UiLayer.viewport()`
  devolve o espaço de DESIGN (templates posicionam nele).

⚠️ **Autore SEMPRE pensando em 1920×1080** — o engine cuida da escala. Não crave
tamanhos "pra 4K" no HTML/HUD; some a portabilidade entre resoluções.

## 8b2b. UI de runtime: `<canvas>` (`UiCanvas`) — ADR-0315 / SPEC-0317

`UiCanvas` (tag `<canvas>`, estende `UiPanel`) é dono de um `HTMLCanvasElement` real.
- `DomUiBackend`: o nó do widget **é** o canvas (vai pra raiz da UI) — o browser pinta.
- `RendererUiBackend` (nativo): quad `MeshBasicMaterial` com `CanvasTexture` (sRGB,
  `toneMapped=false`, blend do ADR-0105) no rect de conteúdo (rect − borda). A cada
  `sync`, canvas **visível** com `__cortexVersion` diferente do subido → `needsUpdate`
  (o upload lê `canvas.rgba` → rasteriza a fila adiada do ADR-0312). Bitmap com outro
  tamanho → textura/material novos (descarte adiado). Sem `__cortexVersion` (canvas que
  não é do host) → re-sobe todo quadro visível.
- Atributos `width/height` = bitmap; widget `width/height` = exibido (0 = o do bitmap).

⚠️ Canvas no nativo agora custa de verdade (rasterizar em JS + subir) a CADA mudança —
quem redesenha todo quadro paga todo quadro. Ponteiro não chega ao elemento no host.

**Transform do conteúdo (ADR-0819 / SPEC-0820).** `contentTransform` (afim do CSS `matrix(a,b,c,d,e,f)`, bitmap →
conteúdo) gira/escala/desloca o bitmap na GPU, cortado pelo rect e pelo `cornerRadius`; o que o bitmap não cobre fica
transparente. Trocar o transform pelo `set()` não re-sobe pixels: é o caminho de radar/minimapa (arte pintada uma vez,
só a matriz por quadro). `mipmaps` liga a cadeia de mips (vale ao criar a textura).
- Renderer: `uiCanvasVisual.ts` (o quad saiu do `RendererUiBackend.ts`) com o material TSL de `uiCanvasMaterial.ts`;
  a UV é `uiCanvasUvRows` (`uiCanvasUv.ts`, pura): duas linhas `tu = r0·(u,v,1)`, `tv = r1·(u,v,1)`.
- UI nativa: o registro ganhou `QUAD_UV2_AT` (local 10); `repeat/offset` vira as duas linhas e o `w` da segunda corta
  fora do bitmap. O canvas é lido pelo `UI_IMAGE_KEY` (corta pelo raio, como a imagem).
- DOM: com transform o nó é uma div cortada com o canvas dentro (`transform: matrix(...)`, origem 0 0).

## 8b3. UI de runtime: mouse/toque (`UiLayer`) — SPEC-0133

Além de gamepad/teclado, o `UiLayer` faz **hit-test de ponteiro** — um só código pros
DOIS backends. Eventos `pointerdown`/`pointerup`/`pointermove` chegam em `window`
(browser borbulha; o host nativo despacha via `input-bridge.js`). Conversão
`design = client ÷ scale` (mesma escala do SPEC-0129) e teste de cima pra baixo
(último widget = mais na frente):

- **Clique** = down + up sobre o MESMO botão visível — aceita qualquer botão, inclusive
  `focusable:false` (o padrão "só-clique", ex.: "Fases" no gameplay).
- **Hover** (`pointermove`) move o foco, só em botões `focusable`. Efetivo no browser;
  o host nativo ainda não manda `pointermove` (falta `SDL_EVENT_MOUSE_MOTION` → `pointermove`).
- O `DomUiBackend` **não liga `onclick`** — o clique é do `UiLayer` (senão dispararia
  em dobro). Mantém só `cursor:pointer` pro cursor de mãozinha.

⚠️ **Armadilha:** o hit-test só considera botões **visíveis**. Um botão "desabilitado"
que só muda de cor mas mantém `onPress` **continua clicável pelo mouse** — pra desabilitar
de fato, remova o `onPress` (ou torne-o não-visível), não só o `focusable`.

## 8c. i18n + config do jogo (`src/i18n/`) — SPEC-0124

Multi-idioma e configurações do jogador, **desacoplados** de ECS/Three (tudo é
dado, como o diálogo do §8b):

- **`I18n`** (+ instância global `i18n` e atalho `t(key, params)`) — traduções em
  `languages/<código>.txt`, uma entrada `CHAVE="VALOR"` por linha (placeholders
  `{nome}`, `\n`, comentários `#`). Carrega via `fetch` — mesmo caminho no
  browser e no host nativo (`__cortexReadFile`). Resolução: idioma atual →
  fallback → a própria chave (nunca quebra por falta de tradução).
  `loadAuto({ default })` detecta o idioma do SO na primeira abertura
  (`navigator.language` / `__cortexLocale` no nativo) e tenta `pt-BR` → `pt` →
  default, sondando por fetch (sem manifesto). `setLanguage` + `onChange` pra
  troca ao vivo — a UI re-aplica os textos no callback (widgets guardam `text`
  como propriedade, não re-renderizam sozinhos).
- **`GameConfig`** — `config.ini` (INI com seções `[video]`/`[game]`, chaves
  achatadas: `get('game.language')`, `getBool`, `getNumber`). No export nativo o
  arquivo mora em `dist-native/config.ini` (ao lado do exe, editável pelo
  usuário); `save()` grava via shim `__cortexWriteBaseFile`. Em dev não há
  arquivo gravável — `save()` vira overlay no `localStorage`
  (`cortex:config.ini`) que o `load()` aplica por cima. **Pela Steam** (SPEC-0743,
  ADR-0744) o arquivo vai ao Steam Cloud pela fachada `SteamCloud`
  (`src/core/steamCloud.ts` → `__cortexSteamCloud*`) e não é criado na pasta do
  jogo: ausente na nuvem, o arquivo de antes é a semente; nuvem recusando a
  gravação (Cloud desligado no painel, cota), cai no arquivo. Config por máquina
  (vídeo) não deve entrar no `GameConfig` sincronizado. ⚠️ O host nativo ainda
  **não lê** `[video]` na criação da janela (env/desktop mandam) — passo futuro.
- **Export** (`export-game.mjs`): `languages/*.txt` e `config.ini` vão **soltos**
  pro `dist-native/` (fora do `assets.pak`) de propósito — tradução/ajuste sem
  rebuild.

## 8d. Input por AÇÃO + remapeamento (`src/input/`) — ADR-0164 / SPEC-0165

Camada **opcional** entre os dispositivos crus (`InputManager`, `GamepadManager`)
e o gameplay: o jogo lê **ações nomeadas** (`jump`, `moveForward`, `uiConfirm`)
em vez de teclas, e o jogador remapeia essas ações numa tela de Controles que só
existe no export **PC/Steam**. Nasceu do caso real "controle genérico com os
botões em outra ordem — nada funciona".

- **Modelo**: toda ação é um booleano com valor analógico; **eixo é um par**
  (`actions.axis('moveLeft','moveRight')`). Uma ação bindada a eixo de stick
  responde `value()` pela magnitude, então o analógico não se perde.
- **Binding** (`bindings.ts`): `key:<tecla>` · `pad:<n>` · `axis:<n>±` ·
  `mouse:<n>`. Teclas que colidem com o formato têm token (`Space`, `Comma`).
- **Catálogo** (`defaultActions.ts`): só o **mínimo** que os sistemas da engine
  consomem, em grupos (`move`, `look`, `action`, `ui`, `vehicle`). Ação de
  gameplay específica é do JOGO (`actions.define(...)`) — o ADR-0066 continua
  valendo nessa parte.
- **Persistência**: seção `[input]` do `config.ini` (§8c), **só o diff** contra
  os defaults; linha malformada é ignorada (arquivo é editável à mão).
- **Sistemas**: `ThirdPersonControlSystem`, `PlatformerInputSystem`,
  `FirstPersonCameraSystem`, `VehicleControlSystem` e `InteractionSystem` aceitam
  `actions` nas opções. **Sem** ele, mantêm as teclas fixas de sempre; os
  `setup*` passam `game.actions` por default (`actions: null` volta ao legado).
  `game.actions` é polado 1×/frame no `_tick`, logo depois do `gamepad.poll()` —
  é o que dá borda correta ao `pressed()`.
- **Menus**: `ui.useActions(game.actions)` faz d-pad/A/B seguirem
  `uiUp`/`uiDown`/`uiConfirm`/… (senão o pad genérico não navega nem depois de
  remapeado). `ui.setInputEnabled(false)` suspende a navegação enquanto a tela
  espera a tecla a mapear.

⚠️ **Armadilha (já mordemos): no menu, o `Game` está PARADO.** Quem roda o loop
numa tela de menu é a própria tela (`ui.update`/`ui.render`), então nem
`gamepad.poll()` nem `actions.poll()` acontecem. Por isso a navegação por ações
**não pode** depender de `pressed()` nem do snapshot do `GamepadManager`: o
`UiLayer` deriva a borda do próprio `isDown()` (com auto-repeat) e chama
`actions.pollDevices()` a cada frame — que relê o gamepad **sem** tocar nas
bordas de `pressed()` usadas pelos sistemas. Sem esses dois cuidados, o controle
simplesmente para de navegar o menu (o caminho legado não sofria disso porque
lia `navigator.getGamepads()` direto).

⚠️ **Gate de foco herdado**: passando pelo `GamepadManager`, os menus herdam o
gate de `document.hasFocus()` (SPEC-0067, que evita o mesmo controle físico
ecoar em Studio + export ao mesmo tempo). No Studio, o preview precisa estar
**em foco** pra o controle navegar; no host nativo não há `document.hasFocus`,
então não afeta o jogo publicado.
- **Gate de plataforma**: `export-game.mjs` grava `platform` no `cortex.json`
  (`steam`/`xbox`/`pc`); `gamePlatform()` lê por fetch e `canRebindInput()`
  decide. Campo ausente = `pc` (Studio/browser mostram a tela pra teste).
- **Conquistas** (SPEC-0713/ADR-0714): `core/achievements.ts` usa o mesmo `gamePlatform()` para escolher a
  implementação (`steam` + cliente aberto → fachada `Steam`; o resto → nula). A idempotência é dela: cache por sessão
  + `hasAchievement` antes de `unlockAchievement`/`storeStats`. O Xbox entra como outra classe na factory.

⚠️ **Armadilha (fase 2)**: controle genérico que o **host nativo não reconhece**
não aparece como gamepad nenhum — `SDL_OpenGamepad` só abre dispositivo do banco
de mapeamentos do SDL (`native/src/shims/input.cpp`), então não há o que
remapear. O fix (joystick cru + `SDL_AddGamepadMappingsFromFile`) é trabalho no
`native/` e ainda não foi feito.

### Autopiloto de medição (`src/input/InputAutopilot.ts`) — SPEC-0414 / ADR-0415

`?autopilot=<perfil>` liga um **controle virtual do Xbox** que troca
`navigator.getGamepads` por um pad `standard` no slot 0 (o real fica escondido):
o jogo lê pelo mesmo caminho do controle real (`GamepadManager` → `InputActions`
ou o pad cru), no Studio e no host nativo. Perfil = dado (`autopilotProfiles.ts`:
`walk`, `drive`), passos de botões/eixos tocados em ciclo pelo `dt` do jogo,
avançados no `Game._update` antes do `gamepad.poll()`. Sem a query nada é
instalado. Grava o evento `autopilot` no perf trace (§8e); o kit
`native/scripts/perf` (`--autopilot`) reprova rodada em que o jogador não andou.
⚠️ Perfil é por **botão**, não por ação: se o jogo não responde, também não
responde ao controle real (achado da regra do controle Xbox).

## 8e. Perf trace de gameplay (`src/core/PerfTrace.ts`) — SPEC-0198

Com as **métricas ativas no host nativo**, o `Game._tick` amostra a cada 500 ms e
grava uma linha JSONL em `perf-trace.jsonl` (ao lado do `perf-log.txt`): `fps`,
`frameMs`, ms de CPU por seção do `FrameProfiler`, `draws`/`tris`, posição e
direção da câmera e **os nós de cena visíveis** (id + sub-malhas + triângulos,
do mais caro pro menos). É o que responde “por que caiu de 50 pra 32 naquele
trecho” sem depender de print de HUD na hora certa.

- A ponte é `globalThis.__cortexPerfTrace`, registrada pelo host **só** com
  métricas ligadas (`game.debug`/dev-run/`CORTEX_VRAM_LOG`). Sem ela o
  `PerfTrace` nem percorre a cena — custo zero no browser/Studio e em release.
- **O censo da cena anda em rodízio (SPEC-0334)**: o `SceneWalk` visita 64 nós
  por quadro numa travessia única (pilha própria, id do nó de cena herdado pela
  pilha) e publica `nodesTotal`/`nodesVisible`/`nodesUnchanged`/`visible` ao
  fechar cada volta (~2 s no DDD 61; `walkFrames` = idade). Antes eram três
  travessias completas POR AMOSTRA — ~25 ms, 2×/s, inflando o p95 de toda
  medição. O trace mede a si mesmo: `traceWalkMs` (por quadro) e
  `traceSampleMs` (custo da amostra anterior). Regressão do instrumento aparece
  no próprio dado.
- A travessia **para em subárvore invisível** (não usa `traverse`): o `visible`
  do three é herdado, e malha `visible: true` dentro de pai escondido não
  desenha. Contá-la inflava o diagnóstico — as variantes de roda de garagem do
  kart-racer, todas na cena com só uma visível, apareciam como se desenhassem.
- **`pipelinesBorn` diz QUAIS pipelines nasceram (SPEC-0261)**: objeto,
  material, se é translúcido, câmera (`main` ou a da sombra) e ms da criação.
  `born.pipelines` só conta (e é ACUMULADO — compare amostras). Criar pipeline
  é compilar shader, síncrono no host, dentro do frame: no kart-racer, 26 de
  uma vez nos primeiros poderes causavam a travada que sumia depois do R.
  Envolve `backend.createRenderPipeline` do three (interno — o teste confere
  que o método ainda existe no three instalado).
- **`gc` diz o que o coletor do Hermes fez (SPEC-0264)**: totais `young`/`old`
  desde o boot, com parede e CPU — ACUMULADOS, compare amostras. Render e
  física lentos JUNTOS e na mesma proporção, voltando de uma vez, é a assinatura
  de coleta no meio dos quadros (os dois são JS). O `game.precompile()` coleta
  no fim porque o quadro de aquecimento infla o heap de uma vez.
- **`gc.allocatedMB` diz quanto o JS aloca (SPEC-0357)**: `totalAllocatedBytes`
  do Hermes, cumulativo — Δ entre amostras ÷ Δt ÷ fps = KB por quadro. No DDD 61
  eram ~500 KB/quadro (7 coletas young/s); a maior parte vem do jogo e dos
  internos do three, não dos sistemas do engine. Regra de código por quadro:
  rascunho de módulo/instância, nada de `new Vector3/Matrix4/Box3…` dentro de
  `System.update()` (o `tests/systems/noPerFrameAllocation.test.ts` trava), e no
  Hermes `for…of` em `Map`/`Set` aloca por passo (em `Array` não) — use
  `Map.forEach` com callback fixo.
- **Contadores de diagnóstico (SPEC-0688)** em `src/core/perfTrace/traceCounters.ts`: as fontes registram e o
  `PerfTrace` drena por amostra. `sunShadow` (redesenhos e devoluções da sombra do sol nativa, último motivo,
  `counts` e ofensor), `renderServer` (Δ de `fallback`/`refused`/`fbEnv` e os 5 motivos de recusa do
  `NativeRenderer`), `uiUploads` (reenvios de texto/canvas/imagem da UI por widget, top 5) e `alloc`
  (`windowKB` e, com `?systemProfile=1`, `sysKB` por sistema, lido pelo `World` com `__cortexAllocatedBytes`).
  `cpu.napiBindJs`/`cpu.napiBindReplay` separam o `napiBind`. O módulo só registra com a ponte do trace: fora
  dele, cada registro é uma comparação. O censo da cena mora em `src/core/perfTrace/sceneCensus.ts` e os
  leitores do host em `src/core/perfTrace/hostStats.ts`, e os blocos do `tick` em `perfTrace/sampleSections.ts`.
  Esses módulos não entram em assinatura pública: os tipos e as fachadas (`SceneWalk`, `collectVisible`…) são
  declarados no `PerfTrace.ts`, para o `.d.ts` vendorizado ser autocontido (`tests/electron/vendorTypeModules.test.ts`).

## 8e3. Render bundles estão DESLIGADOS — ADR-0215

O `wrapStaticInBundle` (SPEC-0136) existe e funciona, mas **não liga mais
sozinho no host**: virou opt-in (`renderBundles: true`).

Motivo: no bundle os objetos são desenhados com a matriz de câmera do momento em
que ele foi **gravado**. Eles ficam presos na tela enquanto o resto da cena
acompanha a câmera. No kart-racer isso parava uma faixa inteira do cenário
durante a cutscene e punha o lago da ponte no céu; e a casca preta do contorno
toon, presa do mesmo jeito, cobria as árvores — o que parecia, à primeira vista,
um defeito próprio do contorno.

Só aparece no host (no Studio os bundles nunca ligaram). Custo de desligar,
medido no kart-racer: 29 → 23 fps, 733 → 839 draws. O **merge estático**
continua ligado no host e segue sendo o corte principal de draw calls — ele funde
geometria, não grava comandos, e não tem este defeito.

Corrigir a câmera dentro do bundle no host é frente aberta.

## 8e4. Refresh só de transformação (`src/render/TransformOnlyRefresh.ts`) — ADR-0290

No `three`, um objeto cuja matriz de mundo mudou paga o **refresh completo**
(`_nodes.updateForRender` + `_bindings.updateForRender` + `updateBefore`),
porque o `NodeMaterialObserver.equals()` testa a matriz primeiro e retorna sem
olhar o resto. No host (Hermes sem JIT) isso dava ~180 µs por peça móvel. Os 5
karts rivais do crash-racer (~37 peças contando o jogador) custavam ~2 ms de
render só nisso.

O `Renderer` instala, depois do `init()`, um wrapper em
`renderer._nodes.needsRefresh` (padrão: só no host; `?transformOnlyRefresh=0|1`
sobrepõe):

- sincroniza a matriz no dado do observer e chama o `needsRefresh` original.
  Se ele ainda disser `true`, mudou outra coisa e o refresh completo segue;
- senão, atualiza só os update nodes de objeto que **não** são
  `MaterialReferenceNode` de propriedade vigiada (`monitor.refreshUniforms`),
  compara só os uniforms dos UBOs não compartilhados que não vêm desses nodes,
  e faz **um** `writeBuffer` por UBO (faixas fundidas);
- devolve `false`: pipeline e draw seguem como para um objeto parado.

Delegam ao `three` sem tocar em nada: bundle, `static`, `hasNode`, skinned,
primeira vez, **primeiro objeto do monitor no `render()`** (é ele quem atualiza os
grupos compartilhados e os `updateBefore` do passe; com a SPEC-0325 isso é feito
pelo wrapper de fora, §8e5, que chega aqui com o `renderId` em dia), MRT de velocidade, e plano
com `updateBefore`/`updateAfter` por objeto.

**Armadilha (por que a exclusão é obrigatória):** os nodes de material são
instâncias COMPARTILHADAS e guardam o valor do último material que passou por
eles. Comparar um uniform sem atualizar a fonte escreveria a cor de outro
objeto no UBO deste. Por isso quem não é atualizado também não é comparado.

**Contrato:** o objeto recebe o que o `three` faria se ele estivesse parado, mais
a transformação. Propriedade de material fora de `refreshUniforms`, mudada sem
`needsUpdate`, não é reavaliada (era só por acaso, quando o objeto andava);
nodes fora da exclusão (UV de textura, `onObjectUpdate`, referências
genéricas) continuam reavaliados. Depende de internos do `three` 0.184: um bump
exige rodar a paridade por pixel do probe (`?transformOnlyRefresh=0` contra o
padrão, simulação congelada no mesmo frame).

## 8e5. Refresh por `renderId` só do que é por render (`src/render/RenderIdRefresh.ts`) — SPEC-0325

O `NodeMaterialObserver` refaz o **primeiro** render object de cada monitor
(`NodeBuilderState`) em todo `render()`, antes do `equals()`. Com material
exclusivo todo objeto é o primeiro: no DDD 61 eram ~72 refreshes completos por
quadro sem nada mudar.

O `Renderer` instala, **depois** do `TransformOnlyRefresh` (fica por fora dele),
outro wrapper em `_nodes.needsRefresh` (padrão: só no host;
`?renderIdRefresh=0|1` sobrepõe). No primeiro objeto do monitor:

1. `nodes.updateBefore` (sombra/PMREM, deduplicados por `renderId`);
2. re-busca o `NodeFrame` (o render aninhado da sombra troca a câmera dele);
3. nós de update não-`OBJECT` (câmera, luzes, tempo; deduplicados);
4. `bindings._update` só nos bind groups compartilhados (`render`/`frame`);
5. marca `monitor.renderId` e chama o de dentro (`equals()`): `true` → refresh
   completo; andando → caminho só de transformação; parado → plano do ADR-0290
   (nós de objeto não vigiados + UBO de objeto comparado; normalmente nenhum
   `writeBuffer`).

Deixa de ser refeito só o que o `equals()` vigia (refs de material de
`refreshUniforms`, texturas/samplers, geometria), ou seja, o primeiro objeto vira
igual aos objetos 2..N do mesmo material no three. Delegam ao three: bundle,
`hasNode`, skinned, primeira vez, velocity, `BatchedMesh`, `updateAfter`,
`updateBefore` de objeto, buffer não-UBO em grupo de objeto (fora o das
instâncias) e `InstancedMesh` cuja `instanceMatrix`/`instanceColor` mudou de
versão. Consequência: o buffer de matrizes de `InstancedMesh` pequeno só sobe com
`needsUpdate` (antes o three reenviava inteiro a cada refresh).

**Armadilha:** não dá para "pular tudo" (só os passos 1–4). Quase todo mapa tem a
matriz de UV do `TextureNode` como nó `OBJECT`: o UV scroll de material exclusivo
parado congelaria.

## 8e6. Poda da projeção do `three` — REJEITADA (ADR-0327 / SPEC-0326)

Não há poda própria de `_projectObject`: medida no DDD 61, não se paga. A
travessia custa ~1,0–1,2 ms/quadro; pular as ~600 visitas a subárvores sem
nada desenhável (bonecos em lote, camada 27) economiza só ~0,08 ms, porque o
caro do `_projectObject` é a malha (frustum + `renderList.push`), não o grupo.
O código ficou no histórico do branch `perf/r2-poda-projecao`.

**Armadilha (poda por frustum com esfera em cache):** parece segura e não é —
filho que se move dentro de um grupo parado deixa a esfera velha e o objeto
some; no A/B o "ganho" de 2–3 ms vinha de desenhar menos (`tris` −8–18%).
Poda por frustum exata só com o bit por subárvore vindo do espelho em C++.

**Armadilha (medição):** sonda que embrulha `_projectObject` em toda chamada
recursiva soma tempo inclusivo por nível — a R1b leu 5,0 ms onde o custo real
era ~1,2 ms. Cronometre só o topo e deixe a recursão ir ao original (ou use
`?renderPhases`, que tem guarda de reentrância).

**Armadilha (A/B de export):** worktree de baseline com `node_modules` por
junction gera bundle diferente (o esbuild resolve pelo caminho real e duplica
módulos — +300 KB no DDD 61). Baseline precisa de `node_modules` próprio
(`yarn install --ignore-scripts`); confira o tamanho do `boot.hbc` dos dois.

## 8e7. Passe principal do host em C++ — ADR-0330 (etapa (a): projeção, SPEC-0332)

O ADR-0330 substitui o ADR-0228/0235: o passe principal do **export nativo**
sai do laço do `three` em etapas, cada uma com interruptor e A/B. O Studio
segue 100% no `three`. `?nativeMainPass=0` desliga tudo; cada etapa tem o seu.

- **(0) caminho rápido em JS do reaproveitamento — rejeitado** (SPEC-0331): o
  custo de um render object parado é verificação (`equals`, ~30 campos de
  pipeline, `updateNode`), não trabalho pulável sem dirty flag de material.
- **(a) projeção** (`src/render/NativeMainProjection.ts` +
  `native/src/scene/main_pass_culler.*`, `?nativeProjection=0|1`): o
  `_projectObject` da **cena espelhada** (chamada de topo, `sortObjects`, sem
  `ArrayCamera`) vira uma chamada `__cortexMainPass.project`; o C++ faz
  visibilidade herdada, frustum pela esfera da geometria e o `z`; o JS faz
  material (array/grupo/`visible`) e o `renderList.push`. **Camadas e esfera do
  objeto no C++ (SPEC-0686):** com `__cortexMainPass.layerMask`, o
  `src/core/sceneMirror/mirrorLayers.ts` engancha `layers`/`layers.mask` e manda
  `setLayers` quando a máscara muda, e o `project` recebe no 6º argumento a máscara
  da câmera (o JS não chama mais `layers.test`; host sem o recurso testa em linha).
  Com `objectSpheres`, o `ObjectSphereSync` (`src/core/sceneMirror/objectSpheres.ts`)
  confere por quadro as esferas dos `JsCull` visíveis (pega a esfera mutada no
  lugar) e manda `setObjectSphere`/`clearObjectSphere`; o host corta esses nós pela
  esfera do objeto e o `MainProjector` usa o `z` do C++ para eles. Esfera `null`
  tira o slot do host e o JS faz o teste do `three` (preserva o `SkinnedMesh`). Ordem de
  inserção diferente não importa: o sort da RenderList é ordem total.
  `MainPassKind.ts` classifica o nó (ramos do `_projectObject`). **Versão do
  mundo por candidato (SPEC-0682, ADR-0683):** com `__cortexMainPass.worldVersions`,
  o `project` devolve num 5º array a versão da matriz de mundo de cada candidato
  (`native/src/scene/world_versions.*`, pelo CONTEÚDO, contador global). O RS1
  (`checkRecording` em `CleanSnapshot.ts`) e o renderer nativo (`take(…, version)`)
  pulam a comparação da matriz quando a versão é a que adotaram. Armadilha: toda
  escrita do instantâneo fora da projeção (`gravar`, `aplicarMovimento`) zera a
  versão adotada (`NO_VERSION`).

- **(b.1) desenho direto em JS** (`src/render/CleanDrawFastPath.ts` + o instantâneo em `CleanSnapshot.ts`,
  `?cleanDraw=0|1`, SPEC-0333): embrulha o `_renderObjectDirect`; render object
  elegível é gravado com um instantâneo numérico do que os nós `OBJECT` dele
  leem (material, névoa, textura com UV, matriz, geometria, campos de
  pipeline) e, enquanto bate, é desenhado direto (`updateBefore` + grupos
  compartilhados + `backend.draw`), pulando a verificação genérica do `three`.
  A sonda `?drawRecipeProbe=1` (`DrawRecipeProbe.ts`) lista o que barra a
  elegibilidade. **RS1a (SPEC-0425, `?sharedRefs=0|1`):** referência de grupo
  COMPARTILHADO (a névoa do `three`, `setGroup(renderGroup)`) não é vigia por
  objeto: é atualizada uma vez por estado de shader por chamada, antes dos grupos
  compartilhados — a troca de cor da névoa não derruba mais todo objeto.

- **(b.2) lote em C++** (`src/render/DrawBatch.ts` + `native/src/render/draw_batch.*`,
  `?drawBatch=0|1`): a receita (handles de GPU que o `three` usou) é gravada no
  host quando o `three` desenha o render object; os desenhos diretos
  contíguos saem numa travessia (`__cortexDrawBatch.flush`). Todo
  `backend.draw` do `three`, `beginRender` e `finishRender` despacham o lote
  ANTES — a ordem na tela é a da RenderList, transparentes inclusive — e o
  `currentSets` do `three` é zerado depois de cada despacho.

- **(b.3) fila opaca nativa — arquivada** (ADR-0363): implementada, paridade
  exata, A/B sem ganho demonstrável; o código foi removido (recuperável do
  commit `dbf15071`). As 9 armadilhas do ADR valem para quem retomar.

- **Instrumento de paridade na mesma execução** (`src/render/MainPassArm.ts`,
  `?parityFreeze=<s>`, SPEC-0362): congela o `_update` depois de `<s>` s de
  jogo e alterna o DESENHO do passe principal entre nativo e `three` a cada
  quadro; com `CORTEX_RENDER_PARITY_CAPTURE` os quadros N×N+1 medem a paridade
  e N×N+2 o ruído. A projeção não alterna: trocá-la a cada quadro trava o host
  (causa não isolada; pendência da etapa (a)).

**Armadilha (desenho direto):** os grupos COMPARTILHADOS (câmera, luzes) têm de
ser atualizados também no desenho direto — sem isso a câmera congela, como nos
render bundles (ADR-0215). E o descarte do render object (`onDispose`) tem de
ser visto por render object, não por gravação: a gravação é refeita no lugar.

**Armadilha (recusa, não aproximação):** `LOD`, `ClippingGroup`, `BundleGroup`
e `Group` com `renderOrder` alcançáveis fazem o quadro voltar ao `three` (o
`groupOrder` não viaja). `Sprite`/`InstancedMesh`/`SkinnedMesh` têm esfera do
OBJETO — o culling deles fica em JS.

**Armadilha (estado por quadro):** o `visible` passou a ter **gancho** (acessor
no objeto, como `position`) — pela varredura da SPEC-0322 chegava com até 8
quadros de atraso, visível no passe principal. `frustumCulled`, `renderOrder`
de grupo e troca de `geometry` seguem pela varredura (até 8 quadros); uma
`boundingSphere` recalculada na MESMA geometria não é vista.

**RenderingServer RS1 (ADR-0404 / SPEC-0425, `src/render/RenderServer.ts` + formas em `RenderServerTypes.ts`,
LIGADO por padrão no host desde 2026-10-23 por decisão do usuário, `?renderServer=0` desliga; o Studio não instala):** a projeção nativa oferece cada malha
opaca simples com gravação da b.1; a conferida vai para uma lista de comandos
(receita da b.2 + 4 inteiros) em vez da RenderList, emitida no passe por trechos
intercalados com os itens do `three` na chave do `painterSortStable`. Mediu −1,1 ms
andando (abaixo do critério), porque o trabalho por estado de shader (UBO de luzes e
sombra, ~77 µs × estado) continua.

**Armadilha (ordem de opacos):** "opaco com profundidade dá a mesma imagem em qualquer
ordem" é FALSO com geometria coplanar (LessEqual: o último vence o empate) — o DDD 61
tem. Desenho nativo intercalado com o `three` tem de seguir a chave do sort dele.

**Armadilha (receita velha):** o `three` recria o bind group de um grupo
COMPARTILHADO quando muda a geração de uma textura/sampler; a receita gravada fica
apontando para o grupo velho. Recusar devolve quase tudo ao `three` (hoje só ~26%
dos diretos da b.1 saem pelo lote por isso); o RS1 regrava na emissão
(`DrawBatch.recapture`). Regravar também no `DrawBatch.add` da b.1 foi medido sem
ganho e removido (SPEC-0435 (a)).

**Subárvore escondida (SPEC-0372):** a varredura pula o slot com ancestral
escondido (contador `_ocultoAcima` por slot, mantido pelo gancho de `visible`
na troca — O(subárvore) por troca, não por quadro); quando o contador volta a
0 o slot é re-conferido na hora. O `cullOutlines` também poda subárvore com
`visible = false` (a casca em si continua avaliada). Ligar/desligar um grupo
GRANDE todo quadro passaria a custar a subárvore todo quadro.

## 8e8. Renderer nativo próprio no export — ADR-0465 / PRD-0466 (R1.1: SPEC-0495, R1.4: SPEC-0555)

Só no host, desligado por padrão (`?nativeRenderer=1`; exige o RS1 e a projeção nativa). Um jogo o liga por
padrão com `GameOptions.nativeRenderer` (ADR-0605: o `Game` chama `setNativeRendererDefault`, padrão das flags
`nativeRenderer`/`nativePrecompile`; a query vence).
Substitui o `three` no desenho do export **por objeto**, a caminho de 0 recusas no DDD 61.

- **Emissão sem item do three (SPEC-0827)**: o three só chama `_renderObjects`/`_renderTransparents` com lista não vazia. Com todos os objetos no renderer nativo e fundo de cor, quem emite é o `finishRender`, com a cena, a câmera e as luzes da própria projeção. Sintoma de quando isso falhava: tela só com o fundo, `taken` alto e `recipes=0`.
- **Servidor JS** `src/render/native/NativeRenderer.ts` (+ `NativeGeometryStore`, `NativeMaterialStore`, `NativePipelineStore`, `nativeRendererShared`, SPEC-0682): toma o objeto (geometria, material,
  pipeline e bind groups PRÓPRIOS, criados pelo shim WebGPU) e grava a receita no lote C++ que
  já existe (`__cortexDrawBatch`); o handle C++ é o id da receita. Texturas/samplers vêm do
  upload do `three` (`_textures.updateTexture`).
- **Emissão**: o `RenderServer` (RS1) pergunta primeiro ao renderer próprio
  (`attachNative`/`offerNative`) e ordena as entradas nativas com as do RS1 e com os itens do
  `three` pela chave do `painterSortStable` (coplanares iguais ao `three`). A projeção oferece
  também os `JsCull` (instanciados/skinados) via `offerNative`.
- **Modelos** `src/render/native/models/` (contrato `NativeModel.ts`, lista `index.ts`): features
  de material são do modelo; de objeto/pipeline são do núcleo (`CORE_FEATURES`). WGSL = `coreWgsl`
  (blocos de vista/objeto, `VIn`, `nativeModel`/`nativeLocal`/`nativeNormalMatrix`) + o do modelo.
- **Grupo 1 = blocos de quadro** `src/render/native/frame/` (luzes 0–7, sombra 8–15).
- **Sombra do sol (R1.3, SPEC-0545)** `frame/shadow.ts`: o bloco de sombra liga o mapa do `three`
  (`light.shadow.map.depthTexture`, pelo `host.backend` que a fábrica do bloco recebe) e o PCFSoft
  em `nativeShadow(positionWorld, normalWorld)`, com os parâmetros 1× por vista. ⚠️ O `update` dos
  blocos roda na PROJEÇÃO, antes do `ShadowNode.updateBefore`: no quadro de redesenho o bloco chama
  `shadow.updateMatrices` para a matriz casar com o mapa. `shadow/NativeSunShadowPass.ts` redesenha
  o mapa único no passe C++ da SPEC-0245 (`drawShadowPass`, sem C++ novo) no `needsUpdate`; no
  braço `three` da paridade, ou na recusa do gate, devolve ao `three`. `?nativeShadow=0`,
  `?nativeShadowPass=0`; plantados `?nativeShadowShift=1` (amostragem) e
  `?nativeShadowPassShift=1` (mapa).
- **CSM nativa (SPEC-0690, ADR-0691/0692)** `frame/shadowCsm.ts` + `scene/csm/`: com `csm: true` o
  sol não tem mapa próprio (o `CSMShadowNode` clona uma luz por cascata), e o `updateBefore` do nó só
  roda para material desenhado pelo `three` — no export ninguém o disparava e não havia sombra. Agora o
  `ShadowBlock.update` acha o nó (`sun.shadow.shadowNode.isCSMShadowNode`) e chama
  `CameraFollowingCSM.updateNative` 1× por quadro (guarda por `frameId` contra o `updateBefore`); o
  `CsmNativePass` desenha cada cascata no C++ e guarda, por cascata, textura e matriz do último desenho.
  O receptor é um WGSL só: `cascadeCount = 0` é o mapa único de antes, `> 0` lê uma `texture_depth_2d`
  por cascata (bindings 10–15, até 6) com a escolha de cascata e o fade portados do `_setupFade` do
  `three` (`csmCascadeMath.ts` é a porta pura do teste de paridade). ⚠️ Cascata recusada fica SEM
  sombra (fator 1) só naquele quadro — nunca com o mapa velho. ⚠️ Caster skinned é EXCLUÍDO do passe
  nativo (personagens sem sombra no export). ⚠️ A geometria e o UV do passe vêm do provedor
  `ShadowGeometrySource` (store nativo → backend do `three` → upload com orçamento): com o
  NativeRenderer o `three` nunca sobe os buffers dos objetos que o nativo desenha, e ler só o
  `backend.get(...).buffer` dava `geometria-ausente` em toda cascata (ADR-0692). Custo medido nas
  seções `shadowBlock`/`csmNative`/`shadowRegistry`/`shadowAlphaClip`/`shadowDraw` do perf-trace.
  ⚠️ Vazamento na troca de fase (SPEC-0840): as cópias que só a sombra usa ficam num conjunto FORTE do store
  (`_shadowOnly`). Quem encerra um `CasterGeometryRegistry` passa pelo `limpar`/`dispose` dele, que manda o
  provedor esquecê-las; largar só os ouvintes de `dispose` deixava presos o array e o buffer de vértices de
  toda geometria da fase.
- **Luz (R1.2, SPEC-0535)**: modelo `lambert` (`models/lambert.ts` exporta as partes comuns) e
  `standard` (com a LUT DFG do `three`, copiada porque é privada do módulo dele). O `standard`
  cobre o que o GLTFLoader cria de um kit do Blender (SPEC-0659): `MeshPhysical` só com
  `ior`/`specular*` (vira o parâmetro `specularF0`, sem variante), uma textura metal/rough (`.z`/`.y`),
  `normalMap` em espaço tangente com base TBN por derivadas (no prólogo comum, **antes** da sombra,
  que desvia pelo normal perturbado) e cor de vértice. Recusa mapas metal/rough diferentes,
  atributo `tangent`, `flatShading` e mapas de specular. O **terreno pintado** (`Terrain` → `buildTerrainSplatMaterial`) é desenhado pelo material do jogo `terrainSplat` (SPEC-0662): o `standard` com a cor difusa trocada pelo blend do splat (`standardWgsl(variant, extras)`); splat, camadas e tiling são lidos dos nós TSL guardados num `WeakMap`, nunca no `userData`. Os campos PBR opt-in da SPEC-0780 (normal, ARM, normalRough, rugosidade, anti-ladrilho) viram features da variante; sem eles o WGSL é o de antes, byte a byte. Recusas temporárias do `lambert` (emissivo não
  preto, instanciado, `receiveShadow`): ver o backlog do PRD-0466. O bloco
  `frame/lights.ts` é um UBO por quadro com sol + hemisfério + até 8 luzes pontuais (o que a `DynamicLighting`
  do `three` dá aos shaders). **Armadilha**: o `beginFrame` roda antes de o `three` coletar as luzes
  do quadro (`renderList.pushLight` na projeção), então o bloco varre a cena só quando a raiz muda e
  filtra visibilidade/camadas por quadro; luz que os modelos não reproduzem (ambiente, spot/ponto com
  sombra, spots + pontos > 8, `scene.environment` sem dobra) faz os modelos recusarem (`lightsRefusal()`).
  `PointLight` ocupa um slot de spot com cone aberto (`(-2, -1.5)`: o `smoothstep` dá 1 exato; mesma
  atenuação do `PointLightDataNode`), sem mudar o WGSL (SPEC-0784). Luz com `intensity <= 0` não ocupa
  slot nem recusa (o clarão do tiro). **Environment aproximado (opt-in, ADR-0785/SPEC-0786)**:
  `Skybox.fromHDRI(..., { nativeApproximation: true })` calcula na carga a dobra SH L1 (eixo Y) do
  equiretangular (`scene/NativeEnvironmentFold.ts`) e a grava no `userData['cortexNativeEnvironment']` da
  textura do environment (a PMREM não tem pixels em CPU); o bloco soma `dobra × environmentIntensity` ao
  hemisfério (cria um para cima se faltar) e o `standard` ganha a feature `envSpecular` (especular borrado
  lido do hemisfério na direção refletida × `EnvironmentBRDF`). Sem a opção, nada muda. O `standard` também
  desenha `aoMap` (SPEC-0787: canal R, `aoMapIntensity`, mesmo UV; multiplica só a luz indireta, com a
  oclusão especular do three); o classificador só vira `aoMap` em feature quando o modelo é `standard`.
- **`outdoorLighting` no host (ADR-0644, SPEC-0645)**: com `__cortexBloom` + `nativeRendererRequested()`, o preset
  não liga ACES no three (vai pro composite do host: `enableNativeToneMapping` em `core/nativePostFX.ts`, e o
  `Renderer.render` passa a desenhar na RT HDR e entregar ao `__cortexSceneHdr`, como o `PostFX` nativo) e soma
  ambient + environment uniforme ao hemisfério (`scene/NativeOutdoorLighting.ts`; o environment entra ×π, a
  convenção do three). Um `PostFX` dono do composite (`configureNativePostFX`) tira o tone mapping do preset; o
  `reset` também. **Armadilha**: céu não uniforme (HDRI/degradê/panorama com luz) ainda põe `scene.environment`.
- **Armadilha**: a saída é LINEAR (no DDD 61 a passada `outputColorTransform` do `three` aplica o
  sRGB no quadro); a névoa do `three` é `smoothstep(near, far, -z)`, não rampa linear.
- **Paridade**: `?parityFreeze` alterna renderer próprio × `three` sem código novo (o braço
  `three` desliga a oferta); `?nativeTint=1` planta 8/255 só no caminho nativo (tem de dar FAIL).
  Checagem de sub-etapa: `native/scripts/check-stage.sh` (SPEC-0525).
- **Duas listas (R1.4)**: entradas nativas têm fase (opaca / transparente = `material.transparent`,
  a mesma escolha do `RenderList.push`) e `renderOrder`. Opacas saem no `_renderObjects` da lista
  opaca do dono (`painterSortStable`); transparentes, dentro do `_renderObjects` da lista
  transparente do dono (`reversePainterSortStable`: `z` decrescente, desempate por `id`); o que
  sobrar sai no `finishRender`. Transparente `DoubleSide` = 2 comandos (face de trás, depois da
  frente), como o `Renderer._renderObject` do `three`.
- **Instâncias (R1.4)**: `instanceMatrix`/`instanceColor` como VBs `stepMode: 'instance'` do objeto,
  depois dos da geometria; a instância é aplicada em `nativeLocal`/`nativeLocalNormal` (espaço
  local, antes de `view * model`, a ordem do WGSL do `three`). `count`/`drawRange` lidos a cada
  quadro; `attribute.version` reescreve o buffer; array trocado ou `material.version` → reconstrói.
- **Armadilha (R1.4)**: o núcleo passa a feature `alpha` ao modelo quando o material não é opaco
  (`transparent || blending != Normal`); aditivo sem `transparent` fica na lista OPACA, mas com blend
  (é o que o `three` faz). Material com `visible = false` não é oferecido (a projeção testa antes).
- **Armadilha (R1.4, SPEC-0555 "Céu de dia")**: o `three` não reenvia a cópia dele de um atributo que
  parou de desenhar enquanto o renderer próprio era o dono; ao voltar ao `three` (braço de
  paridade, recusa) desenhava dado velho. O núcleo escreve também na cópia do `three` quando a
  reescreve (`_syncThreeCopy`).
- **R1.5 (SPEC-0565, ADR-0566)**: skinning no núcleo (`skinIndex`/`skinWeight` no `VIn`, storage
  `skin` no grupo 3, `skeleton.update()` 1×/quadro/esqueleto); **WGSL do jogo** por
  `registerNativeMaterial(nome, NativeModelDef)` + `userData.nativeMaterial` (atributos próprios em
  `attributeTypes`, `DataTexture` float legível no VS); `view.time` = `shaderTime`
  (`ShaderClock.ts`, avança no `Game._update`, congela no `?parityFreeze`, *rollover* 3600 s).
  `?nativeRendererModels=wgsl` libera todos os materiais do jogo.
- **UI de runtime (R2.1, SPEC-0616, ADR-0615)** `src/render/native/ui/`: com `?nativeUi=1`, o
  `Renderer.renderUiLayer` entrega a cena de UI do `RendererUiBackend` ao `NativeUiRenderer` em vez do
  `three`. A cena é lida como DADO (`uiQuads.ts`): o backend marca os materiais em `userData`
  (`cortexUiBox`/`cortexUiImage`, chaves em `src/ui/runtime/uiNativeData.ts`; texto e `<canvas>` = `map`
  + `color`); um registro de 160 B por malha (matriz de mundo + forma + cores + UV), ordem dos
  transparentes do `three` (`renderOrder`, `id`), lotes de mesma textura consecutiva. Desenho
  (`uiWgsl.ts`, fórmulas do WGSL que o `three` gera para os mesmos materiais): um pass na RT `rgba16float`
  própria, registros como vertex buffer POR INSTÂNCIA com offset do lote (o canvas do Godot; não depende
  de `firstInstance`), um `draw(6, n)` por lote, um `submit`. Texturas pelo upload do `three` só quando
  `texture.version` muda. Paridade `?parityTarget=ui` (alterna só a UI, `mainPassArm.uiThree`);
  plantado `?nativeUiTint=1`. ⚠️ O backend continua dono do layout: mudar a forma de um widget no
  `RendererUiBackend` exige o campo equivalente no registro (senão o nativo desenha o valor velho).

## 8e9. Pós atmosférico, vento e horário — opt-in (ADR-0789/0794, SPEC-0790 a 0796)

Tudo **desligado por padrão**: sem a opção, o grafo do navegador, o WGSL, a RT HDR e as chamadas ao host são os de antes
(testes de igualdade por hash/sequência gravada). Quem liga é o jogo.

### Cadeia de pós atmosférico (AO, neblina de altura, raios, bloom sob demanda)

- Canal: `__cortexSceneHdr(cor, profundidade?, params?)` (bloom.cpp, jsSceneHdr). Com 1 argumento é o de antes. Com os 3, `HostGpu::sceneDepthTexture` (Depth32Float, NÃO-own, vale só no quadro) e `HostGpu::post` (PostParamsUniform, 92 floats / 368 B, saneado por `sanitizePostParams`; `postValid`) chegam junto. O JS só manda profundidade e params com AO, neblina de altura ou raios ligados no `PostFX` (`SceneHdrTarget` cria a `depthTexture` FloatType só nesse caso). Layout: `src/core/postfx/postParams.ts` (POST_PARAMS) = `native/src/webgpu/post_params.h` = `struct Post` do WGSL.
- Ordem: `blitToSwapchain` (supersample.cpp) → `runPostChain` (post_chain.cpp) → `prepareHdrComposite` (hdr_composite.cpp) → passe do composite. Dentro da cadeia: plano (`planPostChain`) → bloom (pirâmide) → AO (2 passes em meia resolução, post_ao.cpp, `PassOrigin::Ao` = 'a') → raios (máscara + desfoque radial em meia resolução, post_godrays.cpp, `PassOrigin::Shafts` = 'r'). A neblina de altura não tem passe: é matemática no composite. No composite: cena × AO → neblina → + raios → + bloom → exposição + ACES → vinheta → água → UI.
- Composite com duas variantes (hdr_composite.cpp): SEM a cadeia é `kUnderwaterWgsl + kHdrBlitShader`, intocado, com 6 bindings (o teste confere o hash FNV-1a 0xad1d3424fc7915af). COM a cadeia, o módulo é derivado do de antes: `kPostCommonWgsl + kPostWgsl` na frente, uma única linha trocada (`kPostAnchor` → `postScene(scene, sceneUv)`) e bindings 6..9 (profundidade, Post, AO, raios). Cada efeito é um ramo uniforme: bloco zerado = desligado.
- Bloom sob demanda (opt-in estrito): com força 0 a pirâmide só é pulada com a cadeia ligada. Sem a cadeia ela roda como antes (tone-only do outdoorLighting, Port Hollow).
- Desfoque de profundidade (SPEC-0826, ADR-0825): `depthOfFieldNode.ts` no navegador e `post_dof.cpp`/`post_dof_shader.cpp` no host, a mesma conta nos dois (mudou um, mude o outro). Preparo (cor com AO e neblina + raio com sinal no alfa) → blocos de 32 px (maior raio da frente) → fundo → frente, `PassOrigin::Dof` = 'd'; a mistura é no composite, depois da neblina e antes dos raios. Armadilhas: o raio de um pixel de meia resolução é o MENOR, com sinal, dos 4 texels (senão a silhueta nítida vaza como halo), e o vizinho de um pixel da frente conta como frente (senão sobra uma linha na borda, da cor já misturada pelo MSAA).
- Gotas na lente (SPEC-0842, ADR-0841): `lensDropsNode.ts` no navegador e `post_lens_shader.cpp` no host, a mesma conta nos dois (mudou um, mude o outro). Não há passe no host: `lensDrops(uv)` entorta a `sceneUv` do composite com a cadeia (`kLensAnchor`), e cor, bloom, neblina e desfoque já são lidos por ela. Viaja nos params (`lensCount`, `lens`); contagem 0 = desligado.
- Chuva (SPEC-0844, ADR-0843): conta por pixel no composite, `rainOver` depois do desfoque e antes do bloom; 12 camadas paralelas à câmera, cortadas pela profundidade. Fonte única em `src/core/postfx/rainWgsl.ts`, cópia literal em `post_rain_shader.cpp` (teste confere). Como geometria na cena ela não serve com o desfoque ligado: sem gravar profundidade borra como o fundo, gravando deixa pontos sem desfoque em volta. Viaja nos params (`rainA`..`rainZones`); opacidade 0 = desligada.
- AO no navegador (SPEC-0828): o `GTAONode` recebe a normal da engine (`aoNormalNode.ts`) e o resultado passa por `aoBlurNode.ts` (5×5, como o `fsBlur` do host). Armadilha: com antialias a profundidade do `pass()` é multisampled; leia só por `depthNode.sample(uv)`. `textureSize`/`textureLoad` com nível não compilam, e o efeito some com erro só no console.
- Alvos: os de meia resolução do AO, do desfoque e dos raios saem quando o efeito sai da config e quando o pós HDR é desligado (`releasePostTargets`). São recriados sob demanda (`ensurePostTarget`).
- gpu-work: origens novas 'a' (AO) e 'r' (raios), em `kOrigensDoPos`, só aparecem com o efeito ligado.
- Máscara dos raios (SPEC-0793/0801): céu × (disco do astro + luminância HDR acima do limiar SÓ no halo em volta dele, 0,15–0,35 em UV corrigida pelo aspecto). Sem o halo, luzes de cidade do HDRI longe do astro viravam traços pontilhados. Constantes iguais em `post_math.h`, no WGSL e em `sunShaftsNode.ts` (teste de paridade em `tests/core/postfx/sunShaftsParity.test.ts`). O termo da luminância não tem limite por padrão: o sol de um HDRI de dia (dezenas de milhares) lava a tela mesmo com intensidade baixa. `sunShafts.maxLuminance` (SPEC-0803, padrão 0 = sem teto) limita esse termo; viaja em `SHAFTS_COLOR + 3` (`pfx.shaftsColor.w`).
- Armadilhas do AO (SPEC-0802): passe em meia resolução lendo profundidade cheia tem o centro do pixel no CANTO de 4 texels, e `vec2i(uv · tamanho)` escolhe o texel pelo arredondamento da GPU (listras horizontais em 1080p): leia por texel inteiro com `halfResTexel`/`viewAtTexel`. Nunca compare o produto vetorial de vizinhos da profundidade com um limiar absoluto: ele é a área de um texel na superfície e encolhe com z³ (faixa escura a menos de ~4,6 m). Valide A/B em 1920×1080 e de dia, não só em janela 1600×900.
- Armadilhas: (1) a profundidade é amostrada com `textureLoad` (texture_depth_2d não aceita sampler filtrante); (2) o AO depende de z de vista negativo (convenção do three): matrizes de teste identidade dão oclusão total falsa; (3) validação na GPU fora do cortex_host_tests (TDR-0004 = só unidades puras).

### Vento na vegetação (SPEC-0795, ADR-0794)

Opt-in, desligado por padrão. `Vegetation.setWind({ strength, flex? } | null)` clona o material de cada sub-malha com um `positionNode` TSL da fórmula única (`src/render/native/windFormula.ts`) e o marca em `userData.cortexWind = { strength, flex, yScale, yOffset }`. As globais (direção, frequência, rajada) vêm de `setWindGlobals` (`WindGlobals.ts`) e o tempo é o `shaderTime`. Há três consumidores da mesma conta: o `three` no navegador (TSL, que o three leva à sombra), o núcleo WGSL do renderer nativo (feature `wind`, parâmetros no bloco do objeto, floats 28..35) e a sombra nativa em C++. Fluxo para a sombra nativa: `flagsDoNo` marca `FLAG_WIND` (bit 14) no lugar de `FLAG_POSITION_NODE` num `InstancedMesh` com `cortexWind`. Antes de cada passe nativo (sol e CSM), `ShadowWindSync` manda à ponte `__cortexShadowWind` (`set`/`erase`/`globals`) as globais e os parâmetros de quem tem vento no material ATUAL. Armadilha: a flag é ESTÁTICA (sai do `build`). Um nó que nasceu com vento e o perdeu (`setWind(null)`) recebe o 'sem vento' (força 0, base 1) em vez de `erase`, porque apagar faria o gate recusar e devolver o passe de sombra INTEIRO ao three. O espelho guarda esses nós em `windFlagNodes`. O nó `vegetation` do level.json ainda não tem `wind`: o jogo liga por código, com `group.userData.cortexVegetation`.

Armadilha (ADR-0813): a fase do balanço sai da posição do vértice no mundo (`x`, `z` da fórmula), nunca da ordem no buffer. O `VegetationCullSystem` compacta as visíveis no começo, a ordem muda quando o jogador anda e o balanço "acelera" com o movimento. Vale igual nos três consumidores.

### Sistema de horário (SPEC-0796)

Opcional e desligado por padrão: a engine nunca cria um `TimeOfDay`. O jogo cria com `new TimeOfDay({ lighting, scene, renderer, postfx?, keyframes?, path?, mode })`, com `mode = { lockedHour } | { cycleSeconds?, startHour? }` (padrão: ciclo de 180 s começando às 12 h), e chama `update(dt)` por quadro (com hora travada não faz nada) ou `setHour(h)`.
- Curva pura em `src/scene/timeOfDayCurve.ts` (sem three): recebe hora e keyframes e devolve luz, hemisfério, `ambientScale`, neblina linear, exposição, environment/background intensity, neblina de altura e raios. A interpolação é suave e dá a volta da meia-noite.
- O aplicador `src/scene/TimeOfDay.ts` só ESCREVE valores em objetos que já existem. Sol e lua usam a MESMA `DirectionalLight` (o host desenha uma só), em pontos opostos do mesmo círculo. A troca acontece no horizonte com a luz apagada (`HORIZON_FADE_ELEVATION`). A sombra segue o astro, porque só a posição da luz anda.
- O ambiente do jogo é escalado por `ambientScale`: no navegador `ambient.intensity = base·k`; no nativo o hemisfério recebe `cor·I + fill·k` com intensidade 1 (o fill fica em `userData.cortexAmbientFill`, SPEC-0645).
- Exposição: com `postfx` vai por `PostFX.setExposure` (no nativo reenvia a config do composite). Sem postfx, vai para `toneMappingExposure` e, no nativo, para o composite do host só se `nativeToneMappingActive()` for verdadeiro.
Armadilhas (adicionar à lista):
1. O TimeOfDay NUNCA troca o tipo de `scene.fog` nem o `environment`. Criar, remover ou trocar `Fog`/`FogExp2`/environment recompila pipelines no host nativo. Por isso `scene.fog` só é escrita se o jogo já criou uma `Fog` linear (com FogExp2 ou sem neblina, nada muda).
2. Quem reescreve as cores do hemisfério no nativo precisa reaplicar o fill, senão o ambiente some.
3. O TimeOfDay nunca liga o ACES no host num jogo que não usou setupOutdoorLighting.
4. Hora travada com o editor (F2/Studio): o editor tira a `Fog` da cena enquanto está ativo (`attachEditor`), e o `TimeOfDay` criado no carregamento não acha neblina para escrever. Sem a SPEC-0804 a neblina em jogo ficava a do `level.json`. Agora o `update` travado reaplica os valores de cena enquanto a `Fog` não existir: quem trava a hora precisa chamar `update(dt)` por quadro.
4. `setHeightFog`/`setHorizonFog`/`setSunShafts` (SPEC-0792/0815/0793) só ajustam um efeito já criado e não o ligam.
5. Névoa do horizonte (SPEC-0815): a `scene.fog` linear é por material e o fundo (céu) não tem material, então o fim da névoa vira uma linha reta contra o céu. O efeito `horizonFog` do `PostFX` corrige isso no pós: só nos pixels de céu (profundidade 1), mistura a cor da névoa pela elevação do raio. A ordem no composite e no grafo TSL é AO → névoa do horizonte → neblina de altura → raios. O bloco `HORIZON_FOG` fica no fim dos params (88 floats, 352 B).

## 8e2. Fusão de malhas dentro de um modelo (`mergeSubtree`) — SPEC-0213

Duas fusões diferentes, com propósitos opostos, no mesmo módulo
(`src/scene/StaticMerge.ts`):

| | `mergeStaticScene` (SPEC-0120) | `mergeSubtree` (SPEC-0213) |
| --- | --- | --- |
| alvo | o cenário PARADO | um modelo que SE MOVE |
| espaço do bake | mundo | local da raiz |
| dinâmicos | exclui | é justamente o caso |
| onde roda | host nativo (fora do Studio: o editor precisa dos nós) | qualquer pilha |

`mergeSubtree` existe porque modelo de catálogo traz cada peça como malha
própria — um carro com 124 malhas é 124 draw calls que nunca se movem umas em
relação às outras. Ele agrupa por material, baka no espaço LOCAL da raiz (errar
isso faz o objeto herdar a transformação duas vezes e sair voando) e aceita
`preserve` para o que precisa continuar independente: os pivôs de roda.

O resultado leva `cortexMergedStatic`, então o `mergeStaticScene` não o funde de novo (SPEC-0666). Sem isso, o jogo
que parte o mapa em células e funde cada uma com `mergeSubtree` tinha as células refundidas por material no mapa
inteiro no export: uma malha do tamanho do mapa, que o frustum culling nunca descarta (DDD 00: 5 M tris por quadro).

**Pode rodar no Studio**, diferente do merge estático: sub-malhas de um `.glb`
não são nós autorados (`cortexSceneNode`), então o editor nunca as selecionava
individualmente. Medido no kart-racer (3 carros, host nativo): **19 → 32 fps**,
render 52 → 30 ms, 626 → 496 draw calls.

Os dois compartilham o **bake** (`src/scene/bakeMerge.ts`, SPEC-0217): o buffer
do grupo é alocado uma vez (soma dos counts) e cada instância é escrita já
transformada direto no destino, com laço plano sobre os `Float32Array`. O
caminho anterior (`clone` → `applyMatrix4` → `mergeGeometries` do three) pagava
três varreduras por instância, e o `applyMatrix4` do three cria `Vector3` por
vértice — no Hermes isso custava **4,8 s de boot** no kart-racer, contra 0,6 s
agora (as rodas dos carros, 2,2 s → 0,3 s). O bake é conservador: grupo com
atributos incompatíveis devolve `null` e as malhas ficam separadas, como o
`mergeGeometries` fazia ao recusar.

**Armadilha:** `flatSource` devolve a geometria-fonte COMPARTILHADA (cache por
fonte). O bake só lê dela — quem alterar essa geometria no lugar corrompe todas
as instâncias que ainda vão ser fundidas.

## 8f. Transporte da ponte do editor (`src/editor/bridgeTransport.ts`) — SPEC-0203

A ponte do editor (ADR-0056) fala com a IDE por um **transporte** plugável,
escolhido por `detectBridgeTransport()`.

- **iframe** — `window.parent.postMessage`, o caminho do Studio.
- **nenhum** — jogo standalone: a ponte fica inerte, como antes.

Houve um segundo transporte (linhas JSON pelo canal do host, com o jogo embutido
no Studio) que saiu junto com o preview nativo — ADR-0212. Ele vive na branch
`feature/preview-nativo-no-studio`, com o `HostChannel` que o alimentava.

## 9. Logging de debug (`src/core/debug.ts`)

**Sempre use `debug(escopo, ...)` no lugar de `console.log` cru.** Fica desligado por
padrão (silencioso em prod) e liga por **escopo** via flag de runtime:
`debug('physics', 'setType', name)` → `[cortex:physics] setType ...` só quando ligado.

- **Liga via `.env`** (só em `electron:dev`): `VITE_CORTEX_DEBUG=physics,persist` (ou
  `*`). A IDE (`Preview.ts`) injeta isso como `?cortexDebug=` no iframe do jogo; o
  engine lê o param. `.env.example` documenta. Também: `localStorage['cortex:debug']`
  no devtools, ou `setDebug('...')` no código.
- **Escopos atuais:** `physics` (autoria de física), `persist` (save do overlay),
  `scene` (buildScene), `boot` (profiler de boot). Crie novos à vontade — o
  escopo é só a 1ª string.

### 9a. Profiler de boot (`src/core/bootProfile.ts`) — SPEC-0217

Mede onde vão os segundos entre o início do bundle e o primeiro frame:
`bootMark(label)` carimba um instante, `bootAcc`/`bootSync` acumulam por chave e
`bootDump(label)` lista do mais caro pro mais barato. Ligue com o escopo `boot`
— no host nativo, `CORTEX_LAUNCH_QUERY="?cortexDebug=boot"`.

Existe porque no host o boot é uma cadeia única de `await` que **não devolve o
controle ao host** (o `fetch` do host é síncrono, `native/js/src/shims/net.js`):
o `rAF` do jogo é agendado no primeiro instante e só é atendido quando tudo já
está montado, então sem marcos a única informação é "a tela ficou preta por N
segundos". É também por isso que a splash (ADR-0109), que só desenha dentro do
loop, aparece atropelada no fim de uma carga longa.

Para medir um jogo JÁ EXPORTADO sem refazer o `.pak`: copie a pasta exportada,
gere o bundle com `node native/scripts/bundle.mjs <out.js> <jogo>/main.ts`,
compile com `native/build/bin/hermesc.exe -emit-binary -O -w -out boot.hbc
<out.js>` e troque só o `boot.hbc` da cópia.

### 9b. Boot cooperativo (`src/core/frameYield.ts`) — ADR-0218 / SPEC-0219

O outro lado da mesma moeda: como o `fetch` do host é síncrono, uma carga
escrita com `await` **nunca devolve o controle** e nada é apresentado até o fim.
Por isso a carga CEDE o frame de tempos em tempos.

Três regras, todas medidas no kart-racer — mexer numa sem as outras piora:

1. **Cede por orçamento, não por item.** Fatia adaptativa: 30 ms com a splash no
   ar (é animação), 250 ms depois (a tela de carregamento é estática).
2. **Só dentro de um carregamento declarado** (`beginLoadingScope` /
   `Game.setLoading`; o `buildScene` abre o seu). Fora do escopo, o frame cedido
   renderiza a cena inteira — o `AssetLoader` cedendo sem essa condição levou a
   criação dos carros de 2,6 s pra 8 s.
3. **Durante a carga o `Game` não desenha o cenário**: cena VAZIA no lugar (a
   tela de carregamento do jogo aparece por cima) e, sob a splash, nada — o host
   descarta esse frame. Renderizar a cena pela metade custava 626 ms por frame.

**Armadilha:** o jogo cuja carga continua depois do `buildScene` (criar
personagens, veículos, sistemas) precisa de `game.setLoading(true)` …
`setLoading(false)` num `finally`. Sem isso a tela congela na última imagem
apresentada durante esse trecho — foi o que aconteceu no kart-racer, que ficava
no logo da splash enquanto montava os seis carros.

## 10. Mapa de arquivos

| Área | Onde |
|---|---|
| ECS | `src/ecs/` |
| Componentes / Sistemas | `src/components/` · `src/systems/` |
| Cena data-driven | `src/scene/` (`SceneDefinition`; `SceneBuilder` = ordem da montagem, com `sceneOverlay` (o que o editor gravou), `sceneEnvironment` (luz e céu), `sceneNodes` (objeto de cada nó), `sceneAttach` (encaixe) e `sceneEntities` (física/ECS) — SPEC-0830) |
| Narrativa (diálogo/UI/flags) | `src/dialogue/` · `src/narrative/` (ADR-0070) |
| Blockout / ProBuilder | `src/probuilder/` (formas + `EditableMesh`) · editor: `MeshAuthoring`, `MeshEditSystem`, `EditorShapePanel` (SPEC-0071) |
| Estrada por spline | `src/road/` (spline, fita, greide/corte puros, `roadFields`) · `src/scene/RoadBuild.ts` (nó → pista + corte) · editor: `RoadAuthoring`, `RoadDrawSystem`, `RoadEditSystem`, `RoadInspectorSection` (ADR-0630/SPEC-0631) |
| Vegetação (instanciada) | `src/scene/Vegetation.ts` (InstancedMesh + placeholder; matriz e esfera escritas direto por `vegetationMatrices.ts`; `adoptInstances` sem cópia, `writeInstances`/`syncInstances` por faixa com `addUpdateRange` — SPEC-0675) · editor: `VegetationAuthoring` (pincel de espalhar) · nó `vegetation` (SPEC-0077) · culling por esfera das instâncias, por nó (SPEC-0299; corte por distância POR INSTÂNCIA opcional, SPEC-0806/ADR-0805: `vegetationCull.ts` compacta as próximas no começo do `instanceMatrix` e baixa o `count`, atualizado pelo `VegetationCullSystem`; o campo `cull` do nó é lido de `userData.cortexNodeDef` por `applyVegetationCulls` — o `SceneBuilder` não muda; a esfera continua a do conjunto inteiro porque a escrita das matrizes só a cresce; a sombra nativa não corta instanced; folhagem com `alphaTest` projeta sombra recortada no passe nativo — SPEC-0642, `src/render/ShadowAlphaClipSync.ts`) |
| Input por ação + remapeamento | `src/input/` (`InputActions`, `bindings`, `ControlsScreen`) · gate: `src/core/gamePlatform.ts` (ADR-0164/SPEC-0165) |
| Editor (F2) + autorias | `src/editor/` · `src/editor/authoring/` |
| Física Rapier | `src/physics/` |
| Render (descrições p/ o host, caminho rápido sobre o `three`) | `src/render/` · refresh só de transformação: `TransformOnlyRefresh.ts` (ADR-0290) · refresh por `renderId` só do que é por render: `RenderIdRefresh.ts` (SPEC-0325) · projeção do passe principal no host: `NativeMainProjection.ts` + `MainPassKind.ts` (SPEC-0332) |
| IDE (Electron) | `electron/` (`main.ts`, `renderer/`) · instância única + higiene de cache: `cacheHygiene.ts` (ADR-0141) · nome do app + `userData`: `appIdentity.ts` (SPEC-0179) · auto-rig de personagem: `renderer/CharacterRigPanel.ts` (abas Marcadores/Animações/Pasta; prévia `RigAnimationPreview.ts` + `RigPlaybar.ts`/`RigArmAdjust.ts`, vistas do numpad `RigViewCamera.ts` + `rigViewKeys.ts` (SPEC-0712); ajuste de pose `RigPoseEditor.ts` + `RigPosePanel.ts`/`RigPoseInput.ts`/`RigPoseOverlay.ts`/`RigSkeleton.ts`, estado `rigPoseStore.ts`, conta `characterRigPose.ts`/`characterRigPoseEdit.ts`/`characterRigFollow.ts`; arma na mão `RigWeapon.ts` + `characterRigWeapon.ts` — pose por arma × clipe `clips[c].weapons[ARMA]`, pegada `skinned.weaponGrips`, SPEC-0703/ADR-0702 — por personagem `ARMA#ALVO` com a herança da pose, o NPC nunca herda a do player, SPEC-0711/ADR-0710; gravar no GLB do jogo `RigBake.ts`/`RigBakeRun.ts` + `characterRigBake.ts` (conta) + `glbAnimations.ts` (troca só o bloco de animação, ADR-0705) + IPC `characterRig:writeBake` (`electron/main/characterRigBakeWrite.ts`, par GLB+JSON com `.bak`), SPEC-0704; controle sem mouse (ponte local + `RigRemote.ts`, conta `rigRemoteGrip.ts`/`rigMeasure.ts`; setas/PgUp/PgDn movem a arma 1 mm, Alt gira 1°, F foca) SPEC-0746; por personagem (player ou NPC na prévia, `clipe@ARMA#ALVO`, "aplicar a" todos/só este/selecionados; NPCs no GLB do esqueleto deles) `characterRigCharacters.ts`/`characterRigCharacterConfig.ts`/`characterRigRetarget.ts`/`RigCharacterSource.ts`/`RigApplyTo.ts`/`RigBakeCharacters.ts`, SPEC-0708/ADR-0707; painel dividido em `characterRigProject.ts`/`RigMarkerView.ts`/`RigMarkerViewport.ts`, modo só publicado sem `prepare-character.sh`; seleção dos FBX `RigFbxSelection.ts`) + lógica pura `renderer/characterRig.ts`, `characterRigRegistry.ts` (registro `tools/characters/rigs.json`) e `characterRigSelection.ts` (`skinned.clips`) + IPC `characterRig:run`/`stop` (Git Bash → `tools/prepare-character.sh` do jogo; SPEC-0349; sem o script, a config com `work` + `skinned.publish` gera pelo pipeline do Studio: orquestrador `electron/main/autoRig/` + scripts do Blender `native/scripts/autorig/` (marcadores → 26 ossos do LUC-01, bone heat, clipes do Mixamo, ganchos `skinned.hooks`, folha com o esqueleto), Blender pela preferência `blenderPath`/`BLENDER_PATH`/instalação, IPC `characterRig:blenderInfo`/`pickBlender`, SPEC-0724/ADR-0723) |
| Bundles gerados | `dist-engine/` · vendorizados em `<projeto>/vendor/` |
| Decisões | `docs/adrs/` · `docs/tdrs/` · `engine-api.md` |

## 11. Blockout / ProBuilder — malha de nó editável (`src/probuilder/`, SPEC-0071)

Ferramenta de **blockout** estilo ProBuilder da Unity: criar formas paramétricas e
editar a malha por vértice/aresta/face no editor F2. Encaixa no princípio central
(**cena = DADO**): a malha é conteúdo autoral, igual ao heightmap (SPEC-0059).

- **Dado puro** (`src/probuilder/`, sem editor/ECS): `EditableMesh` =
  `{ positions: Vec3[], faces: number[][] }` (faces poligonais, quads). `shapes.ts`
  são funções puras `kind → EditableMesh` (cubo/plano/cilindro/esfera/cone +
  escada/rampa/arco/parede-com-vão), com **metadados de params** pro Inspector.
  `toBufferGeometry` triangula com **flat-shading** (look facetado) e guarda mapas de
  **picking** (`tri→face`, `render-vert→vértice lógico`) no `userData.cortexMesh`.
- **Nó `mesh`** (`SceneDefinition`): receita `shape` (regenerável) **ou** geometria
  explícita. O `buildScene` (`makeEditableMesh`) usa `DoubleSide` (sem fragilidade de
  winding). Tem `baseFields` → collider/rapierBody/material/matte de graça.
- **Precedência da geometria** (overlay vence): `overlay.data.geometry[id]`
  (edição de elementos) **>** receita `shape` **>** geometria explícita do nó. O
  `MeshAuthoring` edita params da receita (no nó em `data.added`) e grava o override.
- **Edição de elementos** (`MeshEditSystem`, prioridade 28): quando
  `editorState.meshEditMode !== 'object'`, assume o clique/gizmo (o `ObjectEditSystem`
  **cede**, igual ao pincel de terreno). Picking: face por raycast (mapa `tri→face`),
  vértice/aresta por **proximidade em NDC**. Move via **gizmo num proxy** no centróide
  (delta em espaço local → `translateVertices`), live sem persistir; persiste no
  `dragging-changed=false`. **Extrudar face** (`extrudeFace`) é a op-chave.
  Atalhos: `Tab` entra/sai, `1/2/3` vértice/aresta/face, `E` extruda.
- **Desenhar no chão** (`ShapeDrawSystem`, prioridade 26 — ProBuilder "New Shape"):
  arma via paleta/menu (toggle; `editorState.drawingShape`, os outros cedem o clique).
  **Modo persistente** — fica armado pra criar vários; **CTRL+arrasta** a base no
  terreno (snap em **grade de 0,25 m**), **solta**, **move o mouse** pra puxar a altura,
  **clica** pra confirmar → cria um nó `mesh` cubo **já `static`** (`collider.solid`,
  colide). Hover (anel no chão) mostra onde vai começar (verde = CTRL pronto). Dimensões
  em metros ao vivo no HUD. `boxFromDrag` (puro) calcula centro+dimensões. Esc/botão sai.
  - Nota: a paleta/menu/desenho criam o nó `mesh` e já chamam `physicsApi.setType(obj,
    'static')` (autoritativo: grava `data.physics`, o Inspector mostra **Estático**,
    aplica o collider ao vivo e marca `cortexSolid`). Pôr só `node.collider` **não**
    aparecia no Inspector (a seção Física lê `data.physics`).
  - **Delete** (`attachEditor` `deleteNode`): destrói as entidades de física vivas
    (collider/character/rapier — senão o gizmo do `ColliderGizmoSystem` fica **fantasma**
    na cena) + limpa as entradas de overlay por-objeto; nó **adicionado no editor** sai
    de `data.added` (some de vez), nó **base** (level.json) entra em `data.deleted`.
- **UI**: paleta `EditorShapePanel` (in-canvas) cria nós `mesh` + botão "Desenhar no
  chão"; barra flutuante `MeshEditToolbar` (Unity-like, **não** some no bridge) ao
  selecionar malha; pontes `addShape`/`drawShape` + menu "Cena" da IDE. No Inspector,
  seção **"Forma"**: params da receita, "Resetar forma" e botões de edição de elemento.
- ⚠️ A triangulação é **fan** (assume face **convexa**); as formas geradas são
  convexas por face. Boolean/bevel/inset/bridge, material por face, UV e export `.glb`
  ficam **fora de escopo** (abrir ADR quando for).
