[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / setWindGlobals

# Function: setWindGlobals()

> **setWindGlobals**(`globals`): `void`

Defined in: [src/render/native/WindGlobals.ts:65](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/WindGlobals.ts#L65)

Troca as globais do vento (o que faltar fica como está).

## Parameters

### globals

`Partial`\<[`WindGlobals`](../interfaces/WindGlobals.md)\>

## Returns

`void`

## Example

```ts
setWindGlobals({ direction: [1, 0.3], frequency: 1.6, gust: 0.5 });
```
