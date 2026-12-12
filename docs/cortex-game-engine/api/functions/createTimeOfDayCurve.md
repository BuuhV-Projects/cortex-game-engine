[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / createTimeOfDayCurve

# Function: createTimeOfDayCurve()

> **createTimeOfDayCurve**(`keyframes?`, `path?`): [`TimeOfDayCurve`](../interfaces/TimeOfDayCurve.md)

Defined in: [src/scene/timeOfDayCurve.ts:277](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L277)

Compila os keyframes numa curva. Interpola suavemente entre o keyframe anterior e o seguinte, dando a volta
da meia-noite (o último keyframe do dia liga no primeiro).

## Parameters

### keyframes?

readonly [`TimeOfDayKeyframe`](../interfaces/TimeOfDayKeyframe.md)[] = `DEFAULT_TIME_OF_DAY_KEYFRAMES`

Ao menos um; a ordem não importa. Padrão [DEFAULT\_TIME\_OF\_DAY\_KEYFRAMES](../variables/DEFAULT_TIME_OF_DAY_KEYFRAMES.md).

### path?

`Readonly`\<[`CelestialPath`](../interfaces/CelestialPath.md)\> = `DEFAULT_CELESTIAL_PATH`

Trajetória do sol/lua. Padrão [DEFAULT\_CELESTIAL\_PATH](../variables/DEFAULT_CELESTIAL_PATH.md).

## Returns

[`TimeOfDayCurve`](../interfaces/TimeOfDayCurve.md)

## Example

```ts
const curve = createTimeOfDayCurve()
const noon = curve.sample(12) // noon.body === 'sun', noon.exposure === 0.95
```
