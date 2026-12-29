[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / touchWater

# Function: touchWater()

> **touchWater**(`target`, `touch`): `boolean`

Defined in: [src/scene/WaterSurfaceMaterial.ts:272](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L272)

Algo bateu na água: anéis de onda e espuma no ponto (SPEC-0838). `target` é a malha da água, um pai dela ou o material.
Devolve `false` se ali não há água com a opção `touches`.

## Parameters

### target

`Object3D`\<`Object3DEventMap`\> \| `Material`\<`MaterialEventMap`\>

### touch

[`WaterTouch`](../interfaces/WaterTouch.md)

## Returns

`boolean`

## Example

```ts
touchWater(river, { x: rabbit.x, z: 0, size: 0.35, ripple: 0.6, foam: 1 });
```
