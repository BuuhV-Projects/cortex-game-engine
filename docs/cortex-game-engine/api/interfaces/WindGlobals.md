[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WindGlobals

# Interface: WindGlobals

Defined in: [src/render/native/WindGlobals.ts:11](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/WindGlobals.ts#L11)

Globais do vento. A direção é no plano XZ (espaço da malha) e é normalizada.

## Properties

### direction

> **direction**: readonly \[`number`, `number`\]

Defined in: [src/render/native/WindGlobals.ts:12](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/WindGlobals.ts#L12)

***

### frequency

> **frequency**: `number`

Defined in: [src/render/native/WindGlobals.ts:14](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/WindGlobals.ts#L14)

Radianos por segundo da onda principal.

***

### gust

> **gust**: `number`

Defined in: [src/render/native/WindGlobals.ts:16](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/WindGlobals.ts#L16)

Peso da rajada (onda mais rápida por cima), em `[0, MAX_WIND_GUST]`.
