[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / createWaterSurfaceMaterial

# Function: createWaterSurfaceMaterial()

> **createWaterSurfaceMaterial**(`options?`): [`WaterSurface`](../interfaces/WaterSurface.md)

Defined in: [src/scene/WaterSurfaceMaterial.ts:284](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L284)

Monta a água: `MeshBasicNodeMaterial` transparente com as ondas no vértice e o sombreamento no fragmento.

## Parameters

### options?

[`WaterSurfaceOptions`](../interfaces/WaterSurfaceOptions.md) = `{}`

## Returns

[`WaterSurface`](../interfaces/WaterSurface.md)

## Example

```ts
const { material } = createWaterSurfaceMaterial({ depth: 1.2, flow: true, flowSpeed: 0.8 });
```
