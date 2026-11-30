[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / celestialDirection

# Function: celestialDirection()

> **celestialDirection**(`hour`, `path`, `out`): `"sun"` \| `"moon"`

Defined in: src/scene/timeOfDayCurve.ts:245

Direção do astro aceso na hora `hour` (já normalizada). O sol percorre um círculo com fase 0 às
[SUNRISE\_HOUR](../variables/SUNRISE_HOUR.md); a lua é o ponto oposto. Escreve a direção em `out` (a elevação é `out[1]`) e devolve o astro.

## Parameters

### hour

`number`

### path

[`CelestialPath`](../interfaces/CelestialPath.md)

### out

[`TimeOfDayVec3`](../type-aliases/TimeOfDayVec3.md)

## Returns

`"sun"` \| `"moon"`
