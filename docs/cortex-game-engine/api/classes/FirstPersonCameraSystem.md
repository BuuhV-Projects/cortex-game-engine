[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / FirstPersonCameraSystem

# Class: FirstPersonCameraSystem

Defined in: [src/systems/FirstPersonCameraSystem.ts:86](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L86)

Câmera + controle de **primeira pessoa** (FPS). Mira o único [Entity](Entity.md) com
[TransformComponent](TransformComponent.md) + [CharacterBodyComponent](CharacterBodyComponent.md) (o player cápsula) e:

- **Mouse-look** (com *pointer lock*): mover o mouse gira a visão — yaw em torno
  do Y, pitch em torno do X (clampado). O cursor trava ao **clicar no canvas**.
- **Analógico direito** (com `actions`): gira a visão a `lookSpeed` rad/s, no
  mesmo sentido do mouse, sem precisar de pointer lock (SPEC-0779).
- **Andar** (WASD/setas): no plano XZ relativo a pra onde se olha (frente/trás +
  strafe); escreve a posição e a `rotationY` no transform. A física vertical
  (gravidade/pulo/aterrar no terreno) fica com o [CharacterBodyComponent](CharacterBodyComponent.md) +
  `CharacterPhysicsSystem`.
- **Pular**: Espaço (na borda de pressão) chama `characterBody.jump()`.
- **Câmera**: posicionada na **altura dos olhos** (pés + `eyeHeight`), olhando na
  direção (yaw, pitch). Como a câmera fica DENTRO do corpo, o **mesh do player é
  escondido enquanto joga** (senão a câmera vê o interior da cápsula) e mostrado
  no editor (pra dar pra selecionar/editar o nó).

Roda em `priority = 20` (depois da física, priority 5) pra usar o Y já integrado.
O giro é legível por [yaw](#yaw)/[pitch](#pitch) e gravável por [setLook](#setlook)
(ex.: mira travada no inimigo); o personagem vira junto.

## Example

```ts
// tipicamente via setupFirstPerson(game), mas dá pra montar à mão:
const fps = new FirstPersonCameraSystem(game.camera, game.input, game.canvas, {
  moveSpeed: 6,
  pauseWhen: () => game.editorActive,
})
game.world.addSystem(fps)
```

## Extends

- [`System`](System.md)

## Constructors

### Constructor

> **new FirstPersonCameraSystem**(`camera`, `input`, `canvas`, `options?`): `FirstPersonCameraSystem`

Defined in: [src/systems/FirstPersonCameraSystem.ts:112](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L112)

#### Parameters

##### camera

`PerspectiveCamera`

##### input

[`InputManager`](InputManager.md)

##### canvas

`HTMLElement`

##### options?

[`FirstPersonCameraOptions`](../interfaces/FirstPersonCameraOptions.md) = `{}`

#### Returns

`FirstPersonCameraSystem`

#### Overrides

[`System`](System.md).[`constructor`](System.md#constructor)

## Properties

### keepOnClear

> **keepOnClear**: `boolean` = `false`

Defined in: [src/ecs/System.ts:51](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/ecs/System.ts#L51)

Se `true`, `World.clear()` PRESERVA este sistema (não chama `dispose`
nem remove) ao trocar de cena. Para overlays que sobrevivem à troca de fase
— ex.: os sistemas do editor F2 (câmera livre, seleção, gizmos). Por padrão
`false` (sistema da cena/jogo, é removido no clear).

#### Inherited from

[`System`](System.md).[`keepOnClear`](System.md#keeponclear)

***

### pauseWhen?

> `optional` **pauseWhen?**: () => `boolean`

Defined in: [src/ecs/System.ts:80](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/ecs/System.ts#L80)

Predicado opcional de PAUSA: se definido e retornar `true` num tick, o
`World` pula o `update` deste sistema nesse frame. Usado, por ex., pra pausar
a gameplay (física/input) enquanto o editor está ativo
(`pauseWhen = () => game.editorActive`).

#### Returns

`boolean`

#### Inherited from

[`System`](System.md).[`pauseWhen`](System.md#pausewhen)

***

### priority

> **priority**: `number` = `20`

Defined in: [src/systems/FirstPersonCameraSystem.ts:89](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L89)

Prioridade de execução deste sistema.

O `World` ordena os sistemas por valor crescente antes de iterar no tick.
Sistemas com valores menores executam antes. Padrão: `0`.

#### Overrides

[`System`](System.md).[`priority`](System.md#priority)

***

### profileLabel

> `readonly` **profileLabel**: `"FirstPersonCameraSystem"` = `'FirstPersonCameraSystem'`

Defined in: [src/systems/FirstPersonCameraSystem.ts:87](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L87)

Nome do sistema no perfil por sistema (`World.enableSystemProfile`, SPEC-0236).
Sem ele o perfil usa `constructor.name`, que no bundle minificado vira `fx`,
`DBe`… — por isso todo sistema da engine declara o seu (SPEC-0671).

#### Overrides

[`System`](System.md).[`profileLabel`](System.md#profilelabel)

***

### requiredComponents

> `static` **requiredComponents**: (*typeof* [`TransformComponent`](TransformComponent.md) \| *typeof* [`CharacterBodyComponent`](CharacterBodyComponent.md))[]

Defined in: [src/systems/FirstPersonCameraSystem.ts:88](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L88)

Construtores dos componentes que este sistema requer.

O `World` usa essa lista para filtrar as entidades antes de chamar `update`,
garantindo que apenas entidades com todos os componentes declarados sejam
repassadas ao sistema.

Subclasses devem sobrescrever este campo estático.

#### Example

```ts
static requiredComponents = [TransformComponent, VelocityComponent];
```

#### Overrides

[`System`](System.md).[`requiredComponents`](System.md#requiredcomponents)

## Accessors

### pitch

#### Get Signature

> **get** **pitch**(): `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:168](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L168)

Ângulo vertical (rad). `0` = horizonte; positivo = pra cima.

##### Returns

`number`

***

### sprinting

#### Get Signature

> **get** **sprinting**(): `boolean`

Defined in: [src/systems/FirstPersonCameraSystem.ts:139](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L139)

Está correndo neste quadro (SPEC-0788). Sempre `false` sem `sprintSpeed`.

##### Returns

`boolean`

***

### yaw

#### Get Signature

> **get** **yaw**(): `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:163](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L163)

Ângulo horizontal (rad). `0` = olhando pra −Z; positivo gira pra esquerda.

##### Returns

`number`

## Methods

### dispose()

> **dispose**(): `void`

Defined in: [src/systems/FirstPersonCameraSystem.ts:157](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L157)

Remove o listener de `mousedown` do canvas — chamado pelo [World.clear](World.md#clear)
na troca de fase. Sem isto, a closure retém este system (e a câmera) da fase
anterior a cada troca (SPEC-0152).

#### Returns

`void`

#### Overrides

[`System`](System.md).[`dispose`](System.md#dispose)

***

### setLook()

> **setLook**(`yaw`, `pitch`): `void`

Defined in: [src/systems/FirstPersonCameraSystem.ts:179](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L179)

Define o giro da visão (rad) — ex.: mira travada no inimigo. O pitch é preso
a ~±85°. O personagem vira junto (o movimento e `rotationY` usam o yaw).

#### Parameters

##### yaw

`number`

##### pitch

`number`

#### Returns

`void`

#### Example

```ts
fps.setLook(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)))
```

***

### update()

> **update**(`entities`, `deltaTime`): `void`

Defined in: [src/systems/FirstPersonCameraSystem.ts:184](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L184)

Executa a lógica do sistema para o frame/passo atual.

#### Parameters

##### entities

[`Entity`](Entity.md)[]

Entidades filtradas pelo `World` que possuem todos os
                   componentes declarados em `requiredComponents`. O array é
                   compartilhado com outros sistemas e reaproveitado entre
                   quadros enquanto a estrutura do ECS não muda (ADR-0676):
                   leia, guarde a referência se quiser, mas **não mute**.

##### deltaTime

`number`

Tempo decorrido desde o último tick, em segundos.

#### Returns

`void`

#### Overrides

[`System`](System.md).[`update`](System.md#update)
