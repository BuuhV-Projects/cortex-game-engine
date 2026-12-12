[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDayCurve

# Interface: TimeOfDayCurve

Defined in: [src/scene/timeOfDayCurve.ts:97](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L97)

Curva compilada: keyframes ordenados e cores já em sRGB 0–1.

## Methods

### sample()

> **sample**(`hour`, `out?`): [`TimeOfDaySample`](TimeOfDaySample.md)

Defined in: [src/scene/timeOfDayCurve.ts:99](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L99)

Amostra a hora (qualquer número: volta pela meia-noite). Escreve em `out` se dado.

#### Parameters

##### hour

`number`

##### out?

[`TimeOfDaySample`](TimeOfDaySample.md)

#### Returns

[`TimeOfDaySample`](TimeOfDaySample.md)
