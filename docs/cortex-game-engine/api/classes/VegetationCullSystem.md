[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / VegetationCullSystem

# Class: VegetationCullSystem

Defined in: src/systems/VegetationCullSystem.ts:18

**Corte por distância da vegetação** (SPEC-0806, ADR-0805): a cada tick passa a posição de mundo da câmera às
vegetações com corte ligado (campo `cull` do nó `vegetation` ou `Vegetation.setDistanceCull`). Opcional: sem este
sistema a vegetação com corte desenha tudo, como antes. Custo zero quando nenhuma tem corte.

Aceita a câmera ou uma função que a devolve a cada tick: assim o corte segue a câmera que desenha o quadro (a do
editor no F2, a de inspeção numa captura).

## Example

```ts
game.world.addSystem(new VegetationCullSystem(game.camera))
game.world.addSystem(new VegetationCullSystem(() => (game.inspect.active ? game.inspect.camera : game.renderCamera)))
```

## Extends

- [`System`](System.md)

## Constructors

### Constructor

> **new VegetationCullSystem**(`camera`): `VegetationCullSystem`

Defined in: src/systems/VegetationCullSystem.ts:23

#### Parameters

##### camera

`Camera` \| (() => `Camera`)

A câmera de onde se mede a distância, ou uma função que a devolve a cada tick.

#### Returns

`VegetationCullSystem`

#### Overrides

[`System`](System.md).[`constructor`](System.md#constructor)

## Properties

### keepOnClear

> **keepOnClear**: `boolean` = `false`

Defined in: src/ecs/System.ts:51

Se `true`, `World.clear()` PRESERVA este sistema (não chama `dispose`
nem remove) ao trocar de cena. Para overlays que sobrevivem à troca de fase
— ex.: os sistemas do editor F2 (câmera livre, seleção, gizmos). Por padrão
`false` (sistema da cena/jogo, é removido no clear).

#### Inherited from

[`System`](System.md).[`keepOnClear`](System.md#keeponclear)

***

### pauseWhen?

> `optional` **pauseWhen?**: () => `boolean`

Defined in: src/ecs/System.ts:80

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

> **priority**: `number` = `0`

Defined in: src/ecs/System.ts:43

Prioridade de execução deste sistema.

O `World` ordena os sistemas por valor crescente antes de iterar no tick.
Sistemas com valores menores executam antes. Padrão: `0`.

#### Inherited from

[`System`](System.md).[`priority`](System.md#priority)

***

### profileLabel?

> `readonly` `optional` **profileLabel?**: `string`

Defined in: src/ecs/System.ts:58

Nome do sistema no perfil por sistema (`World.enableSystemProfile`, SPEC-0236).
Sem ele o perfil usa `constructor.name`, que no bundle minificado vira `fx`,
`DBe`… — por isso todo sistema da engine declara o seu (SPEC-0671).

#### Inherited from

[`System`](System.md).[`profileLabel`](System.md#profilelabel)

***

### requiredComponents

> `static` **requiredComponents**: `never`[] = `[]`

Defined in: src/systems/VegetationCullSystem.ts:19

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

## Methods

### dispose()

> **dispose**(): `void`

Defined in: src/ecs/System.ts:100

Libera recursos ao remover o sistema — chamado por [World.clear](World.md#clear) (e
pode ser chamado manualmente). No-op por padrão; sobrescreva pra liberar
handles nativos que o GC não coleta sozinho (ex.: o mundo do Rapier em
[RapierPhysicsSystem](RapierPhysicsSystem.md)). Essencial pra trocar de cena/fase sem vazar.

#### Returns

`void`

#### Inherited from

[`System`](System.md).[`dispose`](System.md#dispose)

***

### update()

> **update**(`_entities`, `_deltaTime`): `void`

Defined in: src/systems/VegetationCullSystem.ts:27

Executa a lógica do sistema para o frame/passo atual.

#### Parameters

##### \_entities

[`Entity`](Entity.md)[]

##### \_deltaTime

`number`

#### Returns

`void`

#### Overrides

[`System`](System.md).[`update`](System.md#update)
