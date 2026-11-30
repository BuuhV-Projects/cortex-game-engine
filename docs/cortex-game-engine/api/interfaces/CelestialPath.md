[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / CelestialPath

# Interface: CelestialPath

Defined in: src/scene/timeOfDayCurve.ts:58

Trajetória do sol e da lua no céu.

## Properties

### azimuth

> **azimuth**: `number`

Defined in: src/scene/timeOfDayCurve.ts:65

Giro da trajetória em torno de +Y (rad). Com 0 o sol nasce em +X e se põe em −X.

***

### tilt

> **tilt**: `number`

Defined in: src/scene/timeOfDayCurve.ts:63

Inclinação do plano da trajetória (rad): com 0 o sol passa a pino ao meio-dia; com `tilt` ele culmina
a `90° − tilt` de elevação, puxado para +Z. Padrão [DEFAULT\_CELESTIAL\_PATH](../variables/DEFAULT_CELESTIAL_PATH.md).
