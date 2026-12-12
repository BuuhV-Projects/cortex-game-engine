[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / SunShadowSample

# Interface: SunShadowSample

Defined in: [src/core/PerfTrace.ts:170](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L170)

Campo `sunShadow`: redesenhos e devoluções do passe na janela, e a última recusa.

## Properties

### cascades?

> `optional` **cascades?**: [`SunShadowCascadeSample`](SunShadowCascadeSample.md)[]

Defined in: [src/core/PerfTrace.ts:177](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L177)

O último desenho de cada cascata da CSM nativa, na amostra em que algum valor mudou (SPEC-0690).

***

### counts?

> `optional` **counts?**: `string`

Defined in: [src/core/PerfTrace.ts:174](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L174)

***

### csmReceivers?

> `optional` **csmReceivers?**: `number`

Defined in: [src/core/PerfTrace.ts:179](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L179)

Draws nativos que amostraram a CSM na janela (SPEC-0690); ausente com zero.

***

### drawn

> **drawn**: `number`

Defined in: [src/core/PerfTrace.ts:171](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L171)

***

### handedBack

> **handedBack**: `number`

Defined in: [src/core/PerfTrace.ts:172](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L172)

***

### offender?

> `optional` **offender?**: [`ShadowOffender`](ShadowOffender.md)

Defined in: [src/core/PerfTrace.ts:175](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L175)

***

### pendingGeometry?

> `optional` **pendingGeometry?**: `number`

Defined in: [src/core/PerfTrace.ts:181](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L181)

Geometrias de caster ainda sem buffer no registro do passe, no último quadro (ADR-0692); ausente com zero.

***

### reason?

> `optional` **reason?**: `string`

Defined in: [src/core/PerfTrace.ts:173](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PerfTrace.ts#L173)
