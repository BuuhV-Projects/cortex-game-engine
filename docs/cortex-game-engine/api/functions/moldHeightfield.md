[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / moldHeightfield

# Function: moldHeightfield()

> **moldHeightfield**(`grid`, `centerline`, `halfWidth`, `taludeWidth`, `profile?`): `Float32Array`

Defined in: [src/road/RoadGrade.ts:176](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/road/RoadGrade.ts#L176)

**Molda o terreno à estrada**: para cada vértice perto do eixo, a altura-alvo é o
greide no **platô** (`halfWidth` + acostamento ≥ 1,5 célula — a borda da pista nunca
cai no talude), um `smoothstep` do greide até a base no **talude**, e a base fora.

Vértice cujo segmento mais próximo é de **ponte** (as duas pontas com `bridge`) só é
cortado (delta ≤ 0): o vale embaixo fica, a encosta acima da pista sai (SPEC-0631 §3c).

Com `profile` (SPEC-0780), além da borda o alvo segue o perfil ([profileOffset](profileOffset.md):
acostamento e valeta) e o talude parte do fim do perfil. Sem `profile` (ou vazio), o delta
é o de antes.

Custo O(segmentos × células perto de cada segmento) + O(vértices): cada segmento só
visita a caixa dele ± alcance.

## Parameters

### grid

[`HeightfieldGrid`](../interfaces/HeightfieldGrid.md)

### centerline

readonly [`GradePoint`](../interfaces/GradePoint.md)[]

### halfWidth

`number`

### taludeWidth

`number`

### profile?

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

`Float32Array`

o **delta** (alvo − base) por vértice; tudo 0 com <2 pontos no eixo.

## Example

```ts
const delta = moldHeightfield(grid, centerline, 4, 6)
terrain.setRoadMolding(delta)
```
