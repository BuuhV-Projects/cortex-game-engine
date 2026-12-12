[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / activeProfile

# Function: activeProfile()

> **activeProfile**(`profile`): \{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \} \| `undefined`

Defined in: [src/road/RoadGrade.ts:55](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L55)

O perfil só com as partes que existem (acostamento com largura, valeta com largura e fundo), ou `undefined`.

## Parameters

### profile

\{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \} \| `undefined`

#### Type Literal

\{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \}

##### ditch?

\{ `depth`: `number`; `offset`: `number`; `width`: `number`; \} = `...`

Valeta de seção cosseno centrada a `offset` m da borda, com `width` m de boca e `depth` m de fundo.

##### ditch.depth

`number` = `...`

##### ditch.offset

`number` = `...`

##### ditch.width

`number` = `...`

##### shoulder?

\{ `slope`: `number`; `width`: `number`; \} = `...`

Acostamento: faixa de `width` m que cai `slope` por metro (substitui o platô mínimo da moldagem).

##### shoulder.slope

`number` = `...`

##### shoulder.width

`number` = `...`

***

`undefined`

## Returns

### Type Literal

\{ `ditch?`: \{ `depth`: `number`; `offset`: `number`; `width`: `number`; \}; `shoulder?`: \{ `slope`: `number`; `width`: `number`; \}; \}

#### ditch?

> `optional` **ditch?**: `object`

Valeta de seção cosseno centrada a `offset` m da borda, com `width` m de boca e `depth` m de fundo.

##### ditch.depth

> **depth**: `number`

##### ditch.offset

> **offset**: `number`

##### ditch.width

> **width**: `number`

#### shoulder?

> `optional` **shoulder?**: `object`

Acostamento: faixa de `width` m que cai `slope` por metro (substitui o platô mínimo da moldagem).

##### shoulder.slope

> **slope**: `number`

##### shoulder.width

> **width**: `number`

***

`undefined`
