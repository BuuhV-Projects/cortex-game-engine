[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / profileEnd

# Function: profileEnd()

> **profileEnd**(`profile`, `minFlat`): `number`

Defined in: [src/road/RoadGrade.ts:63](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L63)

Até onde (m além da borda) o perfil vai antes do talude; sem acostamento, o platô mínimo `minFlat` vale.

## Parameters

### profile

#### ditch?

\{ `depth`: `number`; `offset`: `number`; `width`: `number`; \} = `...`

Valeta de seção cosseno centrada a `offset` m da borda, com `width` m de boca e `depth` m de fundo.

#### ditch.depth

`number` = `...`

#### ditch.offset

`number` = `...`

#### ditch.width

`number` = `...`

#### shoulder?

\{ `slope`: `number`; `width`: `number`; \} = `...`

Acostamento: faixa de `width` m que cai `slope` por metro (substitui o platô mínimo da moldagem).

#### shoulder.slope

`number` = `...`

#### shoulder.width

`number` = `...`

### minFlat

`number`

## Returns

`number`
