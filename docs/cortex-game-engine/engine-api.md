# Cortex Game Engine — Catálogo de recursos (API pública)

Tudo que o engine disponibiliza para projetos. **Importe sempre de
`'cortex-game-engine'`** — nunca de `'three'` direto (o three não está no
`node_modules` do projeto; vem embutido no engine e seus tipos são re-exportados
aqui). Fonte de verdade dos exports: `src/index-runtime.ts`. Assinaturas
completas: `vendor/cortex-game-engine/index.d.ts` (e os `.d.ts` por módulo ao
lado).

> Motor 3D WebGPU-only (ADR-0032) com arquitetura ECS (ADR-0002). Os exemplos
> abaixo são os padrões idiomáticos; siga-os ao criar features.

---

## Core

| Símbolo | O que é |
|---|---|
| `Game` | **Facade recomendado.** Cria e conecta Renderer+Scene+Câmera+World+Input+loop. `new Game({ canvas })`, `.scene`, `.world`, `.camera`, `.renderer`, `.input`, `.onUpdate(dt=>…)` (antes do `world.tick`), `.onLateUpdate(dt=>…)` (depois do `world.tick`: lê o que os Systems moveram no frame, ex. animar o player pelo passo — SPEC-0351), `.start()`/`.stop()`. **Em dev liga o modo editor automaticamente** (F2); em build de produção o editor não entra no bundle (ADR-0042). |
| `GameLoop` | Loop principal (baixo nível; o `Game` já usa). `new GameLoop({ onUpdate(dt), onFixedUpdate? })`, `.start()`/`.stop()`. |
| `game.precompile()` | **Aquece os pipelines** desenhando UM quadro real com a cena inteira visível (ADR-0262). Chame sob a tela de carregamento (opaca), DEPOIS de criar tudo que o jogo só cria no uso (efeitos, projéteis — objeto criado depois compila na hora e trava). Se o seu `setPostFX` desenha por caminhos diferentes conforme o estado, force cada caminho e chame de novo. |
| `game.maxFps`, `game.refreshHz` | **Teto de fps escolhido pelo jogo** (ADR-0257). `game.maxFps = 60` (`0` = sem teto). Frame time constante lê mais fluido que uma taxa maior que oscila. Com vsync só **divisores do refresh** dão frames iguais (monitor 75 Hz: 75 / 37,5 / 25); `game.refreshHz` dá o refresh medido e `debug('loop')` avisa quando o teto não divide. A física do veículo anda igual a qualquer fps. |
| `Renderer` | Wrapper do `WebGPURenderer`. `.render(threeScene, camera)`, `.renderViewport(...)` (split-screen), `.resize(w,h)`, `.threeRenderer` (instância crua, p/ pós-processamento), `.isReady`, `.dispose()`. |
| `Camera`, `PerspectiveCamera`, `OrthographicCamera` | Câmeras (re-exportadas via Renderer). Perspectiva p/ 3D; ortográfica p/ 2.5D/2D. |
| `InspectCamera` | Câmera de inspeção livre (SPEC-0131). `game.inspect.orbit({yaw,pitch,dist,target})` orbita um alvo, `.pose(pos,lookAt)` pose explícita, `.frame()` enquadra a cena, `.clear()` volta. Quando ativa o `Game` renderiza por ela (cru, sem PostFX) com a gameplay seguindo — pra cutscene/foto/replay de ângulo livre. Era o motor do parâmetro `camera` do playtest do antigo Chat IA (o playtest headless do MCP está no backlog, SPEC-0737). |
| `Scene` | Wrapper de `THREE.Scene`. `.add(...objs)`, `.remove(...)`, `.clear()`, `.getThreeScene()`. |
| `AssetLoader` | Carrega e cacheia assets. `.loadGLTF(url)→GLTF`, `.loadFBX(url)→Group`, `.loadTexture(url)`, `.loadAudio(url)`. Cargas paralelas da mesma URL dividem a promessa (SPEC-0753). `.release(url)→boolean` solta **uma** URL pronta (dispõe e fecha a imagem decodificada); `.evict(url)` só tira do cache; `.disposeCache()` solta tudo. `disposeObjectResources(root, { closeImages })`. |
| `AssetResidency`, `estimateGltfBytes` | **GLBs sob demanda com orçamento em bytes** (SPEC-0753/ADR-0754, o `CStreaming` do GTA SA): `new AssetResidency({ budgetBytes, onEvict? })`, `.request(url)`, `.get(url)` (síncrono), `.acquire/unref(url)` por clone vivo, `.hold(dono, urls)`/`.unhold(dono)` para o elenco de um trecho; acima do orçamento sai o usado há mais tempo sem uso nem dono. Ver a receita. |
| `GLTF` (tipo) | Retorno de `loadGLTF` (`.scene`, `.animations`). |
| `AudioManager` | Áudio. `.setMasterVolume(v)`, sons via `SoundOptions`. |
| `InputManager` | Teclado/mouse. `.attach(document.body)`, `.isKeyDown('ArrowLeft')`, `.isButtonDown(0)`, `.getMousePosition()`, `.getMouseDelta()`. |
| `GamepadManager` | Gamepads. `.isButtonDown(i, btn)`, `.getAxis(i, axis)`. |
| `LoadingScreen` | Tela de carregamento. `.show()`/`.setProgress()`/`.hide()`/`.destroy()`. |
| `runWithLoadingScreen` | Roda uma task async sob uma tela de loading **dirigindo o loop de render** (Studio + export nativo). Use no menu→cena (antes do `game.start()`, quando não há loop). |
| `Skybox` | Iluminação/fundo por HDRI. `Skybox.fromHDRI(scene, url, opts)`, `Skybox.clear(scene)`. |
| `PostFX` | Pós-processamento consolidado (ver seção própria). |
| `renderer.setUnderwater(state \| null)` | **Efeito de tela embaixo d'água** (SPEC-0726): `{ amount 0..1, color?, tint?, depth?, blackDepth?, ripple?: { amplitude, frequency, speed } \| false }`. Tinge pela cor da água (em tela, sRGB), escurece pela profundidade (preto em `blackDepth`, 90 m) e ondula a cena em faixas horizontais; a UI não ondula. Chame no update (custo zero com `amount` 0; no nativo só atravessa a ponte quando muda). No navegador é outro caminho de render: `setUnderwater({ amount: 1 })`, `await game.precompile()`, `setUnderwater(null)` no carregamento. O `PostFX` monta o mesmo efeito no grafo dele por padrão, num segundo grafo que só entra com o efeito ligado (custo zero desligado; `underwater: false` tira; no nativo vale sempre). Espelhos em CPU: `resolveUnderwater`, `underwaterRippleOffset`, `applyUnderwaterColor`. |
| `Steam` | Conquistas/stats/overlay/jogador no export Steam (ver seção própria). `.unlockAchievement(id)`, `.storeStats()`, `.player()`, `.isOverlayActive()`. **No-op** fora do export `--steam`. |
| `nextFrame`, `FrameBudget`, `Game.setLoading` | **Boot cooperativo** (ADR-0218/SPEC-0219): no host o `fetch` é síncrono, então uma carga com `await` trava a tela até o fim. `game.setLoading(true)` … `setLoading(false)` (num `finally`) declara a carga — o `Game` desenha cena vazia, a tela de carregamento do jogo aparece e o engine cede o frame sozinho (`buildScene` e `AssetLoader`). Nos seus próprios laços longos: `const b = new FrameBudget(); … await b.maybeYield()`. |
| `buildScene({ onProgress })` | Progresso da montagem (`{done,total,fraction,phase}`) pra alimentar a tela de carregamento. Devolva a promessa do próximo frame (o `progress` do `runWithLoadingScreen` devolve) pra barra andar no export. |
| `bootMark`, `bootAcc`, `bootSync`, `bootDump` | **Profiler de boot** (SPEC-0217): mede onde vão os segundos até o primeiro frame. `bootMark('cena montada')` carimba um instante; `bootAcc('loadGLB', () => loader.loadGLTF(url))` acumula por chave; `bootDump('fim')` lista do mais caro pro mais barato. **Silencioso por padrão** — ligue com o escopo `boot` do `debug()` (no host nativo: `CORTEX_LAUNCH_QUERY="?cortexDebug=boot"`). |
| `SteamCloud` | **Steam Cloud** pelo Remote Storage (SPEC-0743): `.isAvailable()`, `.read(nome)`, `.write(nome, texto)`, `.remove(nome)`. O `GameConfig` já usa sozinho pela Steam; nome plano (sem `/`, `\`, `:`, `..`). **No-op** fora da Steam. |
| `loadAchievements`, `createAchievements` | **Conquistas multiplataforma** (SPEC-0713): `(await loadAchievements()).unlock(id)` quando o jogador ganha. Steam no export `--steam`, nula (só `debug`) no resto; **a engine garante o envio único** (não precisa de `storeStats` nem de checar antes). |
| `gamePlatform`, `canRebindInput` | Alvo do export (`pc`/`steam`/`xbox`) lido do `cortex.json`, e se a tela de Controles deve existir. |

### Física (impulso)
`RigidBodyComponent`, `ColliderComponent` (+ tipo `ColliderShape`: box/sphere/cylinder/capsule), `PhysicsSystem`.

---

## ECS

| Símbolo | O que é |
|---|---|
| `World` | `.createEntity()`, `.addSystem(sys)`, `.removeSystem(Class)`, `.query(...ComponentClasses)`. `.maxStepMs` (padrão `Infinity`): com `game.world.maxStepMs = 1000 / 60`, um quadro longo vira vários passos curtos e a física e as regras do jogo dão o mesmo resultado a 10 e a 60 fps (ADR-0832). Ligue em jogo de plataforma que precisa rodar em máquina lenta. |
| `Entity` | `.addComponent(c)`, `.getComponent(Class)`, `.hasComponent(Class)`, `.removeComponent(Class)`. |
| `Component` | Base — **só dados** (campos públicos), sem lógica. |
| `System` | Base abstrata — **só lógica**. `static requiredComponents = [...]` + `update(entities, dt)`. Sem estado interno. O array `entities` é compartilhado e reaproveitado entre quadros (ADR-0676): leia, **não mute**. |

---

## Componentes de gameplay (genéricos)

| Componente | Uso |
|---|---|
| `TransformComponent` | Posição/rotação/escala lógicas. `new TransformComponent(x, y, z)`. |
| `Object3DComponent` | Liga a entity a um `Object3D`/mesh da cena. `new Object3DComponent(mesh)`. |
| `entityByObjectName(world, name)` | Entidade pelo NOME do objeto de cena (o `buildScene` nomeia pelo `id` do nó; acha também por nome de filho dentro do glb). Use quando query por componente é ambíguo — vários characters — e você quer UM: `entityByObjectName(world, 'boss-1')`. Convenção: nome alfanumérico, hífen e underline. |
| `KinematicBodyComponent` | Corpo cinemático (gravidade/colisão por raycast). |
| `FollowCameraTargetComponent` | Marcador: a câmera de perseguição segue esta entity. |
| `EditableTargetComponent` | Marcador: editável no modo editor. |

## Sistemas (genéricos)

| Sistema | Uso |
|---|---|
| `Object3DSyncSystem` | Copia `TransformComponent` → `Object3D` da cena a cada frame. Entidade congelada (`Object3DSyncSystem.freeze`/`unfreeze`/`isFrozen`, SPEC-0684) fica fora do laço. |
| `ThirdPersonCameraSystem` | Câmera de perseguição da entity com `FollowCameraTargetComponent`. |
| `FirstPersonCameraSystem` | Câmera/controle de **1ª pessoa** (FPS): mouse-look (pointer lock) + analógico direito + WASD + pulo + corrida opt-in (`sprintSpeed`, ação `sprint`: toque liga até parar, SPEC-0788); `yaw`/`pitch`/`setLook()`/`sprinting` sobre o player `CharacterBodyComponent`. Helper: `setupFirstPerson(game)`. |
| `FollowCamera2DSystem` | Câmera 2.5D de plataforma (segue no plano XY; roll/pitch/yaw e preset isométrico opcionais). |
| `TopDownCameraSystem` | Câmera **vista de cima** (jogos de fazenda/RPG 2D): segue o alvo no plano **XZ**, câmera acima olhando pra baixo; `angle` de reto top-down a 3/4. |
| `TopDownMovementSystem` | Movimento top-down (plano XZ + vira na direção). Recebe um `readMove: () => {x,y}` que o **jogo** fornece (input é do jogo, ADR-0066). Helper: `setupTopDown(game)`. |
| `ScriptHostSystem` | Roda os **scripts anexáveis** (`ScriptComponent`) — ver abaixo. |

## Scripts anexáveis (componente Script no Inspector — ADR-0085)

Comportamento estilo **MonoBehaviour**: escreva uma subclasse de `ScriptBehavior`, registre, e
anexe a um objeto pelo **Inspector** ("Adicionar Componente → Script") ou pelo `level.json`
(`node.scripts`). Roda **só no Play** (pausa no editor). Não cole lógica no `main.ts` — vire script.

```ts
// scripts/Girar.ts — nome no Inspector = nome do ARQUIVO (auto-registro, SPEC-0096)
import { ScriptBehavior } from 'cortex-game-engine'

export class Girar extends ScriptBehavior {
  // static scriptName = 'OutroNome'  // opcional: sobrepõe o nome do arquivo
  // Campos editáveis no Inspector (schema estático). Tipos: number | string | boolean | select | vector3 | asset.
  static fields = { rpm: { type: 'number', default: 30, label: 'Rotação (rpm)' } } as const
  rpm = 30 // injetado pelo host a partir do campo
  onStart() { /* uma vez no 1º frame de Play */ }
  onUpdate(dt: number) { if (this.object3d) this.object3d.rotation.y += (this.rpm / 60) * Math.PI * 2 * dt } // dt em SEGUNDOS
  onDestroy() { /* ao remover */ }
}
```

```ts
// main.ts — boot (o template já vem assim): auto-registra a pasta scripts/ e
// adiciona o host UMA vez. Criar arquivo novo em scripts/ = pronto, sem glue.
import { registerScripts, ScriptHostSystem } from 'cortex-game-engine'
registerScripts(import.meta.glob('./scripts/*.ts', { eager: true }))
game.world.addSystem(new ScriptHostSystem(
  { world: game.world, input: game.input, gamepad: game.gamepad, scene: game.scene, camera: game.camera },
  () => game.editorActive || game.gameplayPaused,
))
// registerScript('Nome', Classe) manual continua existindo (nome alternativo).
// ⚠️ o nome do script é persistido nas cenas — renomear arquivo/scriptName
// exige atualizar level.json/scene-data que o referenciam.
```

Dentro do script: `this.object3d` (o nó), `this.entity` (ECS), `this.ctx` (`world/input/gamepad/scene/camera`).
Persistência: o Inspector grava em `overlay.data.scripts[id]`; o `buildScene` reanexa no reload (overlay vence).

### Hot reload em dev (script e .glb) — ADR-0698 / SPEC-0697

`createHotReloadPlugin` (plugin de Vite), `hotReplaceScripts`, `ScriptBehavior.onHotReload`,
`enableModelHotReload`, `hotReloadModel`, `onModelHotReload`, `ModelHotReloadEvent`,
`ModelHotReloadResult`.

Salvar um script de `scripts/` ou um `.glb` troca **ao vivo**, sem recarregar a página. O
template já vem ligado; em jogo antigo, ponha o plugin no `vite.config.ts`:

```ts
import { createHotReloadPlugin } from './vendor/cortex-game-engine/vite/hotReloadPlugin.js'
export default defineConfig({
  plugins: [/* ... */, createHotReloadPlugin()], // opções: { scriptsDir: 'scripts' }
  // isToolPath (SPEC-0696): as pastas de ferramenta DESTA raiz por caminho absoluto (ver o
  // vite.config.ts do template). O glob '**/.claude/**' cegaria o vite de um jogo numa worktree.
  server: { watch: { ignored: ['**/src-tauri/**', isToolPath] } },
})
```

- **Script**: a instância viva troca de classe e **mantém o estado**; `onStart` não roda de
  novo. O arquivo só pode exportar subclasses de `ScriptBehavior` (outro export → reload
  completo) e o topo do módulo não pode ter efeito (roda de novo a cada save). Arquivo com
  `#privado` nativo ou que é base de script de outro arquivo recarrega a página.
- **`.glb`**: a raiz de `instance(await loadGLB(url))` fica (componentes, scripts, `byId`) e
  só os filhos vindos do GLB trocam (o que o jogo prendeu na raiz fica);
  matte/material/sombra/fog são reaplicados. Raiz animada ou com física
  é pulada com aviso (Reiniciar resolve).

```ts
export class Porta extends ScriptBehavior {
  aberta = false
  // Opcional: reagir à troca (aqui, recomeçar do zero a cada save).
  override onHotReload() { this.onDestroy?.(); this.onStart?.() }
}

// main.ts: religar referências a FILHOS de um modelo trocado (rodas, sockets).
onModelHotReload(({ root }) => { if (root === carro) rodas = acharRodas(carro) })
```

### Câmera top-down (vista de cima) — jogos de fazenda/RPG 2D

`TopDownCameraSystem` segue a entity-alvo (`FollowCameraTargetComponent`) no **chão
(plano XZ)**, com a câmera acima. `angle: 0` = vista de cima pura (pixel art);
aumente pra um 3/4 estilo Stardew. Combine com `Game({ projection: 'orthographic' })`
pro look achatado. O alvo se move no plano XZ (X/Z) — top-down **não** usa a física
de plataforma (gravidade no Y); use input/movimento próprios no plano.

```ts
import { Game, TopDownCameraSystem, FollowCameraTargetComponent } from 'cortex-game-engine'
const game = new Game({ canvas, projection: 'orthographic' })
game.world.addSystem(new TopDownCameraSystem(game.camera, { height: 16, angle: 0 }))
// marque o player como alvo da câmera:
player.addComponent(new FollowCameraTargetComponent())
game.start()
```

### Câmera/controle de 1ª pessoa (FPS) — demo padrão de projeto novo

`setupFirstPerson(game)` liga a câmera/controle de primeira pessoa: **clique no
canvas** trava o cursor (mouse-look), **WASD** anda relativo ao olhar, **Espaço**
pula. O **player é um nó `character`** na cena (cápsula — física editável no
Inspector) e o terreno colidível um nó `terrain`; o `buildScene` registra sozinho
a física vertical do player (`CharacterPhysicsSystem` — gravidade/pulo/aterrar no
terreno por raycast). O movimento/look **não** é dado da cena — é wiring de gameplay
no `main.ts`. É o **demo do `templates/new-project/`** (terreno vazio + 1ª pessoa).

```ts
import { Game, buildScene, setupFirstPerson } from 'cortex-game-engine'
import level from './scenes/level.json'  // nó `terrain` + nó `player` com `character`
const game = new Game({ canvas })
setupFirstPerson(game, { camera: { moveSpeed: 6, eyeHeight: 1.6 } })
await buildScene(game.scene, [level], { renderer: game.renderer, world: game.world })
game.start()
```

O sistema mira o **único** player (entity com `TransformComponent` +
`CharacterBodyComponent`). Pausa no editor (F2) e no pause do play — não rouba o
mouse nem move o player enquanto você edita.

Com `actions` (ex.: `game.actions`), o **analógico direito** do controle também gira a
visão (`lookSpeed`, rad/s, padrão `2.6`; sem pointer lock). O giro é público: getters
`yaw`/`pitch` e `setLook(yaw, pitch)` (pitch preso a ~±85°) — ex.: mira travada no
inimigo; o personagem vira junto (SPEC-0779).

### Câmera/controle de 3ª pessoa (StarterAssets-like) — SPEC-0074

`setupThirdPerson(game)` liga a câmera **orbital por mouse** (clique trava o cursor)
+ controle: **WASD** anda relativo à câmera, **Shift** corre, **Espaço** pula; o
personagem **vira** pra direção do movimento e **anima** (idle/walk/run/jump/fall) os
clipes do `.glb`. O **player é um nó `model` `.glb` rigado** marcado `character` (o
`buildScene` cria a física vertical + o `SceneAnimator`). Porta o comportamento do
Unity StarterAssets ThirdPerson (a arte é placeholder — ver SPEC-0074).

```ts
import { Game, buildScene, setupThirdPerson } from 'cortex-game-engine'
import level from './scenes/level.json' // nó terrain + nó player (model .glb, character)
const game = new Game({ canvas })
setupThirdPerson(game, { control: { moveSpeed: 2, sprintSpeed: 5.335 } })
await buildScene(game.scene, [level], { renderer: game.renderer, world: game.world })
game.start()
```

O player no JSON: `{ "type":"model", "id":"player", "url":"assets/characters/player.glb",
"character": { "radius":0.4, "height":1.8, "jumpForce":9, "groundY":0 } }`. As animações
são auto-mapeadas pelos nomes dos clipes (idle/walk/run/jump/fall). Opção `facingOffset`
se o modelo nascer virado ao contrário.

**Câmera não atravessa (SPEC-0625):** o braço usa o raio da câmera (5 raios + peito),
encolhe na hora ao bater e, colado numa parede no modo `free`, gira o yaw rápido pro lado
livre (no sentido em que o jogador gira, nunca contra). `cameraAvoid: false` desliga o desvio.

**Tiro em 3ª pessoa (SPEC-0297):** `shoulderOffset` (m, + = ombro direito) tira o
personagem do centro da tela (onde fica a mira) e `faceCamera: true` faz ele encarar
a câmera (strafe). Ambos são propriedades mutáveis do sistema. Mirar = trocar em runtime:

```ts
const { control } = setupThirdPerson(game, { control: { shoulderOffset: 0.6 } })
// segurando "mirar": aproxima, encara a mira; soltou: volta
control.faceCamera = aiming
control.setOrbit('free', { distance: aiming ? 2.4 : 4.5 })
// 1ª pessoa "de graça": distância mínima esconde o corpo (occlusion fade)
```

### Top-down (farm sim / RPG estilo Stardew)

`setupTopDown(game, { readMove })` liga o estilo **vista de cima 3/4**: movimento no
plano XZ (vira na direção do andar) + câmera 3/4 que segue o player. O **player é um nó
`character`** (cápsula — física editável no Inspector); o `buildScene` cuida do Y
(gravidade/aterrar). Use **perspectiva** (default do `Game`).

**Input é responsabilidade do JOGO** (ADR-0066): o engine só dá os recursos crus —
`InputManager` (teclado) e `GamepadManager` (gamepad, polled: `getAxis(slot,i)` /
`isButtonDown(slot,i)`). O **jogo** monta a camada de controle dele (ações, mapeamento,
até as constantes de botão do Xbox, factory teclado/joystick) e passa o **eixo de
movimento** ao `setupTopDown` via `readMove: () => ({ x, y })` (−1..1; analógico no stick).

> O `GamepadManager` já ouve `gamepadconnected`/`gamepaddisconnected` no `window`
> pra **reconexão confiável** — religar o controle volta a funcionar sem reiniciar
> (SPEC-0067). Continue só chamando `poll()` por frame; use `dispose()` no teardown.

**Vibração** (SPEC-0824): `rumble(slot, { strong, weak, durationMs })` e `stopRumble(slot)`, iguais no Studio e no export
nativo. `strong` = motor grave (impacto, peso), `weak` = agudo (textura), de 0 a 1; até 5000 ms. Sem controle ou sem
motor é no-op, então não precisa testar antes:

```ts
game.gamepad.rumble(game.gamepad.firstConnectedIndex(), { strong: 0.8, weak: 0.3, durationMs: 200 })
```

```ts
import { Game, buildScene, setupTopDown, GamepadManager } from 'cortex-game-engine'
import level from './scenes/level.json'  // chão/terrain + player nó `character`

const game = new Game({ canvas })

// O JOGO define seu controle (aqui simples; o A do Xbox é o índice 0 no layout padrão):
const pad = new GamepadManager()
const moveAxis = () => {
  pad.poll()
  const kx = (game.input.isKeyDown('d') ? 1 : 0) - (game.input.isKeyDown('a') ? 1 : 0)
  const ky = (game.input.isKeyDown('s') ? 1 : 0) - (game.input.isKeyDown('w') ? 1 : 0)
  return { x: pad.getAxis(0, 0) || kx, y: pad.getAxis(0, 1) || ky }
}
const interact = () => game.input.isKeyDown('e') || pad.isButtonDown(0, 0 /* A */)

setupTopDown(game, { readMove: moveAxis, move: { moveSpeed: 5 }, camera: { angle: 0.9, height: 18 } })
await buildScene(game.scene, [level], { renderer: game.renderer, world: game.world,
  physicsPaused: () => game.editorActive || game.gameplayPaused })
game.start()
game.onUpdate(() => { if (interact()) usarFerramenta() })
```

> Camada de controle robusta (ações nomeadas, rebinding, edge-detection, factory por
> dispositivo, constantes de layout Xbox) é código **do jogo** — o engine não crava
> nada disso. Ver `utils/controls.ts` do hearthvale-game como exemplo.

### Personagem modular (criador de personagem) — SPEC-0068

`composeModularCharacter(rig, parts)` / `loadModularCharacter(rigUrl, partUrls[])`
montam um personagem de **peças que compartilham o mesmo esqueleto** (corpo/pele,
rosto, cabelo, roupa), rebindando cada peça nos ossos do rig **por nome** — base de um
criador com **mistura livre** (sem pré-assar combinações). O `rig.glb` traz esqueleto +
animações (o mesh próprio dele é descartado); cada peça é um `.glb` skinado no mesmo
esqueleto, sem clips. Retorna `{ object, animator }` — adicione `object` à cena e dê
`animator.update(dt)` no loop (o personagem composto **não** passa pelo
`builtScene.update`). Pés/origem: o composto tem origem nos pés (como qualquer `.glb`).

```ts
import { loadModularCharacter } from 'cortex-game-engine'
const { object, animator } = await loadModularCharacter('assets/models/parts/rig.v1.glb',
  ['body_10.v1.glb', 'outfit_01.v1.glb', 'face_f_usual02.v1.glb', 'hair_f_03.v1.glb'])
object.scale.setScalar(1.3)
scene.add(object)          // ou: playerObject.add(object) pra herdar a física do nó character
animator.play('Idle_Relaxed')
game.onUpdate((dt) => animator.update(dt))
```

### Multi-cena (telas alternativas) — SPEC-0069

`game.setActiveScene(scene, camera)` troca a cena/câmera renderizadas por frame — pra
**criador de personagem, menus, troca de região** sem a cena do jogo atrás. Volte com
`game.setActiveScene(game.scene, game.camera)`. O `world`/input são compartilhados:
**pause o gameplay** (`pauseWhen`) na tela alternativa. Combine com a tela de loading.

**Tela de loading entre menu e jogo** — o caso clássico do "menu congelado":
entre escolher a fase e o `game.start()` NÃO há loop de render, então o
carregamento pesado (GLBs, física, áudio) trava a última imagem. Use
`runWithLoadingScreen(game.ui, task)` — ele mostra a barra e **dirige o loop de
render** durante a carga, no Studio E no export nativo. Renderiza só nas trocas
de etapa (não gatilha 60 fps/vsync, que serializaria a carga no host).

```ts
import { buildScene, runWithLoadingScreen } from 'cortex-game-engine'

const level = await showMainMenu(game, LEVELS) // menu escolhe a fase
const scene = await runWithLoadingScreen(
  game.ui,
  async (progress) => {
    progress('Montando cena…', 0.4)
    const s = await buildScene(game.scene, [level.def], { renderer: game.renderer, world: game.world })
    progress('Áudio…', 0.9)
    await setupAudio(game)
    return s
  },
  { message: 'Carregando…', background: '#1e8fc4', accent: '#ffd94d' },
)
game.start() // só DEPOIS da carga
```

`createLoadingScreen(game.ui)` (baixo nível) e `createDomLoadingScreen()` (DOM
legado, só browser) seguem disponíveis se você quiser controlar o loop na mão.

**Voltar ao menu / trocar de fase** (sem `location.reload`, funciona no export
nativo): estruture o jogo num LOOP `menu → fase → (voltar) → menu`. No "voltar",
`game.reset()` desmonta a fase — para o loop, esvazia o `world` chamando
`dispose()` de cada sistema (`World.clear`; o `RapierPhysicsSystem` libera o
mundo do Rapier), libera a GPU da cena (`Scene.disposeAll`) e limpa a UI. Depois
re-registre os sistemas e monte a próxima fase. O que ADICIONA listener global
(no `document`/`window`) precisa de `dispose()` pra removê-lo (senão empilha ao
trocar de fase) — em System, sobrescreva `dispose()`; o `World.clear` o chama.

O reset também **dispõe o PostFX** da fase (e `setPostFX(novo)` dispõe o
anterior — pode criar um `PostFX` por fase sem vazar) e, no host nativo, dá o
nudge de GC que devolve a VRAM da fase anterior (SPEC-0152/ADR-0153). Nos pontos
de troca "larga" (voltar ao menu, trocar de mundo), use
`game.reset({ releaseAssets: true })`: despeja os caches de asset por URL
(`clearSceneAssetCaches` — GLTF/texturas/áudio/BVH) e a próxima fase recarrega
do zero. Entre fases do mesmo mundo, `game.reset()` puro mantém o cache (peças
de kit reusadas não recarregam).

```ts
async function enterFase(level) {
  game.world.addSystem(new MeuSistema())   // sistemas/controle da fase
  const scene = await runWithLoadingScreen(game.ui, async (p) => buildScene(...))
  game.onUpdate((dt) => scene.update(dt))
  game.start()
  await esperaVoltarAoMenu()                // botão/atalho resolve
  game.reset()                              // desmonta tudo
}
for (;;) { await enterFase(await showMainMenu(game, LEVELS)) }
```

## UI de runtime "DOM-lite" (menus/HUD, funciona no console) — ADR-0102/0123

HUD, menus e telas do jogo sobre `game.ui` (**UiLayer**): DOM no Studio, cena
WebGPU no export nativo (PC/Xbox) — mesma aparência nos dois. Navegação por
d-pad/setas + A/Enter embutida (REGRA: 100% jogável no controle). **Nada de DOM
cru** em UI de jogo.

Widgets: `UiPanel` (caixa), `UiLabel` (texto), `UiButton` (focável), `UiCanvas`
(`<canvas>` 2D — radar/minimapa/minigame, ADR-0315). As props
de estilo usam os **nomes do CSS/HTML5** (ADR-0123 — não reinvente):

```ts
import { UiPanel, UiLabel, UiButton, loadUiTemplate } from 'cortex-game-engine'

// Botão "cartoon" (menu v4): gradiente + moldura + sombra dura + ícone à esquerda
const play = game.ui.add(new UiButton({
  anchor: 'center-left', x: 60, y: -20, width: 340, height: 72,
  text: 'Novo Jogo', fontSize: 26, color: '#2e465c', textAlign: 'left',
  background: 'linear-gradient(180deg, #ffe976, #ffbd30)',
  focusBackground: 'linear-gradient(180deg, #fff3a6, #ffd24a)',
  borderWidth: 4, borderColor: '#ffffffef', borderRadius: 28,
  boxShadow: '0 11px 0 #bd7800',
  onPress: () => start(),
}))

// Scrim translúcido (cor com ALPHA — sem empilhar faixas de opacity)
game.ui.add(new UiPanel({ anchor: 'top-left', width: 480, height: 16384,
  background: 'linear-gradient(90deg, #061226a3, #06122619)' }))

// Hero com imagem CLIPADA pelo raio (mundo/nível)
game.ui.add(new UiPanel({ anchor: 'center', width: 900, height: 460,
  borderRadius: 44, borderWidth: 6, borderColor: '#ffffff',
  backgroundImage: 'assets/ui/worlds/ilhas.png' }))
```

- `background`: cor (`#rrggbb`, `#rrggbbaa`, `rgba(...)`) **ou**
  `linear-gradient(180deg|90deg, c1, c2)`. Toda cor aceita alpha.
- `boxShadow`: sombra DURA `"0 Npx 0 <cor>"` ou `"none"` (sem blur — subset).
- `borderRadius` (alias CSS de `cornerRadius`), `borderWidth`/`borderColor`
  (em botão = moldura constante; foco usa `focusBorderWidth/Color`).
- `textAlign` no botão: `left|center|right` (respeita `paddingX`).
- Telas estáticas podem ser **templates HTML** (`loadUiTemplate(ui, url)`):
  tags `<div>/<span>/<img src>/<button onpress>` + `<style>` com o mesmo
  subset CSS (`box-shadow`, `text-align`, gradientes...). Valor fora do
  subset = erro na compilação.
- **`<canvas>`** (ADR-0315/SPEC-0317): `<canvas id="radar" width="180"
  height="180" anchor="bottom-left" x="38" y="-32">` — atributos = tamanho do
  BITMAP (HTML5); CSS `width/height` estica; `border`/`background`
  (default `transparent`)/`pointer-events: none|auto`. Desenhe em
  `(tpl.get('radar') as UiCanvas).canvas.getContext('2d')` — no Studio é o
  canvas DOM; no export nativo os pixels sobem pra uma textura SÓ quando o
  canvas muda (cada redesenho = rasterizar + subir; controle a frequência).
  Ponteiro no canvas só funciona no browser.
- **Bitmap girado na GPU** (ADR-0819/SPEC-0820): `UiCanvas.contentTransform` é uma
  afim `UiAffine` (CSS `matrix(a, b, c, d, e, f)`, pixel do bitmap → pixel do
  conteúdo do widget). A arte sobe uma vez; por quadro troque a matriz com
  `set({ contentTransform })` (não re-sobe pixels). O bitmap sai cortado pelo
  rect e pelo `cornerRadius` (raio = meio lado: círculo) e o que ele não cobre
  fica transparente — o caminho de radar/minimapa. `mipmaps: true` liga a
  cadeia de mips (arte grande vista bem reduzida).
- **Fonte de arquivo** (ADR-0715/SPEC-0716): registre a TTF com
  `await loadUiFont('Barlow', 'assets/ui/fonts/Barlow.ttf')` (ou
  `@font-face { font-family: 'Barlow'; src: url('assets/ui/fonts/Barlow.ttf'); }`
  no `<style>` do template — o `loadUiTemplate` espera carregar) e use em
  `fontFamily: 'Barlow'` (Label/Button), `font-family: 'Barlow'` (CSS) ou
  `ctx.font = "22px 'Barlow'"` (canvas). Igual no Studio e no export (lida do
  `assets.pak`). Sem família = Roboto. Registre ANTES de montar a UI (medida).
  Cada arquivo é uma família (dois pesos = duas famílias).
- Fora do subset (use composição de widgets): radial-gradient, blur,
  transições, SVG. Glifos no console: só o que a fonte do texto tem (Roboto:
  `ui-font-glyphs.json`; fonte do jogo: gere o contrato com
  `node native/scripts/font-glyphs.mjs emit <fonte.ttf> <saida.json>`). Evite emoji.

## Diálogo + UI in-game (narrativa) — ADR-0070

Primeira **UI de runtime** do engine (DOM overlay, vai pro build). Diálogo é **DADO**:
um grafo (nós com fala + escolhas) que o `DialogueRunner` (lógica pura) percorre.
Escolhas/nós podem **gravar flags** (`set` → `StoryState`) e **conceder pistas**
(`give` → callback `onClue`, que o **jogo** liga ao seu sistema de investigação — o
engine não sabe o que é uma pista). `startDialogue` conecta runner + UI + teclado.

```ts
import { startDialogue, StoryState, parseDialogueGraph } from 'cortex-game-engine'

const story = new StoryState() // flags de história (base do save narrativo)
const graph = parseDialogueGraph({
  id: 'marlene-001', start: 'intro',
  nodes: [
    { id: 'intro', speaker: 'Marlene', text: 'Você veio pelo Gabriel?', choices: [
      { text: 'Vim. Me conta.', next: 'conta', set: { ouviu_marlene: true } },
      { text: 'Quem é você?', next: null },
    ]},
    { id: 'conta', speaker: 'Marlene', text: 'Ele foi à feira...', give: 'pista_feira', next: null },
  ],
})

const dlg = startDialogue(graph, {
  story,
  onClue: (id) => caso.collectClue(id),   // 'pista_feira' → investigação DO JOGO
  onEnd: () => { /* retomar gameplay */ },
})
// pause o gameplay enquanto conversa: system.pauseWhen = () => dlg.active
```

- **`DialogueRunner`** (puro, testável): `start()`, `choose(i)`, `advance()`, `done`.
  Avançar linha simples = `advance()`; escolher = `choose(indiceOriginal)`.
- **`StoryState`**: `get/set/has/hasAll/apply/toJSON/fromJSON`. `requires` numa escolha
  só a mostra quando as flags estão ligadas.
- **UI**: caixa DOM no rodapé; `[E]/Enter/Espaço` avança, `1..9`/clique escolhem.
- O grafo pode vir de `.json` importado (`import g from './dialogues/x.json'` →
  `parseDialogueGraph(g)`).

## Multi-idioma (i18n) + config.ini — SPEC-0124

Traduções são **DADO**: arquivos `languages/<código>.txt` na raiz do projeto
(ex.: `languages/pt-BR.txt`, `languages/en.txt`), uma entrada `CHAVE="VALOR"` por
linha. No export nativo vão soltos pra `dist-native/languages/` — qualquer um
traduz o `.txt` sem rebuild. Configurações do jogador (idioma, janela, vsync…)
ficam no `config.ini` (raiz do projeto; no export, ao lado do exe).

```
# languages/pt-BR.txt — comentários com # ou ;
menu.play="Jogar"
hud.coins="Moedas: {count}"
dialog.intro="Primeira linha\nSegunda linha"
```

```ini
# config.ini
[video]
fullscreen=true
vsync=true

[game]
language=pt-BR
```

```ts
import { GameConfig, i18n, t } from 'cortex-game-engine'

const config = await GameConfig.load()
const saved = config.get('game.language')
if (saved) await i18n.load(saved, { fallback: 'en' })
// 1ª abertura: detecta o idioma do SO (pt-BR → pt → default)
else await i18n.loadAuto({ default: 'en' })

playButton.text = t('menu.play')
hud.text = t('hud.coins', { count: 12 })          // {count} interpolado

// menu de opções: trocar idioma ao vivo + persistir
i18n.onChange(() => refreshMenuTexts())            // re-aplica os textos da UI
await i18n.setLanguage('en')
config.set('game.language', 'en')
await config.save()   // nativo: grava dist-native/config.ini; dev: localStorage
```

- **`t(key, params?)`**: idioma atual → fallback → devolve a própria chave (nunca
  quebra). `i18n.has(key)` testa; `parseLanguageFile`/`detectSystemLanguage`
  exportados pra usos avançados.
- **`GameConfig`**: chaves achatadas `secao.chave` — `get`, `getBool`
  (`true/1/on/yes`), `getNumber`, `has`, `set`, `delete`, `save`. Arquivo ausente
  = config vazia (getters respondem os fallbacks do jogo). Pela Steam o arquivo
  vai ao Steam Cloud e não à pasta do jogo (SPEC-0743).
- ⚠️ Troca de idioma NÃO re-renderiza a UI sozinha — widgets guardam `text` como
  propriedade; re-aplique no `onChange`.

## Controles remapeáveis (ações de input + tela de Controles) — ADR-0164/SPEC-0165

O jogo lê **ações nomeadas** em vez de teclas, e o jogador remapeia numa tela
pronta que só aparece no export **PC/Steam** (resolve "controle genérico com os
botões trocados"). `game.actions` já existe e é polado 1×/frame.

```ts
import {
  GameConfig, showControlsScreen, gamePlatform, canRebindInput, parseBindingList,
} from 'cortex-game-engine'

// 1. carrega o que o jogador salvou (seção [input] do config.ini)
const config = await GameConfig.load()
game.actions.loadFrom(config)

// 2. menus navegam pelas ações (d-pad/A/B remapeados funcionam nos menus)
game.ui.useActions(game.actions)

// 3. a entrada "Controles" só existe no PC/Steam
if (canRebindInput(await gamePlatform())) {
  await showControlsScreen(game, game.actions, {
    config,                    // persiste ao sair (só o diff vs. o default)
    translate: t,              // usa o i18n do jogo; sem chave, cai no pt-BR embutido
    groups: ['move', 'action', 'ui'],
    driveUi: true,             // false quando o Game já está rodando (menu de pausa)
  })
}
```

Leitura no gameplay (o `setupThirdPerson`/`setupPlatformer` já ligam sozinhos):

```ts
const x = game.actions.axis('moveLeft', 'moveRight')  // -1..1, analógico no stick
if (game.actions.pressed('jump')) body.jump()          // borda (1 frame)
if (game.actions.isDown('sprint')) speed = sprintSpeed
const gas = game.actions.value('accelerate')           // 0..1 (gatilho analógico)
game.actions.consume('jump')                           // fechou menu com A segurado
```

Ações do JOGO (o engine só traz o mínimo dele — mover/olhar/pular/correr/
interagir/pausar/navegar UI/dirigir):

```ts
game.actions.define({
  id: 'plant', group: 'farm', labelKey: 'input.action.plant', label: 'Plantar',
  defaults: parseBindingList('key:f,pad:2'),
})
// aparece na tela de Controles ao incluir 'farm' em `groups`
```

- **Binding**: `key:<tecla>` · `pad:<n>` · `axis:<n>+`/`axis:<n>-` · `mouse:<n>`
  (`key:Space`, `key:Comma` pros caracteres que colidem com o formato).
- **Persistência**: `[input]` do `config.ini`, só o que difere do default.
  `resetToDefaults()` volta tudo; apagar a seção no arquivo também.
- **Sem `actions`** os sistemas mantêm as teclas fixas de antes — passe
  `actions: null` nas opções do setup pra forçar o modo legado.
- ⚠️ Controle que o **host nativo não reconhece** não aparece como gamepad (o
  SDL só abre o que está no banco de mapeamentos dele) — remapear não resolve
  esse caso; é trabalho pendente no `native/`.

## Autopiloto de medição (controle Xbox virtual) — SPEC-0414/SPEC-0595

`?autopilot=<perfil>` liga um controle virtual (`InputAutopilot`) que o jogo lê pelo mesmo caminho do
real. Perfis: `walk` (a pé, roteiro fixo), `drive` (malha fechada: **o jogo dirige**) e `drive-legacy`
(roteiro antigo, só para resposta conhecida do kit). Para o `drive`, o jogo registra um condutor que
devolve, a cada quadro, volante/acelerador/freio; sem condutor, o controle fica neutro e a rodada do kit
reprova.

```ts
import { setAutopilotDriver } from 'cortex-game-engine';

// só quando a medição pede o drive
if (new URLSearchParams(location.search).get('autopilot') === 'drive') {
  setAutopilotDriver((dt) => ({ steer: aim(), throttle: wantFaster ? 1 : 0, brake: wantSlower ? 1 : 0 }));
}
```

O kit também valida que o `drive` roda **dentro da cidade** (regras na SPEC-0595). Para isso, o jogo
publica medidores no trace com `setPerfTraceGauge(nome, ler)`: `urban` (1 com a câmera na área urbana)
e `trafficMoving` (carros do trânsito andando à vista). Cada amostra grava `game: { nome: valor }`.

```ts
import { setPerfTraceGauge } from 'cortex-game-engine';
setPerfTraceGauge('urban', () => (insideCity(camera.position) ? 1 : 0));
```

## Steam: conquistas, stats, overlay, jogador — ADR-0174/SPEC-0175

Só funciona no export **`--steam`**. Fora dele (Studio, browser, export PC) tudo
vira **no-op seguro** — você autora normalmente e nada quebra.

**Pré-requisito (uma vez, no projeto):** *Configurações do jogo* no Studio →
campo **Steam App ID** (vai como `steamAppId` no `cortex.json`). Sem ele o export
`--steam` **falha**. Use `480` (Spacewar) pra testar.

```ts
import { Steam } from 'cortex-game-engine'

// Fim de fase: desbloqueia o que precisar e envia UMA vez.
Steam.unlockAchievement('WORLD_1_CLEAR')   // API Name cadastrado no Steamworks
Steam.setIntStat('coins_total', save.coins)
Steam.storeStats()                          // é isto que persiste e mostra o toast

if (Steam.hasAchievement('ALL_SUITS')) hud.showBadge()
const player = Steam.player()               // { name, id } — id é SteamID64 STRING
if (Steam.isAvailable()) menu.add(botaoAmigos)
Steam.openOverlay('achievements')           // friends|community|players|settings|achievements|stats
```

**Conquistas pela camada da engine (SPEC-0713):** em vez de `Steam.unlockAchievement` + `storeStats` à mão,
use `Achievements`: escolhe a plataforma pelo `gamePlatform()` e só chama o Steamworks se a conquista ainda não foi
desbloqueada (repetir o `unlock` é seguro).

```ts
import { loadAchievements } from 'cortex-game-engine'

const achievements = await loadAchievements()   // uma vez no carregamento (memorizado)
achievements.unlock('WORLD_1_CLEAR')            // no momento em que o jogador ganha
```

Pausar quando o jogador abre o overlay (lido por polling, no seu update):

```ts
if (Steam.isOverlayActive() && !game.paused) game.pause()
```

- ⚠️ **`unlockAchievement` não persiste sozinha** — sem `storeStats()` a conquista
  não sobe e o toast não aparece. Chame `storeStats()` uma vez por marco, não a
  cada unlock.
- ⚠️ **Ids não são validados em build**: um typo devolve `false` em runtime e não
  desbloqueia nada. Declare os ids como `const` num módulo só.
- ⚠️ **SteamID64 é string** (não cabe em `number`) — nunca passe por `Number()`.
- Stats **int e float são chamadas separadas** (`setIntStat`/`setFloatStat`): o
  tipo é definido no painel do Steamworks, não dá pra adivinhar pelo valor.
- `Steam.language()` devolve o idioma que o jogador escolheu pro jogo na Steam
  (ex.: `brazilian`) — útil pra pré-selecionar o idioma (SPEC-0124).
- **Save na nuvem não usa API**: é Steam Auto-Cloud, configurado no painel
  (Root `WinAppDataRoaming`, Subdirectory `<id do jogo>/saves`, Pattern `*`).

## Modo editor embutido (automático em dev)

**Você NÃO liga o editor — o `Game` faz isso sozinho em desenvolvimento.** Ao usar
`new Game({ canvas })`, o engine (bundle de dev) injeta o modo editor completo:
câmera de voo livre, gizmo, **hierarquia** e **inspector**, com reatividade nos
dois sentidos (mexeu no editor → reflete na cena; mexeu na cena por código →
reflete na hierarquia/inspector). No build de produção o editor nem entra no
bundle (ADR-0042), então não pesa. **NÃO reimplemente câmera de voo, seleção ou
gizmo à mão, e não monte os sistemas de editor manualmente** — é tudo automático.

**Boot em modo EDIÇÃO (estilo Unity):** em dev o jogo abre **editável** (gameplay
pausada); um botão **▶ Play** (topo, ou **F2**) entra no modo jogo, e **⏹ Stop**
volta pra edição **revertendo** o que mudou no play (posições do mundo). A tool de
playtest da IA boota direto em modo jogo via `?play` na URL. Em produção não há
editor — o jogo sempre roda.

Controles: **▶ Play / F2** alterna edit↔play · **WASD/QE** voa (Shift corre) ·
**botão direito** olha · **clique** (ou item na hierarquia) seleciona · **1/2/3**
mover/rotacionar/escalar · **F** enquadra · **T** teleporta · **Esc** desseleciona.
A hierarquia lista os objetos nomeados da cena (dê `Object3D.name` aos seus
objetos pra eles aparecerem legíveis); o inspector edita posição/rotação/escala,
sombra (cast/receive), **material Fosco (matte) liga/desliga** e, em luzes, intensidade/cor. No modo editor os **colliders
2D aparecem com contorno** (frame AABB): **azul = sólido**, âmbar = one-way, ciano =
não-sólido (player/gatilho) — mostra a hitbox real da física (e seu formato/offset),
automático.

**Física é propriedade do objeto (autorável no editor).** No inspector, todo objeto
nomeado tem uma seção **Física** com um seletor **Tipo de corpo** (estilo UPBGE):
- **Nenhum** — sem colisão.
- **Estático (sólido)** — collider de plataforma (chão/parede). Edita **forma**
  (caixa / círculo / cápsula), tamanho, **offset** (X/Y — sub-região tipo "deck" ou
  compensar pivô), sólido / one-way, e heightfield (perfil de chão: "Auto-traçar"
  amostra o topo do mesh; "Desenhar/editar" = clique adiciona ponto, arraste pra
  mover, Backspace desfaz, Enter finaliza). Ideal pra ponte arqueada/morro.
- **Character** — corpo de personagem (cápsula + gravidade + pulo): edita Raio,
  Altura, Step Height, Jump Force, Fall Speed Max, Max Jumps. Fica **em cima de
  qualquer mesh** (terreno/tiles/plataformas) via raycast; pula no espaço (no Play).
- **Rígido (Rapier)** — física dinâmica 3D de verdade (cai/empilha/empurra): edita
  o corpo (Dinâmico/Fixo/Cinemático). Só simula no Play. Ver a seção do Rapier abaixo.

O corpo fica **acoplado ao mesh** (mesma entidade) — **movem juntos**. Persiste no
overlay (`assets/scene-data.json` → `data.physics[nome]` pro tipo + `data.colliders[nome]`
pras dims). **Precedência: a autoria do Inspector (overlay) VENCE o código/JSON** —
você pode **trocar pra Nenhum e REMOVER** um collider declarado em `node.collider`
(ou herdado do kit), trocar pra Character, etc. Tudo fica visível e editável no
Inspector (não há mais collider "preso no código" sem controle).

> **Regra pra física (importante pra IA e pra receitas):** declare a física de
> forma que ela **apareça e seja editável no Inspector** — use os campos do nó
> (`collider`, `player`, `character`) no `level.json`, que o Inspector lê e o
> usuário pode **editar/remover/trocar** (overlay vence). **NUNCA** crave colisão
> só no **código** (ex.: `entity.addComponent(new Collider2DComponent(...))` /
> `new CharacterBodyComponent(...)` espalhado no `main.ts`): isso fica **invisível
> ao Inspector** e o usuário "não sabe onde está e não tem controle". Física é dado
> da cena, não lógica imperativa — quem precisa de chão sólido marca **Estático**;
> quem é personagem marca **Character**.

**Gameplay pausa no editor + edição "gruda".** Enquanto o editor (F2) está ativo,
`Game.editorActive` fica `true` e os sistemas de gameplay são pausados — basta
marcar `system.pauseWhen = () => game.editorActive` (o `World` pula o `update`
desse sistema no tick). `setupPlatformer` já faz isso com física e input, então o
player não cai nem se move enquanto você edita. E mover/rotacionar um objeto que
tem entidade ECS (Object3D sincronizado) **escreve de volta no `TransformComponent`**,
então a edição persiste quando você dá play (não é sobrescrita pelo sync).

**Câmera do editor ≠ câmera do jogo.** No F2 a engine desenha com uma câmera livre
própria (e sem neblina); `game.camera` fica parada no player. Lógica que depende do
que está **na tela** (corte por distância, LOD) usa `game.renderCamera` — a do editor
com o F2 aberto, a do jogo no play (SPEC-0303).

```ts
import { Game } from 'cortex-game-engine'

const game = new Game({ canvas })
game.scene.add(mesh)   // nomeie: mesh.name = 'Player'
game.onUpdate((dt) => { /* lógica */ })
game.onLateUpdate((dt) => { /* depois dos Systems: reage ao que eles moveram */ })
game.start()
// pronto — em dev, F2 abre o editor; em prod ele não existe.
```

> Internamente o editor é `EditorState`/`EditorSelection`/`EditorCameraSystem`/
> `ObjectEditSystem` + `EditorHud`/`EditorOutliner`/`EditorInspector`, ligados por
> `attachEditor(game)` (só no bundle `index.dev.js`). Isso é detalhe de
> implementação — o jogo não importa nem referencia esses símbolos.

## Cena data-driven (JSON) — FORMA RECOMENDADA de autorar a cena

`SceneDefinition`, `SceneNode`, `buildScene`, `addSceneNode`, `parseSceneDefinition`,
`SceneHandle`, `BuildSceneOptions`.

**Autore a cena como DADO (arquivos JSON em `scenes/`), não como código imperativo.**
Assim o **editor (F2) edita/move/remove/adiciona e SALVA de volta** (a lógica de
jogo continua em TS — systems/components). A cena é uma lista de **nós**; o
`buildScene` é o ÚNICO ponto de instanciação (nó removido nunca é criado → sem
desperdício). Os JSON são **importados** (o Vite bundla no build; multi-arquivo
em dev, sem fetch).

Tipos de nó (`type`): `model` (`url` do `.glb`), `primitive` (`shape`:
box/cylinder/plane/sphere), `mesh` (malha de **blockout** editável — ver abaixo),
`light` (`light`: directional/hemisphere/ambient),
`water`, `background` (backdrop 2D com parallax — ver abaixo), `sprite` (sprite/
spritesheet 2D — ver abaixo), `terrain` (heightmap horizontal esculpível — ver abaixo).
Campos comuns: `id` (único; vira `Object3D.name` e chave do editor),
`place` (grounding: assenta a base em `y`, centra em `x,z` — **use no lugar de
`y` chutado**) ou `transform` (pose direta), `castShadow`/`receiveShadow`. Cores
aceitam hex string (`"#9fd6ee"`). Cena: `background`, `fog`, `outdoorLighting`.

> **`id` nunca é sequencial** (ADR-0183). O overlay do editor reencontra o objeto
> só pelo id, sem conferir url nem tipo — com ids de contador (`m0`, `m1`, …),
> inserir ou remover um nó no meio desloca todos os seguintes e o editor passa a
> mover o objeto errado, sem erro nenhum. Use `<prefixo>-<sufixo base36>`
> (`plat-k3f9a2`), sorteado **na autoria** e gravado; em cena gerada por código,
> nunca sorteie dentro do `build()` — ele roda a cada load e o id mudaria junto.

```jsonc
// scenes/world.json  (importável: o Vite bundla)
{
  "version": 1,
  "background": "#9fd6ee",
  "fog": { "color": "#9fd6ee", "near": 60, "far": 220 },
  "outdoorLighting": { "sky": "#9fd6ee", "exposure": 0.95 },
  "nodes": [
    { "type": "water", "id": "water", "y": -1.5, "color": "#3b8fb5", "causticsUrl": "assets/textures/caustics.png" },
    { "type": "model", "id": "ilha_1", "url": "assets/land_001.glb", "place": { "x": 0, "y": -1.5 } },
    { "type": "model", "id": "ponte_1", "url": "assets/bridge_001.glb", "place": { "x": 12.5, "y": 0.2 } }
  ]
}
```

```ts
// main.ts
import { Game, buildScene, SceneLoader, type SceneDefinition } from 'cortex-game-engine'
import world from './scenes/world.json'
import props from './scenes/props.json'
const game = new Game({ canvas }); game.start()
const overlay = await new SceneLoader().loadSceneFile('assets/scene-data.json') // edições do editor
const scene = await buildScene(game.scene, [world, props] as unknown as SceneDefinition[], { renderer: game.renderer, overlay })
game.onUpdate((dt) => scene.update(dt)) // anima água
```

**Como autorar bem (a IA é a level designer):**
- **Conexões: prefira `attach` (encaixe por socket)** quando o asset tem entrada
  no `kit.json` — ver "Kit de assets / vocabulário" abaixo. Só bakeie `x`/`z` à
  mão quando NÃO houver socket: compute a partir das **dimensões do
  `inspect_assets`** (você não roda código na autoria, então BAKE o valor): ex.
  ponte em `x = (ilhaA_centroX + ilhaA_larguraX/2 + ilhaB_centroX − ilhaB_larguraX/2) / 2`.
  Use `place.y` pra o grounding (nunca chute `y`).
- **Multi-arquivo:** quebre por região/feature (`world.json`, `obstaculos.json`,
  `decoracao.json`) — diffs limpos, edição cirúrgica. `nodes` são concatenados.
- **Overlay do editor** (`assets/scene-data.json`): o editor grava ali transform
  overrides + `data.deleted` + `data.added`. O `buildScene` aplica por cima. Pra
  "achatar" as edições na base depois, leia a overlay e mova as entradas pros
  arquivos `scenes/*.json` (e limpe a overlay).
- **Jogo com VÁRIAS fases** (SPEC-0094): dê um overlay POR FASE — defina
  `game.sceneDataUrl = 'assets/scene-data-<fase>.json'` logo depois de escolher
  a fase (antes do `buildScene`) e carregue o MESMO caminho no
  `loadSceneFile(...)`. Compartilhar um arquivo vaza `added`/`deleted` entre
  fases e o auto-save de uma sobrescreve as edições da outra.
- **Atmosfera** (o que deixa BONITO): use `outdoorLighting`/`fog`/`background` no
  JSON e, pra bloom/vignette, `game.setPostFX(...)` no `main.ts` (ver Atmosfera).
- Valide com `playtest_game` (varredura close-up por região) e `critique_scene`.

> Pra cenas/efeitos que precisam de lógica (computar muitas posições, instanciar
> condicional), os helpers imperativos abaixo (`loadGLB`/`placeOnGround`/`scatter`)
> seguem disponíveis — são o que o loader usa por dentro. Mas a cena ESTÁTICA
> deve ser JSON, pra o editor poder editá-la.

## Kit de assets / vocabulário — `kit.json` + `attach` (ADR-0053)

`parseKit`, `kitAssetFor`, `resolveAttachTransform`, `KitManifest`, `KitAsset`,
`KitAnchor`, `AttachConfig`; campo `attach` nos nós; `BuildSceneOptions.kit`.

Kits curados trazem um **`kit.json`**: `role` (natureza física), `tags` (tema +
S/M/L), `gameplayRole` (função de design), `size` (bbox), preset de `collider` e
**`anchors`** (sockets nomeados, espaço local). Com o kit passado ao `buildScene`,
o nó declara **relação** em vez de coordenada — o análogo do `place` pro plano X/Z:

```jsonc
{ "type": "model", "id": "ilha_1",  "url": "assets/ilhas/ilha.glb",  "place": { "x": 0, "y": -1.5 } },
{ "type": "model", "id": "ponte_1", "url": "assets/ilhas/ponte.glb",
  "attach": { "socket": "a", "to": "ilha_1", "toSocket": "edge_right" } }
```

```ts
import { buildScene, parseKit } from 'cortex-game-engine'
import kitJson from '../assets/ilhas/kit.json'
const kit = parseKit(kitJson)               // null se inválido — trate como erro
const scene = await buildScene(game.scene, defs, { world, kit, overlay })
```

Regras:
- **Resolução determinística em ordem de dependência** (alvo antes do dependente;
  cadeias funcionam). Sockets `connect` se acoplam com as `dir` se **encarando**
  (o yaw do dependente é realinhado); `surface` pousa sem mudar o yaw autorado.
- **Falha ALTO** (o build lança, nunca silencia numa pose chutada): alvo/socket
  inexistente (a mensagem lista os sockets disponíveis), nó sem entrada no kit,
  ciclo de attach.
- **O override do editor vence**: nó movido à mão no F2 (overlay `objects[id]`)
  não é re-encaixado.
- **Preset de collider por `role`**: sem `collider` no nó/overlay, o preset do
  kit vale (`editor > nó > kit`). Não redefina collider que já vem do role.
- `attach` requer nós `model` (dependente e alvo) com entrada no kit.

**Validação geométrica estática** (`validateScene(defs, { kit, overlay })`,
ADR-0112): checa interpenetração, peça flutuando, gameplay tombado/desalinhado,
vão/subida impulável e attach quebrado — direto dos DADOS (JSON + `size` do kit),
sem three/GPU. Devolve `{ errors, warnings, stats }`. Opções de calibração:
`maxGap`/`maxRise`/`maxPenetration` (thresholds) e `severity` (override por regra:
`error`/`warning`/`off`). No MCP `cortex` existe como a tool `validate_scene` (0 erros =
pré-requisito antes de qualquer validação visual), que aceita os mesmos thresholds por
parâmetro; sem eles, valem os defaults do próprio `validateScene`.

**Merge estático** (`mergeStaticScene(root, world?, extraDynamicRoots?)`,
`isNativeHost()`, SPEC-0121): funde a geometria PARADA do cenário em poucas
malhas por material (transform baked) pra reduzir draw calls. O `buildScene`
chama sozinho no host nativo (opt-out `mergeStatic: false` nas opções); nunca
roda no Studio (o editor precisa dos objetos individuais). Ficam de fora:
entidades dinâmicas (scripts/player/Rapier), animados, skinned, vegetação,
terreno, água, `InstancedMesh`/`BatchedMesh`, **gatilhos** (`collider.solid: false`,
ADR-0220) e subárvores marcadas com **`userData.cortexDynamic = true`**. Física
preservada (`cortexSolid` e `cortexRoad` sobrevivem; colliders derivam antes).
Depois de fundir, o merge **congela** no `Object3DSyncSystem` as entidades estáticas
que tratou como cenário (SPEC-0684, `stats.frozen`): escrever no `TransformComponent`
delas não chega mais ao `Object3D`. Para mover uma: `Object3DSyncSystem.unfreeze(entity)`
(ou marque `cortexDynamic` antes do build). Ganhar um componente de jogo descongela sozinho.

> ⚠️ **Objeto criado em código que vai se MEXER (posição, `visible`, material,
> geometria) e entra na cena antes do `buildScene`: marque a raiz com
> `obj.userData.cortexDynamic = true`** (SPEC-0316). Senão, no export nativo, ele é
> fundido no cenário e congela no lugar (o carro do jogador perde a lataria).
>
> ```ts
> const car = createCar();
> car.userData.cortexDynamic = true; // fora da fusão estática
> scene.add(car);
> await buildScene(game.scene, [level], { world: game.world });
> ```
>
> Para **nó do `level.json`** que o jogo procura pelo nome (`getObjectByName`), mexe ou usa como parede de raycast,
> use o campo `"dynamic": true` no nó (SPEC-0799): ele fica fora da fusão e mantém o nome. Dá para marcar nas
> definições antes do build: `nodes.map((n) => ids.has(n.id) ? { ...n, dynamic: true } : n)`.

> ⚠️ **Enfeite que não deve colidir = SEM `collider`** (Física: Nenhum), nunca
> `solid: false`. `solid: false` é gatilho: o nó sai da fusão e vira draw próprio
> (+ sombra). No crash-bandicoot-racer, 176 enfeites com `solid: false` levaram o
> export de 60 para ~37 fps (586 draws); sem `collider`, 287 draws e 60 fps.

## Blockout / ProBuilder — nó `mesh` editável (SPEC-0071)

`MeshNode`, `buildShape`, `SHAPES`, `ShapeKind`, `EditableMesh`, `toBufferGeometry`,
`extrudeFace`. Pra **rascunhar volumes/layout** de um nível (escada, rampa, arco,
parede com porta) sem modelar fora — estilo ProBuilder da Unity.

O nó `mesh` carrega uma **receita de forma** (`shape`, paramétrica/regenerável) **ou**
geometria explícita (`positions`/`faces`). Tem os campos comuns + física/material, então
vira chão/parede sólida marcando `collider`/`rapierBody`/`character`.

Formas (`shape.kind`): **básicas** `cube`, `plane`, `cylinder`, `sphere`, `cone`;
**arquitetura** `stairs`, `ramp`, `arch`, `wallOpening`. Cada uma tem `params` (ex.:
`stairs` = `width/height/depth/steps`; `wallOpening` = `width/height/depth/openingWidth/
openingHeight/sill`). Params ausentes caem no default.

```jsonc
{
  "type": "mesh", "id": "escada_1",
  "shape": { "kind": "stairs", "params": { "width": 2, "height": 2, "depth": 3, "steps": 6 } },
  "place": { "x": 0, "y": 0 },
  "color": "#b0b4bd",
  "collider": { "solid": true }   // vira degraus sólidos (blockout jogável)
}
```

**No editor (F2):** a paleta **"Formas (blockout)"** cria o nó; o Inspector mostra a
seção **"Forma"** (edita os params → regenera) e os botões de **edição de elemento**
(Vértice/Aresta/Face) + **Extrudar face**. Atalhos no viewport: `Tab` entra/sai da
edição de malha, `1/2/3` escolhe vértice/aresta/face, `E` extruda a face, gizmo move.
A geometria editada é salva no overlay (`data.geometry[id]`, **vence** a receita);
"Resetar forma" volta à receita.

> Ao **gerar cena** (IA), prefira `primitive`/`model`; use `mesh` quando o usuário
> pedir blockout/escada/rampa/arco/parede-com-vão. Declare física nos campos do nó.

## Vegetação instanciada (nó `vegetation` — SPEC-0077)

`Vegetation`, `makePlaceholderVegetation`. Povoa o terreno com **árvores/grama/arbustos**
via instancing (um draw call por sub-malha — aguenta milhares). É **dado**: o modelo + a
lista de instâncias espalhadas (autoradas pelo pincel do editor).

Campos: `model` (`.glb`; omitido = placeholder procedural), `kind` (`tree`/`grass`,
placeholder), `instances` (plano `[x,y,z,rotY,scale]` por instância), `capacity` (default 8192),
`castShadow`/`receiveShadow` (omitidos = projeta e recebe; `castShadow: false` na mata do fundo clareia a cena e alivia o
passe de sombra — SPEC-0830).

```jsonc
{ "type": "vegetation", "id": "floresta", "kind": "tree",
  "instances": [10,0,5, 0, 1.2,  -8,0,12, 1.57, 0.9] }  // 2 árvores
```

O controlador vive em `group.userData.cortexVegetation` (o pincel do editor espalha/apaga).
Sem `model`, usa uma árvore/grama placeholder — troque por `.glb` quando tiver arte.
`veg.version` sobe a cada mudança das instâncias: quem deriva algo delas (os troncos do
`CharacterPhysicsSystem`) só relê quando muda (SPEC-0674).

**Escrita em runtime (SPEC-0675):** `setInstances(flat)` copia e reescreve tudo;
`adoptInstances(float32, count)` usa o buffer do chamador **sem cópia**;
`writeInstances(first, flat)` reescreve só a faixa (upload por `addUpdateRange`, esfera de
culling só cresce); `syncInstances(first, count)` depois de mutar o buffer adotado no lugar;
`instanceData` lê sem a cópia de `getInstances()`.

```ts
const veg = node.userData.cortexVegetation as Vegetation
const slots = new Float32Array(36 * 64 * FLOATS_PER_INSTANCE) // 36 células × 64 tufos
veg.adoptInstances(slots, 0)
veg.writeInstances(cell * 64, cellTufts) // só a célula que entrou sobe
```

**Culling por nó (SPEC-0299):** cada nó `vegetation` é cortado pelo frustum pela esfera
das suas instâncias reais. Em mapa grande, divida a vegetação em **vários nós por célula**
(ex.: blocos de ~120 m) e limite `camera.far` com névoa — um nó único do mapa inteiro
quase nunca sai de vista.

### Corte por distância na vegetação — SPEC-0806 / ADR-0805

Mata densa sem LOD: só as instâncias a menos de `distance` m (XZ) da câmera são desenhadas, e as da faixa `fade` antes
da borda encolhem até sumir. Opcional por nó; precisa do `VegetationCullSystem` no jogo (sem ele, desenha tudo).
As instâncias não mudam (colisão, editor e estrada veem todas); a sombra segue o mesmo corte. `near` é o raio interno:
dois nós da mesma espécie (o completo com `distance: 60`, um low-poly com `near: 60, distance: 250`) fazem um LOD por
distância sem a árvore crescer — use `fade` só em forração baixa (capim, samambaia), onde o encolhimento não aparece.

```jsonc
{ "type": "vegetation", "id": "capim", "model": "assets/vegetation/capim.glb", "kind": "grass",
  "instances": [ ... ], "cull": { "distance": 18, "fade": 5 } }
```
```ts
import { VegetationCullSystem } from 'cortex-game-engine';
// passa a posição da câmera a cada tick; com a cena, liga sozinho o `cull` dos nós
game.world.addSystem(new VegetationCullSystem(game.camera, game.scene.getThreeScene()));
// ou seguindo a câmera que desenha o quadro (editor F2, inspeção):
game.world.addSystem(new VegetationCullSystem(() => (game.inspect.active ? game.inspect.camera : game.renderCamera)));
veg.setDistanceCull({ distance: 25, fade: 6 }); // ou por código; null desliga
```
Catálogo: `VegetationCull`, `Vegetation.setDistanceCull`, `Vegetation.distanceCull`, `Vegetation.updateDistanceCull`,
`updateVegetationCulls`, `applyVegetationCulls` (liga o `cull` dos nós montados), `VEGETATION_CULL_STEP` (0,5 m: a câmera anda isso antes de refazer), `VegetationCullSystem`.

### Vento na vegetação — SPEC-0795 / ADR-0794

```ts
import { setWindGlobals } from 'cortex-game-engine';
const veg = group.userData.cortexVegetation as Vegetation;
setWindGlobals({ direction: [1, 0.3], frequency: 1.6, gust: 0.5 }); // opcional
veg.setWind({ strength: 0.15, flex: 2 }); // amplitude em metros no topo do modelo
veg.setWind(null); // desliga e devolve o material do GLB
```
Catálogo: `setWindGlobals`, `windGlobals`, `WindGlobals`, `DEFAULT_WIND_FREQUENCY`, `DEFAULT_WIND_GUST`, `MAX_WIND_GUST`, `VegetationWind`, `DEFAULT_WIND_FLEX`, `Vegetation.setWind` e `Vegetation.windOptions`. Desligado por padrão. Força negativa vira 0, flex ≤ 0 volta a 2. A esfera de culling ganha `strength · (1 + MAX_WIND_GUST)` de folga.

## Animação de modelos (clipes do .glb)

`SceneAnimator` + campo `animation` no nó `model`.

Modelos `.glb` com clipes embutidos (ex.: personagens KayKit/Quaternius — idle/run/
jump/…) tocam animação **data-driven**: ponha `animation` no nó (qual clipe, loop,
velocidade) e o `buildScene` cria um `AnimationMixer` e toca. **O JSON vence o código.**

```jsonc
{ "type": "model", "id": "hero", "url": "assets/Knight.glb",
  "animation": { "clip": "Idle", "loop": true, "speed": 1 } }
```

`clip` (nome; default = 1º), `loop` (default true), `speed` (default 1), `autoplay`
(default true). O `buildScene` tica os mixers no `handle.update` (chame `scene.update(dt)`
no loop). Cada modelo animado ganha um `SceneAnimator` em `obj.userData.cortexAnim`
(`.clipNames()`, `.play(name, { loop, speed })`, `.stop()`) — é o que o **editor** usa
na seção "Animação" do inspector (escolher clipe + ▶/⏹ + loop/velocidade, persistido).

## Animação do PLAYER por ação (state machine)

`PlayerAnimatorComponent` + `PlatformerAnimationSystem` (registrado pelo `setupPlatformer`).

O player toca a animação certa **por estado**, sem código ad-hoc: o sistema deriva a
**ação** do `PlatformerBodyComponent` (idle/walk/run no chão, jump/fall no ar) e toca o
clipe mapeado no `SceneAnimator`. O mapa ação→clipe é **EXPLÍCITO** no nó `player`
(campo `animations`) — **nada de auto-map escondido em runtime**. Animação **não é
obrigatória**: sem `animations`, o player não anima.

```jsonc
{ "type": "model", "id": "player", "url": "assets/Knight.glb", "player": true,
  "animations": { "idle": "Idle_A", "run": "Running_A", "jump": "Jump_Idle", "fall": "Jump_Idle" } }
```

Ações: `idle`/`walk`/`run`/`jump`/`fall`/`land` (locomoção, automáticas) + custom
one-shot (`attack`/`hurt`/…) via `entity.getComponent(PlayerAnimatorComponent).trigger('attack')`.
Fallback (run↔walk, fall↔jump, land→idle) cobre uma ação sem clipe. **Inferência por
nome existe mas é materializada**: a IA escreve o mapa no JSON, ou o editor o gera com
o botão "Auto-mapear pelos nomes" (que GRAVA em `data.playerAnimations[id]`). O editor
edita por ação (seção "Ações do player") e dá preview (▶). Precedência: overlay > nó.
A util `autoMapPlayerClips(clipNames, explicit)` gera o mapa (não roda sozinha).

## Plataforma 2.5D (gameplay)

`setupPlatformer`, `PlatformerBodyComponent`, `Collider2DComponent`,
`PlatformerPhysicsSystem`, `PlatformerInputSystem`, `FollowCamera2DSystem`.

O engine é focado em **plataforma 2.5D** (gameplay no plano XY; sobe/desce/lados).
No JSON data-driven, dois campos extras nos nós `model`/`primitive`:

- **`collider`** — vira plataforma/chão sólido, **acoplado ao mesh** (movem juntos):
  `{ shape?, width?, height?, offsetX?, offsetY?, solid?, oneWay?, points? }`.
  `shape`: `box` (default), `circle` (raio = `width/2`), `capsule` (vertical;
  `width` = diâmetro, `height` = altura total — boa pro player escorregar em quinas)
  ou **`heightfield`** (perfil de chão: `points: [[x,y],…]` LOCAL ordenado por X — o
  player **segue a curva**; ideal pra pontes arqueadas/morros/rampas; floor one-way).
  Dims omitidas → do bounding box; `solid` default true; `oneWay` = atravessável por
  baixo; `offsetX/offsetY` deslocam pra cobrir uma sub-região (ex.: só o "deck",
  não os pilares) sem desacoplar.
- **`player: true`** (ou `{ moveSpeed?, jumpSpeed?, gravity?, maxFall? }`) — vira o
  personagem (corpo de física + alvo da câmera).

`buildScene(..., { world })` cria as entidades ECS desses nós. `setupPlatformer`
liga os 4 sistemas (sync, input ←/→ + Espaço/↑, física, câmera 2D-follow):

```ts
import { Game, buildScene, setupPlatformer } from 'cortex-game-engine'
import level from './scenes/level.json'

const game = new Game({ canvas })
const { followCamera } = setupPlatformer(game, { camera: { distance: 16 } })
// followCamera.setRoll(0.05)  // leve giro 2.5D no eixo Z (travado em 0 por padrão)
// followCamera.setPitch(0.12) // tilt no eixo X p/ profundidade/parallax (travado em 0)
// followCamera.setYaw(0.4)    // giro no Y vertical (profundidade pela lateral)
// followCamera.setIsometric() // preset 3/4 isométrico (yaw 45° + pitch ≈35°)
game.start()
await buildScene(game.scene, [level], { renderer: game.renderer, world: game.world })
```

Tunables do pulo/alcance ficam no `player`/`PlatformerBodyComponent`
(`jumpSpeed`/`gravity`/`moveSpeed`) — use-os pra dimensionar gaps PULÁVEIS no level.

## Montar cena com .glb (imperativo — internals / casos com lógica)

`loadGLB`, `instance`, `setShadows`, `placeOnGround`, `getWorldBounds`, `scatter`,
`Bounds`, `ShadowOptions`, `PlaceOptions`.

**NUNCA defina `position.y` no chute.** O pivô de cada `.glb` é arbitrário — um
`y` adivinhado deixa peças flutuando ou afundadas (o bug nº1 de cenário). O fluxo
é carregar → instanciar → adicionar → **assentar por bounding box**:

- `loadGLB(url)` — carrega (com cache por URL).
- `instance(gltf, { castShadow?, receiveShadow? })` — clona (seguro pra
  `SkinnedMesh`) e configura sombras nos meshes (default: projeta e recebe).
  Pra um objeto **sem sombra**, passe `{ castShadow: false }`.
- `placeOnGround(obj, { x, y, z, rotY, scale })` — aplica rotação/escala,
  centra horizontalmente em `(x, z)` e encaixa a **base** da geometria em `y`.
  Objeto sem geometria visível (emissor, grupo vazio) vai com a origem para `(x, y, z)`.
  Retorna `Bounds` (`minX/maxX/minZ/maxZ`, `topY`, `bottomY`, `size`, `center`).
- `getWorldBounds(obj)` — mede a caixa em world space **sem mover** o objeto.
- `setShadows(obj, { castShadow?, receiveShadow? })` — liga/desliga sombras de
  um objeto já na cena (ex.: excluir a água do shadowMap).
- `setMatte(obj, opts?)` — deixa os materiais **foscos** (mata o brilho plástico/
  PBR dos `.glb` stylized → look **cartoon/desenho**): zera specular/reflexo
  (`roughness=1`, `metalness=0`, `envMapIntensity=0`), mantendo as texturas. Aplique
  num objeto ou na **raiz da cena** pra deixar tudo fosco. Na cena data-driven, use
  `matte: true` num nó ou `buildScene(..., { matte: true })` pra **todos** os modelos.
- `scatter(scene, url, count, area, opts)` — espalha N cópias num retângulo, cada
  uma assentada com rotação/escala variadas (vegetação em cluster, não em grid).
- `clearSceneAssetCaches()` — **despeja** os caches por URL (GLTF/texturas/
  áudio/BVH), dispondo os recursos (SPEC-0152). Normalmente via
  `game.reset({ releaseAssets: true })` ao voltar pro menu/trocar de mundo —
  não a cada fase (o cache reusa peças de kit sem recarregar).

Conecte peças pelas **bordas medidas**, não por coordenada chutada:

```ts
import { loadGLB, instance, placeOnGround, scatter } from 'cortex-game-engine'

async function place(url, opts) {
  const obj = instance(await loadGLB(url))
  scene.add(obj)
  return placeOnGround(obj, opts)
}

// Ilhas afundadas 1.5u na água; medir as bordas reais de cada uma.
const a = await place('assets/land_a.glb', { x: 0, y: -1.5 })
const b = await place('assets/land_b.glb', { x: 25, y: -1.5 })

// Ponte no meio do vão real, deck no topo das ilhas:
await place('assets/bridge.glb', { x: (a.maxX + b.minX) / 2, y: a.topY, z: a.center.z })

// Marco empilhado no topo da ilha b:
await place('assets/flag.glb', { x: b.center.x, y: b.topY, z: b.center.z })

// Vegetação em cluster:
await scatter(scene, 'assets/tree.glb', 5, { x: 0, z: -3, w: 10, d: 4, y: a.topY })
```

## Iluminação exterior (preset)

`setupOutdoorLighting`, `OutdoorLighting`, `OutdoorLightingOptions`.

Configura tone mapping cinematográfico (ACES Filmic) + soft shadows no renderer e
adiciona sol (com sombras) + hemisphere + ambient. Encapsula a config de
shadow-camera/tone-mapping (que crua exige mexer no `WebGPURenderer` e no
`DirectionalLight.shadow`). Retorna as luzes pra ajuste em runtime.

**Export nativo (`nativeRenderer: true`)**: o preset se adapta sozinho (ADR-0644,
SPEC-0645) — ACES vai pro composite do host (sem bloom) e ambient + environment
uniforme (o derivado de `sky`) viram constante no hemisfério, sem nada no código do
jogo. No host `lights.ambient` fica fora da cena e `lights.hemisphere` já traz o
ambiente somado (intensidade 1). Céu não uniforme (`hdri`, `skyTop/Middle/Bottom`,
`skyboxLighting`) ainda faz o renderer próprio recusar a cena.

```ts
import { setupOutdoorLighting, setShadows } from 'cortex-game-engine'

const lights = setupOutdoorLighting(renderer, scene, { sky: 0x9fd6ee, exposure: 0.95 })
lights.sun.intensity = 2.8           // ajuste em runtime
setShadows(decalMesh, { castShadow: false }) // tira um objeto do shadowMap
```

Pros meshes entrarem nas sombras, marque `castShadow`/`receiveShadow` (o `instance`
acima já faz isso pros `.glb`). Constantes de shadow map também exportadas:
`PCFSoftShadowMap`, `PCFShadowMap`, `BasicShadowMap`, `VSMShadowMap`.

### Horário (`TimeOfDay`): hora travada ou ciclo rápido — SPEC-0796

Catálogo: `TimeOfDay` (classe: `update(dt)`, `setHour(h)`, `hour`, `locked`, `sample`), `createTimeOfDayCurve(keyframes?, path?)`, `DEFAULT_TIME_OF_DAY_KEYFRAMES` (madrugada 3h, nascer 6.5h, dia 12h = preset "verão", pôr 18.5h, noite 22h), `DEFAULT_CELESTIAL_PATH`, `DEFAULT_TIME_OF_DAY_CYCLE_SECONDS` (180), `DEFAULT_TIME_OF_DAY_START_HOUR` (12), `HORIZON_FADE_ELEVATION`, `celestialDirection`, `horizonFade`, `wrapHour`, e os tipos `TimeOfDayKeyframe` (inclui `ambientScale?`, `heightFogColor?`, `heightFogDensity?`, `shaftsIntensity?`), `TimeOfDaySample`, `TimeOfDayOptions`, `TimeOfDayMode` e `TimeOfDayPostFX`. Também `PostFX.setExposure(exposure)`.
Receita, hora travada (noite fixa):
```ts
const lighting = setupOutdoorLighting(renderer, scene)
scene.getThreeScene().fog = new Fog(0x141a2a, 30, 260) // crie a Fog ANTES: o TimeOfDay nunca troca o tipo
new TimeOfDay({ lighting, scene, renderer, mode: { lockedHour: 23 } })
```
Receita, ciclo rápido:
```ts
const time = new TimeOfDay({ lighting, scene, renderer, postfx, mode: { cycleSeconds: 180, startHour: 6 } })
game.onUpdate((dt) => time.update(dt))
```
Receita, keyframes próprios: `const keys = DEFAULT_TIME_OF_DAY_KEYFRAMES.map((k) => k.hour === 22 ? { ...k, ambientScale: 0.05 } : k)` e depois `new TimeOfDay({ ..., keyframes: keys })`.

## Água

`Water` — plano de água cartoon com cáusticas opcionais. A textura entra como
**emissiveMap** (áreas claras "acendem" a água puxando-a pro branco) e desliza em
dois eixos. Recebe sombras. Aproximação visual barata (sem reflexão/refração/foam/
ondas reais) no modo padrão `simple`.

O modo optativo `style: 'cartoon'` usa ondas na GPU, normais animadas, espuma de
contato e brilho estilizado do céu. Parâmetros: `waveHeight` (0–2 m),
`waveLength` (metros, positivo), `waveSpeed` (0–10), `foamStrength` (0–1),
`foamWidth` (alcance da margem, maior que 0 até 5 m, default 0.8),
`segments` (16–256 subdivisões por lado). O nó JSON `water` aceita os mesmos
campos, além de `size`, `y`, `color` e `follow`.

`water.addRipple({ x, z }, strength)` cria uma ondulação local por até três
segundos. São oito slots reutilizáveis em coordenadas mundiais; impactos novos
substituem os antigos. Retorna `false` no modo simples. `water.dispose()` remove
a malha e libera os recursos. `water.refreshShoreline()` calcula a máscara das
interseções do cenário com o nível médio da água; chame após carregar/mover o
terreno. O `buildScene` já chama no carregamento, antes da fusão estática.
O mar aberto não recebe espuma. A máscara é estática, sem passe de profundidade;
não acompanha obstáculos móveis automaticamente. Não há refração nem reflexão
planar; o efeito não altera a física.

```ts
import { Water } from 'cortex-game-engine'

const water = new Water(scene, {
  y: -1.5,
  color: 0x3b6e8f,
  causticsUrl: 'assets/textures/caustics.png', // opcional; omita pra água lisa
  repeat: 5,
})
// no GameLoop.onUpdate, pra deslizar as cáusticas:
water.update(deltaTime / 1000)
```

### `RealisticWater`: oceano e rio Gerstner (ADR-0807, SPEC-0808)

Módulo novo, ao lado do `Water` (que segue igual). Opt-in, igual no Studio e no export nativo (o mesmo WGSL roda nos dois: no navegador por `wgslFn`, no export pelo
modelo nativo `cortexWaterSurface`). Ondas Gerstner por vértice, normais de detalhe rolando, reflexo do céu com Fresnel,
brilho do sol GGX, transmissão com absorção (raso claro, fundo escuro, o fundo real aparece no raso) e espuma (quebra,
crista e margem). A espessura da água vem da geometria; com `refraction`, da profundidade real da cena.

- **Oceano:** `new RealisticWater(scene, { camera, size, segments, y, follow, shoreWidth, …opções })`. Segue a câmera
  em passos de célula (`update()` no loop); `refreshShoreline()` depois de montar o cenário liga a máscara do contorno:
  raso e espuma na costa. Por enquanto só em código (sem nó próprio no `level.json`).
- **Rio:** `material: { type: 'realisticWater', depth, flow: [[x, z], …], flowSpeed, color, deepColor }` num nó `mesh` (ou
  `model`). `flow` é o traçado (espaço local da malha, da nascente para a foz): a correnteza segue o traçado e a margem
  fica rasa. Em código: `applyMaterial(mesh, { type: 'realisticWater', … })`.
- **Opções** (`WaterSurfaceOptions` / campos do material): `color` (raso), `deepColor`, `depth` (m), `clarity`,
  `foamColor`, `foam` (0–1), `waveHeight` (m; 0 = sem ondas, o padrão do rio), `waveLength`, `waveCount` (0–32),
  `choppy`, `waveSpeed`, `windDirection`, `flowSpeed` (m/s), `detailScale`, `detailStrength`, `roughness`, `flowFoam`
  (flocos na correnteza, só rio).
- **Reflexo da cena e refração** (ADR-0811, SPEC-0812): `reflection` (0–1, peso do reflexo da cena sobre o gradiente
  do céu) e `refraction` (força da distorção do fundo; a borda rasa se dissolve). Os dois são 0, desligados, por padrão.
  Funcionam em espaço de tela, sobre uma cópia de cor e profundidade dos opacos tirada uma vez por quadro, sem draw
  extra. O que está fora da tela não é refletido (ali vale o gradiente). **Exige PostFX** (`game.setPostFX`): sem o
  alvo da cena, a água desenha como sem a opção.
- **Transição da margem:** `shoreFade` (m de espessura, 0 = desligado) faz reflexo, brilho e opacidade nascerem aos
  poucos na margem, e a borda da malha vira chão molhado em vez de uma linha. Não precisa de PostFX.
- **Espuma pela inclinação** (ADR-0817, SPEC-0818): `slopeFoam` (0–1, 0 = desligado) soma espuma onde a própria malha
  inclina, de ~20° (nada) a ~50° (inteira). Cachoeira e corredeira espumam na mesma lâmina do rio, sem cortar em outro
  nó: a espuma cresce do lábio para a face e some no pé, com a mesma espuma da água amostrada no plano da face e
  rolando para baixo. A normal da lâmina é suavizada (a do nó `mesh` é por face). Não depende de `foam`; lê a normal da geometria.
- **Toques** (ADR-0837, SPEC-0838): `touches: true` (desligado por padrão) deixa a água reagir a quem entra, nada ou cai
  nela. `touchWater(malhaOuPaiOuMaterial, { x, z, size?, ripple?, foam?, seconds? })` abre anéis de onda e uma mancha de
  espuma rendada que descem com a correnteza e se desfazem. Até 8 vivos por material; o nono ocupa o lugar do mais
  antigo. Só muda o sombreamento: não move vértice. Devolve `false` se ali não há água com `touches`.
- **Sol e céu:** `setWaterLighting({ sunDirection, sunColor, sunIntensity, skyColor, horizonColor })` vale para todas
  as águas; chame ao mudar a hora.
- Baixo nível: `createWaterSurfaceMaterial(options)` → `{ material, rows, setShoreline }` (`rows.*.value` muda ao vivo
  nos dois alvos); `applyWaterFlow(geometry, path)` grava o atributo `waterFlow`.
- Custo medido no export (1920×1080): oceano em tela cheia ~1,5 ms por quadro. Exemplo: `examples/gerstner-water`
  (`?view=river|shore|low`, `?water=0`, `?screen=1` liga reflexo e refração).

```ts
import { RealisticWater, applyMaterial, setWaterLighting } from 'cortex-game-engine'

const sea = new RealisticWater(scene, { camera: game.camera, waveHeight: 0.45 })
sea.refreshShoreline()
applyMaterial(riverMesh, { type: 'realisticWater', depth: 1.2, flow: [[31, -78], [16, -64], [5, -47]], flowSpeed: 1 })
// reflexo das árvores e do céu, e o leito distorcido (exige PostFX)
applyMaterial(creekMesh, { type: 'realisticWater', depth: 0.45, flow: creekPath, reflection: 0.8, refraction: 0.04 })
setWaterLighting({ sunDirection: [sun.position.x, sun.position.y, sun.position.z] })
game.onUpdate((dt) => sea.update(dt))
```

Texturas agora são re-exportadas pelo engine (não precisa importar de `three` nem
usar o literal `1000`): `Texture`, `TextureLoader`, `RepeatWrapping`,
`ClampToEdgeWrapping`, `MirroredRepeatWrapping` (+ `AssetLoader.loadTexture(url)`).

## Backdrop 2D / parallax (background)

`Background` + nó `background` na cena.

Fundo de cena pra 2.5D/2D: uma imagem (jpg/png, tileável na horizontal) num quad
**unlit atrás de tudo** que **segue a câmera** (sempre preenche a vista) e **rola em
parallax** conforme o player anda. Use uma por **tema/mood** (céu/cidade/floresta).

```jsonc
// nó na cena (precisa de camera no buildScene):
{ "type": "background", "id": "bg", "image": "assets/bg/adventure.jpg", "parallax": 0.3 }
```
```ts
// main.ts — passe a câmera pro buildScene animar o backdrop:
await buildScene(game.scene, [level], { renderer: game.renderer, world: game.world, camera: game.camera })
game.onUpdate((dt) => scene.update(dt)) // tica o parallax do background (e a água)
```

`parallax` 0–1: `0` = travado na tela (infinitamente longe), `1` = anda com o mundo;
`0.3` (default) = fundo distante. Imperativo: `new Background(scene, camera, { url, parallax })`
+ `bg.update()` no loop. No kit, backgrounds têm `role: background` + `tags` por tema.

## Sprite 2D / spritesheet (sprite)

Nó `sprite` na cena (data-driven, SPEC-0057) — sprite estático ou **animado** por
spritesheet. Estático = só `url`. Animado = `url` + grade de frames (`frameWidth/
frameHeight` **ou** `columns/rows`) + `animations` (`{ nome: { frames, fps?, loop? } }`).
A grade indexa frames `0 = topo-esquerda`, esquerda→direita. `pixelsPerUnit` (default
100) dimensiona o quad; `width`/`height` sobrescrevem.

```jsonc
// sprite estático (placa, ícone, decoração):
{ "type": "sprite", "id": "placa", "url": "assets/sign.png", "place": { "x": 4, "y": 0 } }

// personagem animado (strip horizontal de 3 frames 128×256 → columns: 3):
{ "type": "sprite", "id": "hero", "url": "assets/hero_walk.png",
  "columns": 3, "pixelsPerUnit": 64,
  "animations": { "idle": { "frames": [0] }, "walk": { "frames": [0, 1, 2], "fps": 8 } },
  "initial": "walk", "transform": { "position": [0, 1.5, 0] } }
```

O sprite **animado** precisa de `world` no `buildScene` — ele cria a entidade ECS
(`Object3DComponent` + `SpriteAnimationComponent`) e liga o `SpriteAnimationSystem`
sob demanda. Troque de animação em runtime via o componente: `comp.play('idle')`.
No **kit**, o asset carrega a framedata (`sprite: { columns, animations, initial, … }`)
e o nó só referencia a `url` — o `buildScene` herda a grade/animações do kit (campos
do nó vencem), igual ao preset de `collider` por `role`.
Imperativo: `loadTexture(url)` → `new Spritesheet(tex, { frameWidth, frameHeight })` →
`createAnimatedSprite(sheet, anims, { initial })`. (Limites: `collider`/`player` no
sprite e packing de PNGs separados em uma folha ficam fora desta fase — ver SPEC-0057.)

## Terreno heightmap (terrain) — top-down/3D

Nó `terrain` (SPEC-0059): um plano horizontal (XZ) subdividido que você **esculpe**
— `Terrain.sculpt(x, z, raio, delta)` levanta/abaixa a altura (Y) com falloff suave
(`delta>0` sobe, `<0` abaixa). No editor o pincel tem dois **modos** (seção Terreno
do Inspector, SPEC-0063): **Esculpir** (altura) e **Texturizar** (pinta textura —
escolha uma imagem do projeto ou importe com "Importar textura…"; SHIFT apaga). O
heightmap persiste em `overlay.data.terrain[id]` e a pintura em
`overlay.data.terrainPaint[id]`. Combine com a câmera top-down pra jogos de
fazenda/RPG.

```jsonc
{ "type": "terrain", "id": "chao", "size": 60, "resolution": 96, "color": "#6ab04c" }
```
```ts
import { Terrain } from 'cortex-game-engine'
const terrain = new Terrain({ size: 60, resolution: 96 })
scene.add(terrain.mesh)
terrain.sculpt(0, 0, 8, 3)        // morro de raio 8 no centro
const heights = terrain.getHeights() // serializável; terrain.setHeights(...) restaura

// Pintura de textura (splat, até 4 camadas — uma por canal RGBA do splatmap):
const grama = terrain.layerFor('assets/textures/grama.png') // aloca/reusa camada
terrain.paint(0, 0, 8, 1, grama)  // pinta raio 8 no centro (amount<0 apaga)
terrain.setLayerRepeat(grama, 16) // tiling (repetições ao longo do terreno)
const paint = terrain.getPaint()  // serializável; terrain.setPaint(...) restaura

// Dado assado (SPEC-0728): bytes RGBA crus e alturas tipadas, sem base64 nem cópia para number[]
terrain.setPaint({ layers: paint.layers, size: paint.size, splat: bytes }) // bytes: Uint8Array (size*size*4)
new Terrain({ size: 260, resolution: 65, heights: float64Heights })      // também no nó `terrain` da cena
```

`resolution` = segmentos por lado (grade `(res+1)²`). **Sólido por padrão**: com
`world` no `buildScene`, o terreno vira colidível — `TerrainCollisionSystem` mantém
os corpos (`PlatformerBodyComponent`/`KinematicBodyComponent`) EM CIMA da superfície
(`Terrain.heightAt(x,z)`), vale pra 3D/2.5D/top-down. Limites: sculpt só raise/lower
(smooth/flatten vêm depois); máx. 4 texturas por terreno; trocar o Shader (SPEC-0058)
do objeto-terreno desfaz o blend de splat.

## Estrada por spline (nó `road`) — ADR-0630 / SPEC-0631

Pista por Catmull-Rom que **corta e aterra o terreno sem destruir o heightmap**: o corte é
um delta somado à base (`Terrain.setRoadMolding`); `getHeights()` e o overlay guardam só a
base. A fita é chão do carro (`userData.cortexRoad`). No F2: menu **Desenhar estrada**
(clique pontos, Enter finaliza), seção **Estrada** do Inspector (largura, talude,
inclinação máx. %, greide, textura, cor, chão do carro) e **Editar traçado** (arrastar
pontos, Delete remove). Edições vão para `overlay.data.road[id]` e vencem o nó.

```jsonc
{ "type": "road", "id": "serra-1",
  "points": [[120, 0, -40], [180, 0, -10], [260, 0, 30]], // ≥2, mundo, metros (transform ignorado)
  "width": 8, "talude": 6, "maxSlope": 0.25,               // m, m por lado, razão (25%)
  "grade": "terrain",                                       // "terrain" (base do terreno) | "points" (Y dos pontos)
  "texture": "assets/textures/asfalto.png", "tile": 8,      // "" = sem textura explícito
  "drivable": true, "clearance": 2,                          // m além da borda sem árvores
  "bridge": [[1, 2]],                                        // vãos de ponte por índice de ponto
  // SPEC-0780 (opt-in; sem eles nada muda): PBR, U em metros e perfil da moldagem
  "normalTexture": "assets/textures/asfalto_n.png", "normalScale": 1,  // normal OpenGL, linear
  "armTexture": "assets/textures/asfalto_arm.png", "roughness": 0.95,  // G → rugosidade, B → metal (sem AO)
  "uvAcross": "meters",                                     // U = lateral (m) / tile (reajuste o tile)
  "profile": { "shoulder": { "width": 1.5, "slope": 0.04 }, // m além da borda, queda por metro
               "ditch": { "offset": 2.5, "width": 1.5, "depth": 0.5 } } } // valeta cosseno, fundo em m
```
```ts
import { sampleSpline, smoothGrade, roadRibbon, moldHeightfield, buildRoads } from 'cortex-game-engine'
const samples = sampleSpline([[0, 0, 0], [0, 0, 40], [30, 0, 80]])  // posição + tangente
const grade = smoothGrade(samples, samples.map((s) => s.pos[1]), { maxSlope: 0.12 })
const ribbon = roadRibbon(samples, 8, 8, grade)                       // arrays crus da fita
buildRoads(scene.getThreeScene())  // refaz todas as estradas + corte (o buildScene já chama)
```

Gerador de jogo: um ponto a cada 20–40 m; raio de curva ≥ `width`; com `grade: "terrain"`
o Y dos pontos só vale onde não há terreno. **Não** escave o heightmap no gerador — a
engine molda. **Árvore não fica na pista:** instâncias de `vegetation` a menos de
`width/2 + clearance` do eixo somem (`Vegetation.setHidden`, escala 0), sem sair do dado —
mover/apagar a estrada traz de volta (`clearRoadVegetation`, chamado junto da moldagem).
**Ponte:** `bridge: [[i0, i1]]` (índices de `points`) deixa o vão com greide reto entre as
cabeceiras e sem aterro embaixo (rio/vale intactos; só o terreno acima da pista é cortado); a fita fica dupla face e segue
chão do carro. `bridgeParts: { deck, pillar, rail, scale, pillarEvery }` monta a ponte com modelos
do jogo ao longo do vão (pista esticada para fechar o vão, pilar até o chão nas juntas,
guarda-corpo nas bordas; herdam o `cortexRoad` e seguram o carro) — SPEC-0631 §3d, ADR-0649. Fora: perfis de via, cruzamentos,
marcações, superelevação.

## Character controller (player/NPC com cápsula — estilo UPBGE)

`CharacterBodyComponent` (cápsula `radius`/`height`) + `CharacterPhysicsSystem` =
character controller com gravidade, **pulo** (`jumpForce`/`maxJumps`), queda
limitada (`fallSpeedMax`) e `stepHeight`. **Chão = colisão real (tipo Unity):**
passando as **raízes da cena**, o sistema faz **raycast pra baixo** e o personagem
**cai e pousa na geometria real** (terreno, tiles, plataformas) em qualquer altura
— sobe degraus até `stepHeight`, ignora o próprio mesh. Aterra e colide **no mesmo
tick** da gravidade → **não treme**. **Fallback:** o piso plano `groundY` é a rede
de segurança (não cai no vazio se não houver nada embaixo). Movimento horizontal
(X/Z ou X/Y) fica com o input do jogo; o sistema cuida do Y. Pivô nos **pés**
(`transform.y` = base).

```ts
import { CharacterBodyComponent, CharacterPhysicsSystem } from 'cortex-game-engine'
// COM colisão real (recomendado): passe as raízes da cena → pousa na geometria.
game.world.addSystem(new CharacterPhysicsSystem([game.scene.getThreeScene()]))
player.addComponent(new TransformComponent(x, y, z))
// groundY = piso de segurança (default -Infinity = sem rede; data-driven usa 0).
player.addComponent(new CharacterBodyComponent({ radius: 0.4, height: 1.8, jumpForce: 9, maxJumps: 1, groundY: 0 }))
// no input (ex.: espaço): player.getComponent(CharacterBodyComponent)!.jump()
// SEM raízes (new CharacterPhysicsSystem()) → sem colisão, só o piso groundY.
```

Props (UPBGE): `stepHeight` (degrau que sobe andando), `jumpForce` (vel. do pulo),
`fallSpeedMax` (queda máx.), `maxJumps` (nº de pulos antes de tocar o chão),
`groundY` (piso plano de fallback se não houver geometria embaixo).

**Teletransporte (SPEC-0720):** o passo de cada quadro é varrido contra as paredes a partir da posição do quadro
anterior (SPEC-0648), e só um salto acima de 8 m escapa disso. Ao pôr o personagem em outro lugar (renascer, entrar num
interior, ponto preso de cutscene), escreva no transform e chame `body.teleported()`: no próximo tick a posição vale
inteira, mesmo com parede entre os dois pontos.

```ts
t.x = spawn.x; t.y = spawn.y; t.z = spawn.z
body.velocityY = 0
body.teleported()
```

**Decoração que nunca colide (SPEC-0308):** marque a raiz com
`obj.userData.cortexNoCollide = true` — a subárvore sai do chão/parede do Character e
da câmera de 3ª pessoa e não ganha árvore BVH (memória/carga). Malha com `raycast`
desligado (`mesh.raycast = () => {}`, função sem parâmetros) também não ganha BVH;
embrulho `function (ray, out) { … }` que repassa ao padrão mantém. Escondida (`visible = false`)
sem o marcador ainda ganha BVH na carga (pra não pesar quando reaparece).

**Data-driven (preferido — fica editável no Inspector):** marque o nó com
`character` no `level.json` (ou troque o **Tipo de corpo → Character** no Inspector).
O `buildScene` cria o `CharacterBodyComponent` e **registra sozinho** o
`CharacterPhysicsSystem` **com colisão real** (raízes da cena) — o personagem cai e
pousa na geometria. Passe `physicsPaused: () => game.editorActive` pro personagem
não cair durante a edição. O `groundY` (piso de fallback) é **`0` por padrão**:
```jsonc
{ "type": "model", "id": "hero", "url": "assets/Knight.glb",
  "character": { "radius": 0.4, "height": 1.8, "jumpForce": 9, "maxJumps": 1 } }
```
```ts
await buildScene(game.scene, defs, { world: game.world, physicsPaused: () => game.editorActive })
// pular no espaço: game.world.query(CharacterBodyComponent)[0]?.getComponent(CharacterBodyComponent)!.jump()
```
Assim o usuário vê/edita/remove o Character pelo Inspector. Evite cravar
`CharacterBodyComponent` só no código (some do Inspector — ver a regra de física acima).

## Física dinâmica de verdade (Rapier — corpos que caem/empurram/empilham)

Pra física **dinâmica estilo Unity** (gravidade real, colisão, empilhar, empurrar)
o engine integra o **Rapier** (motor WASM). É **carregado sob demanda** — só baixa
quando o jogo usa física (TDR-0002). Exports: `RapierPhysics`, `RapierPhysicsSystem`,
`RapierBodyComponent`.

- **`RapierPhysics.create(gravity?)`** — `async` (inicializa o WASM). Faça no boot.
- **`RapierPhysicsSystem(physics)`** — dá `step` (passo fixo) e **escreve o `Object3D`**
  (posição + rotação) a partir da simulação: **o Rapier é o dono do transform**
  desses objetos. **NÃO** ponha a mesma entidade no `Object3DSyncSystem` (briga).
- **`RapierBodyComponent`** — declara o corpo: `bodyType` (`'dynamic'` cai/é empurrado,
  `'fixed'` imóvel = chão/parede, `'kinematic'` você move), `shape`
  (`{ kind: 'auto' }` = caixa do bounds do mesh, ou `box`/`ball`/`capsule`),
  `restitution`/`friction`/`isSensor` (trigger). **Atenção: é `bodyType`, não `type`**
  (o ECS usa `type` como chave). O **handle** do corpo fica em `.body` (`PhysicsBody`,
  `null` até o 1º tick criar).
- **`PhysicsBody`** (o `.body` do componente) — controla o corpo dinâmico em gameplay
  **sem furar pro Rapier interno**: `applyImpulse({x,y,z})` (chutar/empurrar),
  `applyTorqueImpulse`, `setLinvel`/`linvel()`, `setAngvel`/`angvel()`,
  `setTranslation`/`setRotation` (teleporte), `wakeUp()`, e `reset(pos?, rot?)` (zera
  velocidades + opcionalmente teleporta — recolocar a bola no centro). `translation()`/
  `rotation()` leem a pose. Pegue via `entity.getComponent(RapierBodyComponent)!.body`.

```ts
// chutar a bola na direção dir (Vec3 normalizado) com força `power`:
const ball = ballEntity.getComponent(RapierBodyComponent)!.body
ball?.applyImpulse({ x: dir.x * power, y: 0, z: dir.z * power })
// recolocar no centro do campo (sem sair voando com a velocidade antiga):
ball?.reset({ x: 0, y: 0.5, z: 0 })
```

**Pause no editor (importante!):** marque `system.pauseWhen = () => game.editorActive`
— senão a física **simula em modo de edição (F2)** e os corpos caem enquanto o
usuário edita a cena. Só deve simular no Play (igual à Unity), como os outros
sistemas de gameplay.

```ts
import { RapierPhysics, RapierPhysicsSystem, RapierBodyComponent, Object3DComponent } from 'cortex-game-engine'

const physics = await RapierPhysics.create({ x: 0, y: -9.81, z: 0 }) // lazy-load do rapier.js
const physicsSystem = new RapierPhysicsSystem(physics)
physicsSystem.pauseWhen = () => game.editorActive // NÃO simular no editor
game.world.addSystem(physicsSystem)

// chão fixo
const floor = game.world.createEntity()
floor.addComponent(new Object3DComponent(floorMesh))
floor.addComponent(new RapierBodyComponent({ bodyType: 'fixed', shape: { kind: 'auto' } }))

// caixa que cai e empilha
const box = game.world.createEntity()
box.addComponent(new Object3DComponent(boxMesh)) // boxMesh.position define onde nasce
box.addComponent(new RapierBodyComponent({ bodyType: 'dynamic', shape: { kind: 'auto' } }))
```

**Data-driven (preferido — sem código no main.ts):** marque o nó com `rapierBody`
no `level.json`. O `buildScene` cria o corpo, **registra o sistema sozinho** (lazy
WASM) e respeita `physicsPaused` (pause no editor). Não precisa criar a malha/corpo
à mão:
```jsonc
// chão fixo + caixa que cai
{ "type": "primitive", "shape": "box", "id": "chao", "size": [20,1,20],
  "transform": { "position": [0,-0.5,0] }, "rapierBody": { "bodyType": "fixed", "shape": { "kind": "auto" } } },
{ "type": "primitive", "shape": "box", "id": "caixa", "size": 1,
  "transform": { "position": [0,8,0] }, "rapierBody": { "bodyType": "dynamic", "shape": { "kind": "auto" } } }
```
```ts
await buildScene(game.scene, defs, { world: game.world, physicsPaused: () => game.editorActive })
```
Prefira isso a montar o Rapier em código — assim a física é DADO da cena e fica
**editável no Inspector**: seção **Física** → **Tipo de corpo → "Rígido (Rapier)"**,
com um sub-seletor Dinâmico/Fixo/Cinemático. Marcar/editar persiste no overlay
(`data.physics[id] = { type: 'rigid', rapier: { bodyType } }`) e o `buildScene`
reaplica. **Objetos criados em código (não-nós) não persistem** essa autoria — pra
ser editável no F2, o corpo precisa ser um **nó** (`rapierBody` no JSON acima).

Quando usar **Rapier** vs o resto: Rapier = corpos dinâmicos 3D (caixas, barris,
ragdoll, empilhar/empurrar). Pro **player/NPC** que anda no chão, o
`CharacterBodyComponent` (cápsula + pulo + chão por raycast, acima) ainda é o caminho
simples; a migração do player pro CharacterController do Rapier vem depois (TDR-0002).
Autoria data-driven do Rapier (nó na cena + Inspector) ainda **não** existe — por ora
o Rapier é montado em código (`main.ts`).

### Chão estático: terreno como grade de alturas — SPEC-0759 / ADR-0760

- **`RapierPhysics.addTerrainFromObject(obj)`** — o chão de um terreno: cada nó de `Terrain` sem giro vira
  **grade de alturas** (`HeightField` do parry, sem vértices, índice nem BVH do trimesh) e o resto das malhas
  (estrada, props) segue **trimesh**, como no `addTrimeshFromObject`. Com um Rapier sem o
  `ColliderDesc.heightfield` (shim do Studio ou host anterior à SPEC-0759, no export), leva tudo como trimesh.
- **`RapierPhysics.addHeightfield(grid)`** — adiciona uma `TerrainHeightfieldGrid` como corpo fixo, na translação da grade.
- **`terrainHeightfield(mesh)`** — a `TerrainHeightfieldGrid` de um nó de `Terrain` (com a `matrixWorld` em dia), ou `null`
  quando a grade não reproduz o trimesh (não é terreno, tem giro, escala não positiva, morph ou o `position` fora de
  `(res+1)²` vértices). As alturas são o Y do atributo (com o corte das estradas).
- **`TerrainHeightfieldGrid`** — `{ rows, cols, heights, scale, translation }`: `rows` células em Z, `cols` em X, `heights`
  com `(rows+1)·(cols+1)` alturas em column-major (`heights[j + i·(rows+1)]`, i em X e j em Z), `scale` do parry
  (largura em X, multiplicador da altura, profundidade em Z) e `translation` = centro da grade em mundo.

```ts
import { RapierPhysics, terrainHeightfield } from 'cortex-game-engine'

const physics = await RapierPhysics.create()
physics.addTerrainFromObject(terrainRoot) // grade no Terrain, trimesh na estrada
// ou à mão, para um nó só:
const grid = terrainHeightfield(terrainMesh)
if (grid) physics.addHeightfield(grid)
```

## Veículos: carro de simulação e frota arcade (kart / corrida) — ADR-0256 / SPEC-0259

Dois modos. **Simulação** (um carro, suspensão de verdade, capota): `setupVehicle`
ou `VehicleControlSystem`. O `setupVehicle(game, carObj, state, cfg)` devolve
`{ vehicle, physics, rig, speedo, options, engineSound }`. O `physics` é o mundo do
carro: corpos postos nele com `physics.addBody(...)` colidem com o carro (ex.: um
carro cinemático da IA). Não avance esse mundo de novo, porque o sistema já o
avança (SPEC-0300). **Arcade** (kart, Mario Kart, Asphalt; vários carros):
a frota abaixo. Não misture os dois no mesmo `RapierPhysics`.

| Símbolo | O que é |
|---|---|
| `physics.createVehicle(spec)` → `Vehicle` | Carro raycast do Rapier. `.setEngineForce/.setBrake/.setSteering`, `.forwardSpeed()`, `.lateralSpeed()`, `.body` (corpo do chassi), `.reset(pos?, rot?)`, `.wheelFilterGroups` (grupos que as rodas enxergam — ex.: carro em respawn fantasma). |
| `GroundAdhesion(physics, vehicle, opts?)` | **Feel arcade**: cola altura/pitch/roll no chão sob as rodas e cancela a gravidade ao longo da pista (subida e descida respondem igual ao acelerador). Solta na borda, em parede (`minNormalY`) e em salto maior que `snapDistance`. `.grounded`, `.groundNormal`. |
| `ArcadeVehicleComponent(vehicle, adhesion?)` | Um carro da frota (junto de `Object3DComponent` com a malha). `.poseOwner = 'external'` (SPEC-0687) tira o carro do sistema (sem controlador, sem ler o corpo, sem escrever a malha): para trilho cinemático que já escreve a própria malha. Volte para `'physics'` ao devolver o corpo à simulação. |
| `VehicleArcadeSystem(physics)` | Avança o mundo UMA vez por passo para todos os carros e escreve a pose na malha. Prioridade 8. |
| `VehicleLean(node, { maxLean?, leanRate?, gravity? })` | **Inclinação visual** de moto/scooter/ATV (SPEC-0735, ADR-0734): gira um nó FILHO da malha em torno do +Z local, pela guinada do corpo (`−atan(v·ω/g)`); o corpo do Rapier fica de pé. Frota: `arcadeComponent.lean = new VehicleLean(node)`. Jogador: `VehicleControlSystem` com `{ lean: { object: 'Body' } }`. `.angle`. |
| `VehicleControlSystem` (estado) | Cada roda de `wheelObjects` gira com o próprio `radius` (SPEC-0735). Getters `.throttleLevel`, `.braking`, `.reversing` do quadro (luz de freio, de ré, som do motor). |
| `physics.advance(dt, antesDeCadaPasso?)` | Passo semi-fixo (≤ 1/60): a física anda o tempo do relógio a qualquer fps, até `physics.maxStepsPerFrame` passos (default 3 = 50 ms, ADR-0672); acima disso o excedente é descartado. |
| `Route` (`sampleRoute`, `nearestRoutePoint`, `projectOnRoute`, `routeSeparation`, `crossesGate`, `sectorProgress`, `routeCurvature`, `routeFrame`) | **Progresso em rota fechada** (pontos no sentido de percurso): quem está na frente e por quantos metros, passou pela chegada, ponto a N metros, curvatura à frente (IA). Puro — volta, posição e regras são do jogo. `nearestRoutePoint(pos, rota, semente)` com a semente do frame anterior é O(1). |

**Pilotos só escrevem forças.** O jogador (input) e a IA (um `ScriptBehavior`)
chamam `setEngineForce/setBrake/setSteering`; o passo é do sistema. A IA de
corrida, itens, volta e respawn são do JOGO.

```ts
const physics = await RapierPhysics.create();
game.world.addSystem(new VehicleArcadeSystem(physics));

for (const spawn of grid) {
  const vehicle = physics.createVehicle({ position: spawn, chassisHalfExtents, wheels });
  game.world.createEntity()
    .addComponent(new Object3DComponent(carMesh.clone()))
    .addComponent(new ArcadeVehicleComponent(vehicle, new GroundAdhesion(physics, vehicle)));
}

// Carro do jogador: input + câmera, SEM avançar o mundo (a frota avança).
game.world.addSystem(new VehicleControlSystem(physics, playerVehicle, playerMesh,
  game.camera, game.gamepad, game.input, { stepPhysics: false }));
```

⚠️ Ao gerar carro com IA: rodas e chassi com a **origem do .glb** coerente com
`chassisOffset`; muitos materiais por peça viram draw calls (ver o orçamento de
perf do kart-racer — cada carro extra custou ~0,4 ms).

## Piloto no veículo: assento, animação por estado e pose — ADR-0274 / SPEC-0275

Personagem GLB sentado no kart, animado pela direção. **Sem IK em runtime**: mãos
no volante e pés nos pedais vêm **baked em cada clipe** (Blender); a engine só
carrega, toca e faz crossfade, e a pose procedural é ajuste fino por cima.

| Símbolo | O que é |
|---|---|
| `setupVehicleDriver(world, { vehicle, driver, clips, seatName?, seat?, animator?, pose?, pauseWhen? })` | **Uma chamada**: valida a convenção, lança se o assento faltar, cria a entidade com os 3 componentes sobre um `params` compartilhado e registra o sistema. Devolve `{ entity, params, report, seat, animator, pose }`. |
| `VehicleDriveParams` / `createDriveParams()` | `speed` (m/s), `steer` (−1 esq..+1 dir), `throttle`, `brake` (0..1), `drift` (−1..1). O jogo escreve todo frame. |
| `VehicleSeatAttachmentComponent(vehicle, seatName, driver, { offset, rotation, scale })` | Parenteia no anchor; offset/rotação/escala reaplicados todo frame (ao vivo). Anchor ausente → `.error` com os nomes existentes. `attachToSeat(...)` lança. |
| `VehicleAnimatorComponent(root, clips, { clipMap, crossFade, thresholds, params })` | `AnimationMixer` próprio. Estados `VEHICLE_ANIM_STATES`: `idle`, `accelerate`, `brake`, `steer_left/right`, `drift_left/right`, `victory`. `.forcedState` força um; `.state`, `.activeClip`. Crossfade por peso (troca no meio do fade é contínua). |
| `ProceduralDriverPoseComponent(root, params, { limits, bones, speedRef, smoothing })` | Rotação aditiva pequena em `Spine`/`Chest`/`Head` depois do mixer: corpo inclina na curva/aceleração/freio, cabeça olha a curva. `limits` = ângulo máximo (rad). Bone ausente → `.missingBones`, sem quebrar. |
| `VehicleDriverSystem(pauseWhen?)` | Por entidade: assento → mixer → pose. Prioridade 55. |
| `validateVehicleAssets({ vehicle, driver, clips })` / `formatVehicleAssetReport(r)` | Relatório `found`/`missing`/`available` de anchors, bones e clipes. |

**Convenção de nomes (busca exata):** kart — `assento`, `volante`,
`roda_frente_esquerda`, `roda_frente_direita`, `roda_traseira_esquerda`,
`roda_traseira_direita`; piloto (Bones) — `Head`, `Spine`, `Chest`, `LeftHand`,
`RightHand`, `LeftFoot`, `RightFoot`; clipes — os 8 estados. Piloto virado para
**+Z** (padrão glTF).

```ts
const kart = await loader.loadGLTF('assets/kart.glb');
const piloto = await loader.loadGLTF('assets/piloto.glb');
game.scene.add(kart.scene);
const driver = setupVehicleDriver(game.world, {
  vehicle: kart.scene, driver: piloto.scene, clips: piloto.animations,
  seat: { offset: { x: 0, y: 0.05, z: 0 } },
  pauseWhen: () => game.editorActive || game.gameplayPaused,
});
game.onUpdate(() => {
  driver.params.speed = vehicle.forwardSpeed();
  driver.params.steer = steerInput;          // −1..1
  driver.params.throttle = throttleInput;    // 0..1
  driver.params.brake = brakeInput;
  driver.params.drift = drifting ? Math.sign(steerInput) : 0;
});
// na chegada: driver.animator.forcedState = 'victory';
```

Cena de validação: `yarn dev:vehicle-driver` (teclas 1–8 forçam estado, C câmera
lateral; `?vehicle=/kart.glb&driver=/piloto.glb` com GLBs em
`examples/vehicle-driver/public/`).

## Material / shader por objeto (material)

Atribui um "shader" (material do Three) a um objeto pela propriedade `material` do nó
(SPEC-0058) — como na Unity. Presets: `standard` (PBR original do `.glb`), `unlit`
(textura × cor **sem luz**, look fullbright/vívido — porta o `Supyrb/Unlit/Texture`;
knobs: `cull`/`depthWrite`/`depthTest`/`opacity`/`alphaTest`, `textured` (default
`true`; `false` = cor **CHAPADA** ignorando o `map` do GLB — some com a textura e
pinta com `color` puro; essencial quando o asset embute um **atlas de paleta**, aí
`color` sozinho só multiplica o swatch e não troca o matiz), e `outline`/
`outlineColor` opcionais — "unlit toon": cor chapada + borda de silhueta), `toon`
(cel-shading em bandas + `outline` opcional).

```jsonc
// personagem com look unlit/fullbright (cores chapadas, sem sombra/AO no corpo):
{ "type": "model", "id": "hero", "url": "assets/Knight.glb",
  "material": { "type": "unlit", "color": "#ffffff" } }

// item com atlas de paleta → cor sólida escolhida (ignora o swatch do texture):
{ "type": "model", "id": "coin", "url": "assets/coin.glb",
  "material": { "type": "unlit", "color": "#ffd83a", "textured": false } }

// look toon/cel (3 bandas de luz + contorno preto fino):
{ "type": "model", "id": "boss", "url": "assets/Boss.glb",
  "material": { "type": "toon", "gradientSteps": 3, "outline": 0.03 } }

// acabamento cel limpo: dois tons amplos e uma transição suave curta (SPEC-0194):
{ "type": "model", "id": "car-p4j8w2", "url": "assets/car.glb",
  "material": { "type": "toon", "shading": "cel", "preserveGloss": true, "outline": 0.012 } }
```
```ts
// imperativo (troca não-destrutiva; standard/clearMaterial restaura o original):
import { applyMaterial, clearMaterial, getMaterialType } from 'cortex-game-engine'
applyMaterial(obj, { type: 'unlit', color: 0xffffff })
clearMaterial(obj) // volta ao material original
```

**Ajuste PBR (opt-in, SPEC-0781):** `standard` com campos dosa o PBR do material original
(`MeshStandardMaterial`/Physical; os outros ficam intactos). `roughness`, `metalness` e
`normalScale` multiplicam o original (os dois primeiros limitados a [0, 1]).
`envMapIntensity`, `aoMapIntensity` e `anisotropy` são valores. Sem campos, nada muda.
No Inspector, ficam na seção Shader (vazio = original).

```jsonc
// por objeto: metal mais polido e relevo mais forte
{ "type": "model", "id": "car", "url": "assets/car.glb",
  "material": { "type": "standard", "roughness": 0.6, "normalScale": 1.5, "anisotropy": 8 } }
// padrão da cena (topo do level.json): vale pros nós model sem material próprio
{ "version": 1, "materialDefaults": { "normalScale": 1.4, "anisotropy": 4 }, "nodes": [ ... ] }
```
```ts
import { withMaterialDefaults } from 'cortex-game-engine'
// resolve o materialDefaults ANTES do build (o nó e o overlay vencem)
scene = await buildScene(game.scene, withMaterialDefaults([level] as unknown as SceneDefinition[]), { overlay, ... })
```
No export nativo, `envMapIntensity` ajustado manda o objeto para o caminho do three (recusa
`standard:envMapIntensity`). Os outros campos são desenhados pelo renderer nativo.

`unlit` preserva o `map` (textura de cor) do material original e desliga a luz/tonemap
(use `textured: false` pra descartar o `map` e usar `color` chapado).
`castShadow` segue valendo (a sombra projetada não depende do material). Limites (S1):
contorno toon não acompanha skinning; GLSL custom e o dropdown no inspector vêm depois.

## Atmosfera / mood (o que mais deixa a cena BONITA)

Posicionar bem tira a cena de "quebrada"; **atmosfera** tira de "ok" pra "bonita".
Combine, e calibre pra casar com a referência:

- **Luz** — `setupOutdoorLighting(game.renderer, game.scene, { sky, sunColor, sunIntensity, exposure })`
  (sol+sombras+tone mapping). Mood quente (golden hour) = `sunColor` alaranjado +
  exposição menor; meio-dia = sol branco forte.
- **Névoa** — `game.scene.getThreeScene().fog = new Fog(cor, near, far)` (a cor da
  névoa = cor do céu dá profundidade; afasta o horizonte). Para **isentar** um
  objeto dela, `fog: false` no nó (ou `setFog(obj, false)`) — ver abaixo.
- **Céu/ambiente realista** — `Skybox.fromHDRI(game.scene, 'assets/sky.hdr', { environmentIntensity })`
  (ilumina a cena com o HDRI — muda tudo numa cena realista). No export nativo o environment manda a cena
  inteira para o three em JS; `{ nativeApproximation: true }` (opt-in, SPEC-0786) desenha uma aproximação no
  renderer próprio (difuso SH L1 no hemisfério + especular borrado) — bem mais rápido, sem o reflexo nítido.
- **Céu desenhado (nuvens)** — no JSON: `"outdoorLighting": { ..., "skybox": "assets/sky/ceu-tropical.png" }`
  (panorama equiretangular 2:1 PNG/JPG/KTX2; só fundo, a luz segue o céu da cena;
  `"skyboxLighting": true` para ele também iluminar). Projeto novo já vem com
  `assets/sky/ceu-tropical.png`. Em código: `Skybox.fromPanorama(game.scene, await loadTexture(url, false))`.
- **Pós-processamento** — `PostFX` ligado via `game.setPostFX(...)` (bloom dá o
  "glow" cartoon, vignette foca o olhar, tone mapping/exposição fecham o look):

```ts
import { Game, Fog, Color, setupOutdoorLighting, PostFX, ACESFilmicToneMapping } from 'cortex-game-engine'

const game = new Game({ canvas })
const three = game.scene.getThreeScene()
const SKY = 0x9fd6ee
three.background = new Color(SKY)
three.fog = new Fog(SKY, 60, 220)
setupOutdoorLighting(game.renderer, game.scene, { sky: SKY, exposure: 0.95 })

// Atmosfera: bloom suave + vignette + ACES. Com o Game, ligue via setPostFX —
// o Game passa a renderizar o JOGO pelo PostFX (no editor volta pro render cru).
const fx = new PostFX(game.renderer, game.scene, game.camera, {
  bloom: { strength: 0.6 }, vignette: true, fxaa: true,
  toneMapping: ACESFilmicToneMapping, exposure: 1.05,
})
game.setPostFX(fx)
// runtime: fx.bloom?.strength.value = 0.9
game.start()
```

Cartoon (suas referências de ilhas): saturação alta, bloom suave, sombras macias,
céu/água saturados. Realista: HDRI + exposição calibrada + bloom discreto.

### Partículas (fagulha, poeira, fumaça, clarão) — ADR-0168 / SPEC-0169

Duas formas, mesmo vocabulário. **Cenário** (braseiro que solta fagulha, névoa de
uma fenda) é DADO da cena — nó `particles`, editável no Inspector:

```jsonc
{ "type": "particles", "id": "brasa", "place": { "x": 4, "y": 2, "z": 0 },
  "rate": 24, "direction": [0, 1, 0], "spread": 0.5, "speed": [1, 2.5],
  "life": [0.6, 1.2], "size": [0.1, 0.22], "gravity": -1.5,
  "color": "#ffcf6a", "blending": "additive" }
```

Campo ausente vale o padrão: `rate` e `place` já bastam para emitir (SPEC-0829).

**Evento** (pouso, coleta, chegada) é código — quem dispara é o script:

```ts
import { spawnParticles, ParticleEmitter } from 'cortex-game-engine'

// Efeito pontual: solta uma leva e para (loop: false é o default aqui).
const fx = spawnParticles(game.scene.getThreeScene(), {
  position: [x, y, z], burst: 40, speed: [2, 5], spread: Math.PI, // esfera
  life: [0.4, 0.9], size: [0.1, 0.25], gravity: -6, color: '#ffd66a',
})
// no loop do jogo:
fx.update(dt, game.camera)
if (!fx.active && fx.alive === 0) fx.dispose()
```

Nó da cena é atualizado pelo `SceneHandle.update` — não precisa fazer nada.
Emissor criado à mão, você atualiza (uma linha no loop).

Receitas rápidas: **fagulha** = `additive`, `gravity` negativo pequeno, `spin`;
**fumaça** = `blending: 'normal'`, `size` grande, `speed` baixa, `drag` alto;
**explosão** = `burst` alto + `spread: Math.PI` (esfera) + `loop: false`;
**poeira de pouso** = `direction: [0,1,0]`, `spread: 1.4`, vida curta.

Duas limitações (ADR-0168): a cor é do EMISSOR (não por partícula — o fade é por
escala; gradiente = dois emissores sobrepostos) e a partícula acompanha o
emissor (sem rastro de emissor móvel). Sem `texture`, sai um disco suave gerado
por código.

## 2D / Pixel art (sprite, spritesheet, tilemap)

Pra jogo **pixel 2D**: câmera **ortográfica** + sprites com **nearest filter**. A
física 2D (`setupPlatformer`, `Collider2DComponent`, etc.) e o editor funcionam
igual. Símbolos: `createSprite`, `pixelate`, `Spritesheet`, `createAnimatedSprite`,
`SpriteAnimationComponent`/`System`, `buildTilemap`, `NearestFilter`.

- **Câmera ortográfica:** `new Game({ canvas, projection: 'orthographic',
  pixelsPerUnit: 16 })` — `pixelsPerUnit` = px de tela por unidade de mundo (zoom).
- **Sprite:** `createSprite(tex, { pixelsPerUnit })` → quad unlit, transparente,
  nearest. Textura: `loadTexture(url, { pixelated: true })`.
- **Animação:** `new Spritesheet(tex, { frameWidth, frameHeight })` +
  `createAnimatedSprite(sheet, { idle:{frames:[0,1],fps:4}, run:{frames:[2,3,4,5],
  fps:12} }, { pixelsPerUnit, initial:'idle' })` → `{ sprite, animation }`. Bote
  `Object3DComponent(sprite)` + `animation` numa entidade; registre
  `SpriteAnimationSystem`. Troque com `animation.play('run')`.
- **Tilemap:** `buildTilemap({ tileset, tileWidth, tileHeight, tileSize, data })` →
  `{ mesh, addColliders }`. `data[linha][coluna]` = índice do tile (`<0` = vazio).
  `map.addColliders(world)` cria o chão sólido (mescla runs horizontais).

```ts
const game = new Game({ canvas, projection: 'orthographic', pixelsPerUnit: 16 })
setupPlatformer(game, { camera: { distance: 8 } })
const tiles = await new AssetLoader().loadTexture('tiles.png', { pixelated: true })
const map = buildTilemap({ tileset: tiles, tileWidth: 16, tileHeight: 16, data: level })
game.scene.add(map.mesh); map.addColliders(game.world)
game.start()
```

## Cena persistida em JSON + IO

`SceneFile`, `SceneLoader`, `SceneFileWriter`, `HttpSceneFileWriter`,
`TauriSceneFileWriter`, `autoDetectSceneFileWriter`.

### Save assinado (anti-adulteração) — `encodeSignedSave` / `decodeSignedSave` (ADR-0107)

Embrulha o texto do save num token opaco assinado (HMAC-SHA256) + ofuscado, pra
o jogador não editar o progresso no bloco de notas. JS puro (roda no host
nativo). Detecta adulteração: token mexido → `decodeSignedSave` devolve `null`.
Limite honesto: a chave fica embutida (sobe a barra pra cheat casual; não é
segurança de servidor). Use por cima do `localStorage`:

```ts
import { encodeSignedSave, decodeSignedSave } from 'cortex-game-engine'
const SECRET = 'meu-jogo/save/v1/…' // chave DESTE jogo (bump o sufixo = reset dos saves)

// salvar
localStorage.setItem('save', encodeSignedSave(JSON.stringify(dados), SECRET))
// carregar (null = ausente / adulterado / formato legado → comece limpo)
const raw = localStorage.getItem('save')
const json = raw ? decodeSignedSave(raw, SECRET) : null
const dados = json ? JSON.parse(json) : novoSave()
```

---

## Pós-processamento (WebGPU)

O engine é WebGPU-only, então **não** existe `EffectComposer` (esse é WebGL). Use:

- **`PostFX`** — caminho recomendado. Consolida pipeline + efeitos:
  ```ts
  import { PostFX, ACESFilmicToneMapping } from 'cortex-game-engine'
  const postfx = new PostFX(renderer, scene, camera, {
    bloom: { strength: 0.9 }, vignette: true, fxaa: true,
    toneMapping: ACESFilmicToneMapping, exposure: 1.1,
  })
  // no loop, no lugar de renderer.render(...):
  postfx.render()
  // runtime: postfx.bloom?.strength.value = 1.2
  ```
- **Blocos crus** (pipeline à mão): `RenderPipeline` (e o alias deprecado
  `PostProcessing`), `pass`, `mrt`, `output`, `renderOutput`, `bloom`, `fxaa`.
- **Tone mapping** (constantes): `NoToneMapping`, `LinearToneMapping`,
  `ReinhardToneMapping`, `CineonToneMapping`, `ACESFilmicToneMapping`,
  `AgXToneMapping`, `NeutralToneMapping`.

### Efeitos de profundidade: AO, neblina de altura, névoa do horizonte, raios de sol/lua, desfoque, gotas na lente, chuva — ADR-0789 / SPEC-0790 a 0793, SPEC-0815, SPEC-0826, SPEC-0842, SPEC-0844

**PostFX: efeitos de profundidade (opt-in, ADR-0789).** Desligados sem o campo; navegador (TSL) e host nativo (C++) com paridade aproximada.
- `ao?: AOConfig`: oclusão de ambiente pela profundidade, em meia resolução. `{ intensity = 1, radius = 1 (m), samples = 8 }` (host: até 16).
- `heightFog?: HeightFogConfig`: neblina de altura com dispersão do sol/lua. `{ color = 0xb0b8c0, density = 0.02, baseHeight = 0, falloff = 0.1, scatterColor, scatter = 0 (g, até 0,95), maxOpacity = 1, source? }`.
- `horizonFog?: HorizonFogConfig`: névoa no pé do céu (SPEC-0815). Só nos pixels de céu, puxa o céu perto do horizonte para `color` (passe a da `scene.fog`), cheio no horizonte e sumindo até `height` graus. `{ color = 0xb0b8c0, height = 8 (0..90; 0 desliga) }`. Fecha a linha reta entre o fim da névoa linear e o céu, vista do alto.
- `sunShafts?: SunShaftsConfig`: raios de sol/lua em tela. `{ source (DirectionalLight, obrigatório), intensity = 1, decay = 0.95, weight = 0.4, samples = 32 (host: até 64), color = branco, maxLuminance = 0 }`. `maxLuminance` é o teto da luminância HDR do céu na máscara (0 = sem teto): com céu HDRI de dia, use de 2 a 8 para o sol não lavar a tela (SPEC-0803). A `source` também dá a direção da dispersão da neblina quando ela não tem a própria.
- `depthOfField?: DepthOfFieldConfig`: desfoque de profundidade (SPEC-0826), nítido em `focusDistance` e desfocado na frente e no fundo. `{ focusDistance = 10 (m), focusRange = 0 (m de faixa toda nítida), blur = 0.01 (raio no infinito, fração da altura da tela), maxBlur = 0.02 (teto, até 0.05) }`. Mesma conta no Studio e no export. Em 2.5D, use a distância da câmera ao plano de jogo. Transparente recebe o desfoque do que está atrás dele.
- `lensDrops?: boolean`: gotas de água na lente (SPEC-0842), cada uma mostrando a cena entortada e de cabeça para baixo. O jogo diz onde estão, por quadro: `setLensDrops([{ x, y, radius, seed, tail }])` (`x`/`y` de 0 a 1 a partir do canto de cima à esquerda, `radius` em fração da altura da tela, `tail` = cauda da gota que escorre, em raios, 1 = redonda, até `MAX_LENS_DROPS` = 16; `[]` limpa). A UI não entorta.
- `rain?: RainConfig`: chuva em fios finos (SPEC-0844), depois do desfoque e cortada pela profundidade. `{ amount = 1, zones (até 16 `{ from, to, amount }` no X do mundo), backDistance, backAmount, cover (guarda-chuva), color, opacity = 0.6, speed = 8, length = 0.3, width = 0.0014, slant = 0, near = 1.2, far = 12 }`. O jogo anda o relógio: `setRain({ time })` por quadro. Para câmera que anda sem girar muito (2.5D).
- Ao vivo: `setAO(partial)`, `setHeightFog(partial)`, `setHorizonFog(partial)`, `setSunShafts(partial)`, `setDepthOfField(partial)` (intensidade, densidade ou `blur` 0 desliga sem recompilar) e `setExposure(v)` (vale também sem efeito de profundidade).
- `Renderer.renderSceneHDRFrame(scene, camera, withDepth)` → `{ color, depth }` (uso interno do pós nativo).
Receita:
```ts
const sun = new THREE.DirectionalLight(0xfff1d0, 3);
const fx = new PostFX(renderer, scene, camera, {
  bloom: true,
  ao: { intensity: 0.8, radius: 1.5 },
  heightFog: { density: 0.03, baseHeight: 0, falloff: 0.15, scatter: 0.6, scatterColor: 0xffd8a0 },
  sunShafts: { source: sun, intensity: 0.8 },
  depthOfField: { focusDistance: 2.6, focusRange: 0.7, blur: 0.03, maxBlur: 0.03 }, // miniatura
});
// por quadro / ciclo do dia:
fx.setHeightFog({ density: isNight ? 0.05 : 0.02 });
fx.setExposure(isNight ? 0.6 : 1.0);
```
Sem esses campos, o grafo do navegador, a RT HDR e a chamada do host são exatamente os de antes (Port Hollow intacto).

## Shader próprio com TSL (`TSL`, `MeshLambertNodeMaterial`)

O jogo não importa `three` (uma segunda cópia quebra o estado do TSL). O engine
re-exporta o namespace inteiro como **`TSL`** e os node materials
**`MeshLambertNodeMaterial`** / **`MeshBasicNodeMaterial`** (SPEC-0342):

```ts
import { MeshLambertNodeMaterial, TSL } from 'cortex-game-engine'
const { attribute, positionLocal, vec3 } = TSL
const m = new MeshLambertNodeMaterial()
m.positionNode = positionLocal.add(vec3(0, attribute('lift', 'float'), 0)) // ex.: atributo próprio
```

`positionNode` substitui a posição local (o three ainda aplica a matriz do objeto);
`colorNode`/`normalNode` (normal em espaço de vista) e `alphaTest` funcionam como
no three. Atributo `InstancedBufferAttribute` numa `InstancedBufferGeometry` vira
atributo por instância. No export nativo o WGSL passa pelo naga: valide o PIXEL
(captura), não só a compilação — há armadilhas conhecidas (vertex color branco no
`MeshStandardMaterial`). Exemplo real: lote de personagens do DDD 61 (ADR-0131 do jogo).

### Ligar o renderer nativo no export do jogo (`GameOptions.nativeRenderer`) — ADR-0605

`new Game({ canvas, nativeRenderer: true })` faz o export desenhar a cena 3D com o renderer próprio do engine
(liga `?nativeRenderer` e `?nativePrecompile` por padrão). A query ainda manda: `?nativeRenderer=0` volta ao
`three`. Sem efeito no Studio (sempre `three`). Objeto que o renderer próprio não cobre cai no `three` sozinho.

### WGSL do jogo no renderer nativo do export (`registerNativeMaterial`, `shaderTime`) — SPEC-0565

Com `?nativeRenderer=1` o export desenha os materiais com WGSL próprio do engine; um
material TSL que os modelos fixos não cobrem é recusado e fica com o `three`. Para levá-lo
ao renderer nativo, o jogo marca o material e registra o WGSL equivalente (um
`NativeModelDef`, o mesmo contrato dos modelos fixos):

```ts
import { MeshBasicNodeMaterial, TSL, registerNativeMaterial, shaderTime, type NativeModelDef } from 'cortex-game-engine'
const { positionLocal, sin, vec3 } = TSL
const sea = new MeshBasicNodeMaterial()
sea.positionNode = positionLocal.add(vec3(0, sin(positionLocal.x.add(shaderTime)), 0)) // lado three
sea.userData.nativeMaterial = 'sea'
const seaModel: NativeModelDef = {
  name: 'sea', paramFloats: 4,
  attributeTypes: { foam: 'f32' },            // atributos próprios da geometria (instanciados ou não)
  variant: () => [], attributes: () => ['position', 'foam'],
  wgsl: () => `/* vs(vin : VIn) -> … com nativeLocal(vin), nativeModel(vin), view.time; fs */`,
  writeParams: (m, out) => out.fill(0), textures: () => [],
}
registerNativeMaterial('sea', seaModel)
```

- No `vs`, monte a posição como o `three`: `nativeLocal(vin)` já traz instância e skinning;
  `(view.view * nativeModel(vin)) * local`, depois `view.projection`.
- **`view.time`** = **`shaderTime`** (relógio do jogo, pausa com ele e congela no
  `?parityFreeze`). Use `shaderTime` no TSL, **não** o `time` do TSL, senão os dois lados
  divergem.
- `DataTexture` float de dados por instância: devolva-a em `textures()` e leia com
  `textureLoad(tex, vec2<i32>(i32(vin.instance), 0), 0)` (grupo 2, binding `2 + 2·i`).
- O jogo responde pela paridade TSL × WGSL: valide na galeria/`?parityFreeze`. Exemplo
  provado: `wgsl-wave` em `native/fixtures/material-gallery/main.ts`.

## Skybox / HDRI

```ts
import { Skybox } from 'cortex-game-engine'
await Skybox.fromHDRI(scene, 'assets/sky.hdr', { backgroundBlurriness: 0.3, environmentIntensity: 1 })
```
Avançado: `RGBELoader`, `EquirectangularReflectionMapping`.

### Isentar um objeto da névoa (`fog: false`, SPEC-0145)

A `fog` é global e tinge tudo pela distância — inclusive o que está longe **de
propósito**: um planeta, uma montanha, um marco de horizonte. Sob névoa forte
esses marcos convergem todos pro mesmo tom e o fundo vira uma mancha só.
`fog: false` no nó devolve a cor própria da peça sem abrir mão da profundidade
no resto da cena.

```jsonc
// nó da cena — o percurso recebe névoa, o planeta de fundo não
{ "type": "model", "id": "planeta", "url": "planet_01.glb", "fog": false }
```

```ts
import { setFog } from 'cortex-game-engine'
setFog(planet, false) // mesma coisa, à mão
```

> Mudar `fog` de um material é uma *define* de shader, não um uniform: exige
> recompilar. É ajuste de montagem de cena, não de runtime por frame.

### Espaço de cor de textura (`SRGBColorSpace`)

Uma textura carregada pelo `TextureLoader` nasce **sem** espaço de cor definido,
e o three então a trata como já-linear: as cores médias sobem e a imagem sai
**lavada**. Toda textura de COR (skybox, albedo, sprite) precisa de
`SRGBColorSpace`; mapas de DADO (normal, roughness, AO) ficam em
`LinearSRGBColorSpace`.

```ts
import { TextureLoader, EquirectangularReflectionMapping, SRGBColorSpace } from 'cortex-game-engine'

const tex = await new TextureLoader().loadAsync('assets/sky.png')
tex.mapping = EquirectangularReflectionMapping
tex.colorSpace = SRGBColorSpace // sem isto o céu sai lavado
scene.getThreeScene().background = tex
scene.getThreeScene().environment = tex // o céu também ILUMINA (IBL)
```

Constantes: `SRGBColorSpace`, `LinearSRGBColorSpace`, `NoColorSpace`; tipo
`ColorSpace`.

> Aplicar o skybox só em `background` o deixa de papel de parede: sem
> `environment`, nenhum material recebe a cor do céu. E note que o `matte`
> (global ou por nó) crava `envMapIntensity = 0` — com ele ligado, o
> environment não chega aos materiais.

---

## Re-exports de three (use estes, não `import 'three'`)

- **Objetos**: `Mesh`, `InstancedMesh`, `Object3D`, `Group`, `SkinnedMesh`, `Bone`, `Skeleton`.
- **Geometrias**: `BoxGeometry`, `SphereGeometry`, `PlaneGeometry`, `CylinderGeometry`, `ConeGeometry`, `TorusGeometry`, `BufferGeometry`, `InstancedBufferGeometry`.
- **Materiais**: `MeshBasicMaterial`, `MeshStandardMaterial`, `MeshPhongMaterial`, `MeshLambertMaterial`, `LineBasicMaterial`; lados `DoubleSide`/`FrontSide`/`BackSide`.
- **Luzes**: `AmbientLight`, `DirectionalLight`, `PointLight`, `SpotLight`, `HemisphereLight`.
- **Atmosfera**: `Fog`, `FogExp2` (névoa — set em `scene.getThreeScene().fog`; some objetos no horizonte → mundo "infinito").
- **Math**: `Color`, `Vector2`, `Vector3`, `Quaternion`, `Euler`, `Matrix3`, `Matrix4`, `MathUtils`, `Box3`, `Sphere`, `Frustum`, `Plane`, `Ray`, `Raycaster`.
- **Animação**: `AnimationMixer`, `AnimationClip`, `AnimationAction`, `Clock`.
- **Instancing**: `InstancedBufferAttribute`, `BufferAttribute`, `Float32BufferAttribute`, `DynamicDrawUsage`/`StaticDrawUsage`/`StreamDrawUsage`.
- **Áudio**: `Audio`, `PositionalAudio`, `AudioListener`.
- **Addons**: `TransformControls`, `OrbitControls`, `clone` (de SkeletonUtils — **use `clone(model)` em vez de `model.clone(true)` para SkinnedMesh**).

> Se faltar algo do three que não está aqui, avise o usuário e sugira adicionar
> o re-export em `src/index-runtime.ts` — não importe `'three'` direto no projeto.

## AI (só no IDE, não vai pro projeto)

`ScriptGenerator`, `BlenderModelGenerator` — ferramentas de autoria Node-only,
fora do bundle do projeto.

---

## Receitas

### Criar uma entity com mesh
```ts
import { World, Scene, Mesh, BoxGeometry, MeshStandardMaterial,
         TransformComponent, Object3DComponent } from 'cortex-game-engine'

const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0xff0000 }))
scene.add(mesh)
const e = world.createEntity()
e.addComponent(new TransformComponent(0, 1, 0))
e.addComponent(new Object3DComponent(mesh))
```

### Carregar um modelo (GLTF, com skin)
```ts
import { AssetLoader, clone } from 'cortex-game-engine'
const gltf = await new AssetLoader().loadGLTF('assets/hero.glb')
const inst = clone(gltf.scene)   // clone seguro p/ SkinnedMesh
scene.add(inst)
```

### Modelos sob demanda com orçamento (`AssetResidency`) — SPEC-0753 / ADR-0754
```ts
import { AssetResidency, clone } from 'cortex-game-engine'
const skins = new AssetResidency({
  budgetBytes: 512 * 2 ** 20,                 // teto de DESCARTE (bytes estimados de textura + geometria)
  onEvict: (url) => templates.delete(url),    // largue o que o jogo derivou do GLTF
})
await skins.hold('mission-3', urlsDaMissao)   // carrega e segura o elenco da missão
const gltf = skins.get(url)!                  // síncrono: o residente (ou undefined)
const npc = clone(gltf.scene); skins.acquire(url)   // um clone vivo = um acquire
// ... o NPC saiu:
scene.remove(npc); skins.unref(url)
skins.unhold('mission-3')                     // descartável, NÃO solto: sai só quando faltar espaço
// fora do elenco seguro (o de gangue que aparece a qualquer hora): o acquire vai NO pedido
const loose = await skins.request(gangUrl, { acquire: true })   // já contado; desfeito se a carga falhar
```
- O clone compartilha geometria/material/textura com o GLTF: **todo clone vivo tem `acquire`**, senão o descarte
  pode soltar o modelo de um boneco à mostra; esquecer o `unref` prende o modelo até o fim.
- O pedido nunca falha por falta de espaço (`stats.overBudget` conta as vezes em que tudo estava em uso); o `trim()`
  roda no fim de cada `request`, não por quadro. `release(url)` solta na hora uma URL sem uso.
- Sem `hold`, pedir para usar é `request(url, { acquire: true })`: um `acquire` depois do `await` perde a corrida
  para outra carga que chega na mesma rodada (no host nativo o `fetch` é síncrono) e solta o GLTF recém-chegado.
- O `loader` da residência é exclusivo dela, e o `onEvict` não chama a residência.

### Imagens soltas em KTX2 no export (`cookTextures`, `cookedTextureUrl`) — SPEC-0755 / ADR-0756
PNG/JPG carregados por URL sobem para a GPU em RGBA8 cru. O jogo lista no `cortex.json` os que o export deve cozer
para KTX2 (BC7 no host, 4× menos VRAM, mesmas dimensões):
```json
"cookTextures": [
  { "files": "assets/vehicles/paint/*.png", "flipY": false },
  { "files": "assets/sky/Sunny_Day.png" },
  { "files": ["assets/fx/**/*.png"], "exclude": "assets/fx/debug/*", "srgb": false, "replace": false }
]
```
- `files`/`exclude`: glob relativo à pasta do jogo (`*` numa pasta, `**` em subpastas), sem diferenciar maiúsculas; só
  `.png`, `.jpg` e `.jpeg` entram; a primeira entrada que casa vence, e a que não casa nada avisa no log do export.
- `srgb` (padrão `true`): cor; `false` para dado linear (normal, gradiente). `flipY` (padrão `true`, como o PNG do `loadTexture`): a imagem que o
  jogo usa com `tex.flipY = true` sai com as linhas viradas (a comprimida ignora o flipY). `replace` (padrão `true`):
  o original sai do pak; `false` para quem também lê o PNG na CPU (canvas, heightmap).
- O cook grava `<arquivo>.ktx2` ao lado e o manifesto `assets/cooked-textures.json` (`COOKED_TEXTURES_MANIFEST_URL`).
  Fonte fora dos blocos 4×4 ou que falha fica com o original, com aviso.
- O `loadTexture(url, pixelated)` público troca sozinho no host: devolve a `CompressedTexture` BC7 (cache pela URL
  original, `pixelated` valendo, `flipY = false`) e solta os dados da CPU depois do primeiro upload. Depois disso, um `needsUpdate` é ignorado (com aviso no `debug`; a
  GPU segue com a textura) e um `clone()` avisa que a cópia sobe vazia: quem clona fica fora da lista (a folha de sprite do
  `createAnimatedSprite`, que clona a cada sprite, e a textura de estrada do `RoadBuild`). No navegador nada muda (o PNG).
- Quem carrega por outro caminho pergunta antes (assíncrono; lê o manifesto uma vez):
```ts
import { cookedTextureUrl, loadKtx2, AssetLoader } from 'cortex-game-engine'
const ktx2 = await cookedTextureUrl('assets/sky/Sunny_Day.png') // string no host com o cozido; senão null
const tex = ktx2 ? await loadKtx2(ktx2) : await new AssetLoader().loadTexture('assets/sky/Sunny_Day.png')
```
- `releaseKtx2TexturesAfterUpload(textures)`: o `releaseKtx2DataAfterUpload(root)` para uma lista de texturas.

### Sistema ECS
```ts
import { System, TransformComponent } from 'cortex-game-engine'
import { VelocityComponent } from '../components/VelocityComponent'

export class MoveSystem extends System {
  static override requiredComponents = [TransformComponent, VelocityComponent]
  override update(entities, dt) {
    for (const e of entities) {
      const t = e.getComponent(TransformComponent)!
      const v = e.getComponent(VelocityComponent)!
      t.x += v.x * dt
    }
  }
}
// world.addSystem(new MoveSystem())
```

### Input no loop
```ts
import { InputManager } from 'cortex-game-engine'
const input = new InputManager(); input.attach(document.body)
// no update: if (input.isKeyDown('ArrowRight')) t.x += speed * dt
```
