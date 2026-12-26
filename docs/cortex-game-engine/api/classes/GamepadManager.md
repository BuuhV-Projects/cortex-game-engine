[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / GamepadManager

# Class: GamepadManager

Defined in: [src/core/GamepadManager.ts:92](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L92)

## Extends

- `EventTarget`

## Constructors

### Constructor

> **new GamepadManager**(`options?`): `GamepadManager`

Defined in: [src/core/GamepadManager.ts:103](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L103)

#### Parameters

##### options?

[`GamepadManagerOptions`](../interfaces/GamepadManagerOptions.md) = `{}`

#### Returns

`GamepadManager`

#### Overrides

`EventTarget.constructor`

## Accessors

### deadzone

#### Get Signature

> **get** **deadzone**(): `number`

Defined in: [src/core/GamepadManager.ts:344](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L344)

Limiar de deadzone configurado no construtor.

##### Returns

`number`

## Methods

### dispose()

> **dispose**(): `void`

Defined in: [src/core/GamepadManager.ts:126](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L126)

Remove os listeners de (re)conexão registrados no `window`. Chame ao descartar
o manager (hot-reload/teardown) pra não vazar listeners. No-op fora do browser.

#### Returns

`void`

***

### firstConnectedIndex()

> **firstConnectedIndex**(): `number`

Defined in: [src/core/GamepadManager.ts:305](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L305)

Índice do **primeiro slot com gamepad conectado**, ou `-1` se nenhum. No
Windows é comum o controle real cair no slot 1+ (dispositivo fantasma ocupa
o 0) — sistemas single-player devem ler este slot em vez de fixar o 0.

#### Returns

`number`

***

### getAxis()

> **getAxis**(`gamepadIndex`, `axis`): `number`

Defined in: [src/core/GamepadManager.ts:285](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L285)

Retorna o valor do eixo `axis` do gamepad `gamepadIndex` com deadzone
aplicada (valores no intervalo (-deadzone, +deadzone) viram 0).
Retorna 0 se o gamepad não estiver conectado ou o eixo não existir.

#### Parameters

##### gamepadIndex

`number`

##### axis

`number`

#### Returns

`number`

***

### getButtonValue()

> **getButtonValue**(`gamepadIndex`, `button`): `number`

Defined in: [src/core/GamepadManager.ts:274](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L274)

Retorna o valor **analógico** do botão `button` (0..1). Útil pros gatilhos
LT (6) / RT (7), que no Xbox são analógicos. Retorna 0 se desconectado ou
o botão não existir. (`isButtonDown` continua dando o booleano `pressed`.)

#### Parameters

##### gamepadIndex

`number`

##### button

`number`

#### Returns

`number`

***

### getGamepad()

> **getGamepad**(`index`): [`GamepadState`](../interfaces/GamepadState.md) \| `null`

Defined in: [src/core/GamepadManager.ts:246](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L246)

Retorna uma cópia do estado do gamepad no slot `index`, ou `null` se
nenhum gamepad estiver conectado nesse slot.

#### Parameters

##### index

`number`

Slot do gamepad (0..3).

#### Returns

[`GamepadState`](../interfaces/GamepadState.md) \| `null`

***

### isButtonDown()

> **isButtonDown**(`gamepadIndex`, `button`): `boolean`

Defined in: [src/core/GamepadManager.ts:263](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L263)

Retorna `true` se o botão `button` do gamepad `gamepadIndex` estiver
pressionado. Retorna `false` se o gamepad não estiver conectado.

#### Parameters

##### gamepadIndex

`number`

##### button

`number`

#### Returns

`boolean`

***

### isConnected()

> **isConnected**(`index?`): `boolean`

Defined in: [src/core/GamepadManager.ts:296](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L296)

`true` se há um gamepad conectado no slot `index` (default 0), sem alocar.
Útil pra fazer **fallback teclado/mouse** quando não há controle: leia o gamepad
se `isConnected()`, senão leia o teclado.

#### Parameters

##### index?

`number` = `0`

#### Returns

`boolean`

***

### poll()

> **poll**(): `void`

Defined in: [src/core/GamepadManager.ts:140](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L140)

Lê o estado atual de todos os gamepads do `navigator`, atualiza o
estado interno e emite eventos de transição.

Deve ser chamado uma vez por frame. No-op em ambientes sem
`navigator.getGamepads` (Node.js).

#### Returns

`void`

***

### rumble()

> **rumble**(`index`, `effect`): `boolean`

Defined in: [src/core/GamepadManager.ts:320](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L320)

Vibra o controle do slot `index` (SPEC-0824), igual no navegador e no export nativo. Um pedido novo substitui o
anterior. Sem controle, sem motor ou sem foco na janela, não faz nada.

#### Parameters

##### index

`number`

##### effect

[`GamepadRumble`](../interfaces/GamepadRumble.md)

#### Returns

`boolean`

`true` se o pedido foi entregue ao controle.

#### Example

```ts
game.gamepad.rumble(game.gamepad.firstConnectedIndex(), { strong: 0.8, weak: 0.3, durationMs: 200 });
```

***

### stopRumble()

> **stopRumble**(`index`): `void`

Defined in: [src/core/GamepadManager.ts:336](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/GamepadManager.ts#L336)

Para a vibração do slot `index` na hora. No-op se não há o que parar.

#### Parameters

##### index

`number`

#### Returns

`void`
