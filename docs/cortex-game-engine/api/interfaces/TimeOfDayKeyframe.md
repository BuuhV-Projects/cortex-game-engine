[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDayKeyframe

# Interface: TimeOfDayKeyframe

Defined in: [src/scene/timeOfDayCurve.ts:19](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L19)

Um ponto da tabela do dia. Cores em `0xRRGGBB` (sRGB, como no resto da engine); a hora em [0, 24).
Os campos de pós são opcionais: sem eles valem densidade 0, cor da neblina linear e raios 0.

## Properties

### ambientScale?

> `optional` **ambientScale?**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:36](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L36)

Fator sobre o ambiente que o jogo criou (o `ambient` do `setupOutdoorLighting`; no host nativo, o
preenchimento somado ao hemisfério): 1 = como o jogo criou, 0 = apagado. Padrão: 1.

***

### backgroundIntensity

> **backgroundIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:48](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L48)

`scene.backgroundIntensity`.

***

### environmentIntensity

> **environmentIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:46](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L46)

`scene.environmentIntensity`.

***

### exposure

> **exposure**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:44](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L44)

Exposição do tone mapping.

***

### fogColor

> **fogColor**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:38](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L38)

Cor da neblina linear (`scene.fog`).

***

### fogFar

> **fogFar**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:42](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L42)

Fim da neblina linear (m).

***

### fogNear

> **fogNear**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:40](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L40)

Início da neblina linear (m).

***

### groundColor

> **groundColor**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:29](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L29)

Cor do chão (base do hemisfério).

***

### heightFogColor?

> `optional` **heightFogColor?**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:50](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L50)

Cor da neblina de altura do `PostFX` (SPEC-0792). Padrão: `fogColor`.

***

### heightFogDensity?

> `optional` **heightFogDensity?**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:52](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L52)

Densidade da neblina de altura do `PostFX`. Padrão: 0.

***

### hemisphereIntensity

> **hemisphereIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:31](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L31)

Intensidade do hemisfério.

***

### hour

> **hour**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:21](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L21)

Hora do keyframe, em [0, 24).

***

### lightColor

> **lightColor**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:23](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L23)

Cor da luz direcional (sol ou lua, conforme a hora).

***

### lightIntensity

> **lightIntensity**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:25](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L25)

Intensidade da luz antes do apagamento no horizonte.

***

### shaftsIntensity?

> `optional` **shaftsIntensity?**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:54](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L54)

Intensidade dos raios de sol/lua do `PostFX` (SPEC-0793). Padrão: 0.

***

### skyColor

> **skyColor**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:27](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L27)

Cor do céu (topo do hemisfério).
