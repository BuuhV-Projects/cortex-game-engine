[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDaySample

# Interface: TimeOfDaySample

Defined in: src/scene/timeOfDayCurve.ts:69

Valores do horário num instante — o que o aplicador escreve na cena. Cores em sRGB 0–1.

## Properties

### ambientScale

> **ambientScale**: `number`

Defined in: src/scene/timeOfDayCurve.ts:83

Fator sobre o ambiente do jogo (1 = como o jogo criou).

***

### backgroundIntensity

> **backgroundIntensity**: `number`

Defined in: src/scene/timeOfDayCurve.ts:89

***

### body

> **body**: `"sun"` \| `"moon"`

Defined in: src/scene/timeOfDayCurve.ts:73

Astro que a luz direcional representa agora.

***

### environmentIntensity

> **environmentIntensity**: `number`

Defined in: src/scene/timeOfDayCurve.ts:88

***

### exposure

> **exposure**: `number`

Defined in: src/scene/timeOfDayCurve.ts:87

***

### fogColor

> **fogColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: src/scene/timeOfDayCurve.ts:84

***

### fogFar

> **fogFar**: `number`

Defined in: src/scene/timeOfDayCurve.ts:86

***

### fogNear

> **fogNear**: `number`

Defined in: src/scene/timeOfDayCurve.ts:85

***

### groundColor

> **groundColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: src/scene/timeOfDayCurve.ts:80

***

### heightFogColor

> **heightFogColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: src/scene/timeOfDayCurve.ts:90

***

### heightFogDensity

> **heightFogDensity**: `number`

Defined in: src/scene/timeOfDayCurve.ts:91

***

### hemisphereIntensity

> **hemisphereIntensity**: `number`

Defined in: src/scene/timeOfDayCurve.ts:81

***

### hour

> **hour**: `number`

Defined in: src/scene/timeOfDayCurve.ts:71

Hora normalizada em [0, 24).

***

### lightColor

> **lightColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: src/scene/timeOfDayCurve.ts:76

***

### lightDirection

> **lightDirection**: [`TimeOfDayVec3`](../type-aliases/TimeOfDayVec3.md)

Defined in: src/scene/timeOfDayCurve.ts:75

Direção unitária do alvo para o astro (a luz fica em `alvo + direção · distância`).

***

### lightIntensity

> **lightIntensity**: `number`

Defined in: src/scene/timeOfDayCurve.ts:78

Intensidade já com o apagamento no horizonte.

***

### shaftsIntensity

> **shaftsIntensity**: `number`

Defined in: src/scene/timeOfDayCurve.ts:93

Intensidade dos raios, também apagada no horizonte (a origem pula junto com a luz).

***

### skyColor

> **skyColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: src/scene/timeOfDayCurve.ts:79
