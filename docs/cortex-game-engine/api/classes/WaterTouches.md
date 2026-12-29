[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterTouches

# Class: WaterTouches

Defined in: [src/scene/waterTouches.ts:23](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/waterTouches.ts#L23)

Pool fixo dos toques de um material: só escreve nas linhas do shader, nada roda por quadro.

## Constructors

### Constructor

> **new WaterTouches**(): `WaterTouches`

#### Returns

`WaterTouches`

## Properties

### a

> `readonly` **a**: `Vector4`[]

Defined in: [src/scene/waterTouches.ts:25](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/waterTouches.ts#L25)

(x, z, instante, size) de cada toque.

***

### b

> `readonly` **b**: `Vector4`[]

Defined in: [src/scene/waterTouches.ts:27](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/waterTouches.ts#L27)

(ripple, foam, seconds, 0) de cada toque; `seconds` 0 = vaga livre.

## Methods

### add()

> **add**(`touch`): `void`

Defined in: [src/scene/waterTouches.ts:30](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/waterTouches.ts#L30)

#### Parameters

##### touch

[`WaterTouch`](../interfaces/WaterTouch.md)

#### Returns

`void`
