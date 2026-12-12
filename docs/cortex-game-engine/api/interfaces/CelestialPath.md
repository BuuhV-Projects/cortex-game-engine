[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / CelestialPath

# Interface: CelestialPath

Defined in: [src/scene/timeOfDayCurve.ts:58](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L58)

Trajetória do sol e da lua no céu.

## Properties

### azimuth

> **azimuth**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:65](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L65)

Giro da trajetória em torno de +Y (rad). Com 0 o sol nasce em +X e se põe em −X.

***

### tilt

> **tilt**: `number`

Defined in: [src/scene/timeOfDayCurve.ts:63](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/timeOfDayCurve.ts#L63)

Inclinação do plano da trajetória (rad): com 0 o sol passa a pino ao meio-dia; com `tilt` ele culmina
a `90° − tilt` de elevação, puxado para +Z. Padrão [DEFAULT\_CELESTIAL\_PATH](../variables/DEFAULT_CELESTIAL_PATH.md).
