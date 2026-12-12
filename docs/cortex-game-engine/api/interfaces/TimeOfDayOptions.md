[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDayOptions

# Interface: TimeOfDayOptions

Defined in: [src/scene/TimeOfDay.ts:65](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L65)

Opções de [TimeOfDay](../classes/TimeOfDay.md).

## Properties

### keyframes?

> `optional` **keyframes?**: readonly [`TimeOfDayKeyframe`](TimeOfDayKeyframe.md)[]

Defined in: [src/scene/TimeOfDay.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L75)

Tabela do dia. Padrão `DEFAULT_TIME_OF_DAY_KEYFRAMES`.

***

### lighting

> **lighting**: `object`

Defined in: [src/scene/TimeOfDay.ts:67](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L67)

As luzes do jogo — o retorno do `setupOutdoorLighting` serve. O hemisfério é opcional.

#### ambient?

> `optional` **ambient?**: `AmbientLight` \| `null`

#### hemisphere?

> `optional` **hemisphere?**: `HemisphereLight` \| `null`

#### sun

> **sun**: `DirectionalLight`

***

### mode?

> `optional` **mode?**: [`TimeOfDayMode`](../type-aliases/TimeOfDayMode.md)

Defined in: [src/scene/TimeOfDay.ts:79](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L79)

Hora travada ou ciclo. Padrão: ciclo de [DEFAULT\_TIME\_OF\_DAY\_CYCLE\_SECONDS](../variables/DEFAULT_TIME_OF_DAY_CYCLE_SECONDS.md) s.

***

### path?

> `optional` **path?**: `Readonly`\<[`CelestialPath`](CelestialPath.md)\>

Defined in: [src/scene/TimeOfDay.ts:77](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L77)

Trajetória do sol/lua. Padrão `DEFAULT_CELESTIAL_PATH`.

***

### postfx?

> `optional` **postfx?**: [`TimeOfDayPostFX`](TimeOfDayPostFX.md) \| `null`

Defined in: [src/scene/TimeOfDay.ts:73](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L73)

Pós-processamento opcional: exposição, neblina de altura e raios.

***

### renderer

> **renderer**: [`Renderer`](../classes/Renderer.md)

Defined in: [src/scene/TimeOfDay.ts:71](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L71)

O renderer (exposição do three quando não há `postfx` nem tone mapping do host).

***

### scene

> **scene**: [`Scene`](../classes/Scene.md)

Defined in: [src/scene/TimeOfDay.ts:69](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L69)

A cena (neblina e intensidades de environment/fundo).
