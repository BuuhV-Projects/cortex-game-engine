[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / AutopilotStep

# Interface: AutopilotStep

Defined in: src/input/InputAutopilot.ts:50

One step of a profile: hold these buttons/axes for `s` seconds.

## Properties

### axes?

> `optional` **axes?**: `Record`\<`string`, `number`\>

Defined in: src/input/InputAutopilot.ts:53

***

### buttons?

> `optional` **buttons?**: `string`[]

Defined in: src/input/InputAutopilot.ts:52

***

### driver?

> `optional` **driver?**: `true`

Defined in: src/input/InputAutopilot.ts:58

Closed loop (SPEC-0595): every frame the registered [AutopilotDriver](../type-aliases/AutopilotDriver.md) sets `leftX`
(steer), `RT` (throttle) and `LT` (brake). Without a driver the pad stays neutral.

***

### s

> **s**: `number`

Defined in: src/input/InputAutopilot.ts:51
