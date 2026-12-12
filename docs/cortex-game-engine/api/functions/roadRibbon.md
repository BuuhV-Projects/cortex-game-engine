[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / roadRibbon

# Function: roadRibbon()

> **roadRibbon**(`samples`, `width`, `tileMeters?`, `gradeY?`, `lift?`, `uvAcross?`): [`RoadRibbon`](../interfaces/RoadRibbon.md)

Defined in: [src/road/RoadMesh.ts:50](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadMesh.ts#L50)

Gera a fita. `gradeY[i]` (opcional) é o Y da linha `i`; sem ele, usa o Y da amostra.
`lift` soma ao Y (a pista fica um tico acima do platô do terreno).

## Parameters

### samples

readonly [`RoadSample`](../interfaces/RoadSample.md)[]

amostras da spline ([sampleSpline](sampleSpline.md))

### width

`number`

largura total (m)

### tileMeters?

`number` = `ROAD_DEFAULT_TILE_METERS`

metros por repetição da textura no comprimento

### gradeY?

readonly `number`[]

### lift?

`number` = `0`

### uvAcross?

[`RoadUvAcross`](../type-aliases/RoadUvAcross.md) = `'width'`

U de 0 a 1 na largura (default) ou em metros / `tileMeters`

## Returns

[`RoadRibbon`](../interfaces/RoadRibbon.md)

## Example

```ts
const r = roadRibbon(sampleSpline(pts), 8, 8, undefined, grade, 0.05)
```
