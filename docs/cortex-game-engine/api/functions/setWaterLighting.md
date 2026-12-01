[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / setWaterLighting

# Function: setWaterLighting()

> **setWaterLighting**(`options`): `void`

Defined in: src/scene/WaterSurfaceMaterial.ts:168

Muda o sol e o céu que toda água reflete. Chame ao mudar a hora do dia; os campos ausentes ficam como estão.

## Parameters

### options

[`WaterLighting`](../interfaces/WaterLighting.md)

## Returns

`void`

## Example

```ts
setWaterLighting({ sunDirection: [sun.position.x, sun.position.y, sun.position.z], sunColor: 0xffc890 });
```
