[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDaySample

# Interface: TimeOfDaySample

Defined in: [src/scene/timeOfDayCurve.ts:69](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L69)

Valores do horário num instante — o que o aplicador escreve na cena. Cores em sRGB 0–1.

## Properties

### ambientScale

> **ambientScale**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:83](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L83)

Fator sobre o ambiente do jogo (1 = como o jogo criou).

***

### backgroundIntensity

> **backgroundIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:89](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L89)

***

### body

> **body**: `"sun"` \| `"moon"`

Defined in: [src/scene/timeOfDayCurve.ts:73](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L73)

Astro que a luz direcional representa agora.

***

### environmentIntensity

> **environmentIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:88](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L88)

***

### exposure

> **exposure**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:87](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L87)

***

### fogColor

> **fogColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: [src/scene/timeOfDayCurve.ts:84](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L84)

***

### fogFar

> **fogFar**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:86](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L86)

***

### fogNear

> **fogNear**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:85](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L85)

***

### groundColor

> **groundColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: [src/scene/timeOfDayCurve.ts:80](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L80)

***

### heightFogColor

> **heightFogColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: [src/scene/timeOfDayCurve.ts:90](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L90)

***

### heightFogDensity

> **heightFogDensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:91](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L91)

***

### hemisphereIntensity

> **hemisphereIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:81](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L81)

***

### hour

> **hour**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:71](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L71)

Hora normalizada em [0, 24).

***

### lightColor

> **lightColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: [src/scene/timeOfDayCurve.ts:76](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L76)

***

### lightDirection

> **lightDirection**: [`TimeOfDayVec3`](../type-aliases/TimeOfDayVec3.md)

Defined in: [src/scene/timeOfDayCurve.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L75)

Direção unitária do alvo para o astro (a luz fica em `alvo + direção · distância`).

***

### lightIntensity

> **lightIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:78](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L78)

Intensidade já com o apagamento no horizonte.

***

### shaftsIntensity

> **shaftsIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:93](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L93)

Intensidade dos raios, também apagada no horizonte (a origem pula junto com a luz).

***

### skyColor

> **skyColor**: [`TimeOfDayRgb`](../type-aliases/TimeOfDayRgb.md)

Defined in: [src/scene/timeOfDayCurve.ts:79](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L79)
