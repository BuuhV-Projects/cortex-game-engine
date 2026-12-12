[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / profileOffset

# Function: profileOffset()

> **profileOffset**(`e`, `profile`): `number`

Defined in: [src/road/RoadGrade.ts:43](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L43)

Desnível (≤ 0 quando o perfil desce) do perfil transversal a `e` m além da borda da pista (SPEC-0780):
acostamento caindo `slope` por metro até `width` e valeta cosseno com fundo `depth` no centro `offset`.

## Parameters

### e

`number`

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

## Returns

`number`
