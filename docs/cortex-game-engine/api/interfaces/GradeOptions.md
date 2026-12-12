[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / GradeOptions

# Interface: GradeOptions

Defined in: [src/road/RoadGrade.ts:23](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L23)

Opções do greide suavizado.

## Properties

### maxSlope?

> `optional` **maxSlope?**: `number`

Defined in: [src/road/RoadGrade.ts:25](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L25)

Inclinação máxima (Δy / Δhorizontal). Default [ROAD\_DEFAULT\_MAX\_SLOPE](../variables/ROAD_DEFAULT_MAX_SLOPE.md). `0` = sem limite.

***

### smoothMeters?

> `optional` **smoothMeters?**: `number`

Defined in: [src/road/RoadGrade.ts:27](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L27)

Janela da média móvel em metros. Default [ROAD\_DEFAULT\_SMOOTH\_METERS](../variables/ROAD_DEFAULT_SMOOTH_METERS.md). `0` = sem média.
