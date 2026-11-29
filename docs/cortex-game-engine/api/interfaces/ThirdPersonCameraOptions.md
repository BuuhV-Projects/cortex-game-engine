[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / ThirdPersonCameraOptions

# Interface: ThirdPersonCameraOptions

Defined in: src/systems/ThirdPersonCameraSystem.ts:10

Opções do [ThirdPersonCameraSystem](../classes/ThirdPersonCameraSystem.md).

## Properties

### behind?

> `optional` **behind?**: `number`

Defined in: src/systems/ThirdPersonCameraSystem.ts:12

Distância atrás do alvo (no eixo do heading). Default 5.5.

***

### height?

> `optional` **height?**: `number`

Defined in: src/systems/ThirdPersonCameraSystem.ts:14

Altura acima do alvo. Default 2.2.

***

### lookAhead?

> `optional` **lookAhead?**: `number`

Defined in: src/systems/ThirdPersonCameraSystem.ts:16

Distância à frente do alvo pra onde a câmera olha. Default 10.

***

### pauseWhen?

> `optional` **pauseWhen?**: () => `boolean`

Defined in: src/systems/ThirdPersonCameraSystem.ts:20

Quando retorna `true`, o sistema é pulado (ex.: modo editor).

#### Returns

`boolean`

***

### smoothness?

> `optional` **smoothness?**: `number`

Defined in: src/systems/ThirdPersonCameraSystem.ts:18

Fator do lerp exponencial — menor = mais "preguiçosa"/suave. Default 9.
