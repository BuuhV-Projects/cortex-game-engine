[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / RealisticWater

# Class: RealisticWater

Defined in: [src/scene/RealisticWater.ts:44](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L44)

Oceano realista. Chame [RealisticWater.update](#update) no loop e [RealisticWater.refreshShoreline](#refreshshoreline) depois de
montar o cenário (costa rasa e com espuma).

## Example

```ts
const sea = new RealisticWater(game.scene, { camera: game.camera, waveHeight: 0.45 });
sea.refreshShoreline();
game.onUpdate((dt) => sea.update(dt));
```

## Constructors

### Constructor

> **new RealisticWater**(`scene`, `options?`): `RealisticWater`

Defined in: [src/scene/RealisticWater.ts:55](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L55)

#### Parameters

##### scene

[`Scene`](Scene.md)

##### options?

[`RealisticWaterOptions`](../interfaces/RealisticWaterOptions.md) = `{}`

#### Returns

`RealisticWater`

## Properties

### mesh

> `readonly` **mesh**: `Mesh`

Defined in: [src/scene/RealisticWater.ts:46](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L46)

A malha do oceano, já na cena.

***

### surface

> `readonly` **surface**: [`WaterSurface`](../interfaces/WaterSurface.md)

Defined in: [src/scene/RealisticWater.ts:48](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L48)

O material e as linhas de parâmetro (`rows.*.value` muda ao vivo nos dois alvos).

## Methods

### dispose()

> **dispose**(): `void`

Defined in: [src/scene/RealisticWater.ts:95](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L95)

Remove o oceano e libera geometria e material.

#### Returns

`void`

***

### refreshShoreline()

> **refreshShoreline**(): `void`

Defined in: [src/scene/RealisticWater.ts:90](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L90)

Recalcula a costa (onde o cenário cruza o nível médio): água rasa e espuma. Não acompanha objetos móveis.

#### Returns

`void`

***

### update()

> **update**(`_deltaSeconds?`): `void`

Defined in: [src/scene/RealisticWater.ts:83](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L83)

Acompanha a câmera em passos de célula (as ondas andam pelo relógio do jogo, sem precisar do delta).

#### Parameters

##### \_deltaSeconds?

`number`

#### Returns

`void`
