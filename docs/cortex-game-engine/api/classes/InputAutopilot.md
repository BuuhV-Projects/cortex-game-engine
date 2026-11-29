[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / InputAutopilot

# Class: InputAutopilot

Defined in: src/input/InputAutopilot.ts:118

## Constructors

### Constructor

> **new InputAutopilot**(`profile`, `profileName?`): `InputAutopilot`

Defined in: src/input/InputAutopilot.ts:136

#### Parameters

##### profile

[`AutopilotProfile`](../interfaces/AutopilotProfile.md)

##### profileName?

`string` = `''`

#### Returns

`InputAutopilot`

## Properties

### cycleS

> `readonly` **cycleS**: `number`

Defined in: src/input/InputAutopilot.ts:120

Seconds of one full loop of the profile.

***

### profileName

> `readonly` **profileName**: `string` = `''`

Defined in: src/input/InputAutopilot.ts:136

## Accessors

### stepIndex

#### Get Signature

> **get** **stepIndex**(): `number`

Defined in: src/input/InputAutopilot.ts:145

Index of the step being played.

##### Returns

`number`

## Methods

### getGamepads()

> **getGamepads**(): readonly (`VirtualPad` \| `null`)[]

Defined in: src/input/InputAutopilot.ts:150

The virtual pad as `navigator.getGamepads()` returns it.

#### Returns

readonly (`VirtualPad` \| `null`)[]

***

### install()

> **install**(`nav?`): () => `void`

Defined in: src/input/InputAutopilot.ts:172

Replaces `navigator.getGamepads` with the virtual pad (real pads hidden).
Returns the function that puts the original back.

#### Parameters

##### nav?

###### getGamepads?

() => `unknown`

#### Returns

() => `void`

***

### step()

> **step**(`dt`): `void`

Defined in: src/input/InputAutopilot.ts:155

Advances the script by `dt` seconds of game clock.

#### Parameters

##### dt

`number`

#### Returns

`void`
