[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / FirstPersonCameraOptions

# Interface: FirstPersonCameraOptions

Defined in: [src/systems/FirstPersonCameraSystem.ts:11](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L11)

Opções do [FirstPersonCameraSystem](../classes/FirstPersonCameraSystem.md).

## Properties

### actions?

> `optional` **actions?**: [`InputActions`](../classes/InputActions.md) \| `null`

Defined in: [src/systems/FirstPersonCameraSystem.ts:36](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L36)

**Ações de input remapeáveis** (ADR-0164) — passe `game.actions` pra que
andar e pular sigam os bindings do jogador. Sem isso, valem WASD/setas e
Espaço fixos. `null` força o modo fixo mesmo indo pelo `setupFirstPerson`.

***

### eyeHeight?

> `optional` **eyeHeight?**: `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:15](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L15)

Altura dos olhos acima dos **pés** do personagem. Default `1.6`.

***

### lookSpeed?

> `optional` **lookSpeed?**: `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:23](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L23)

Velocidade do giro pelo **analógico direito** (rad/s com o stick no fundo),
via ações `lookLeft/lookRight/lookUp/lookDown`. Só vale com `actions`.
Default `2.6` (SPEC-0779).

***

### moveSpeed?

> `optional` **moveSpeed?**: `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:13](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L13)

Velocidade de caminhada no plano (unidades/s). Default `6`.

***

### pauseWhen?

> `optional` **pauseWhen?**: () => `boolean`

Defined in: [src/systems/FirstPersonCameraSystem.ts:30](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L30)

Predicado de **pausa** (ex.: `() => game.editorActive`). Quando `true`, o
sistema não move/olha (e **mostra** o mesh do player pra editar). Diferente do
`System.pauseWhen` (que o World usa pra PULAR o update): aqui o update **sempre
roda** pra poder restaurar a visibilidade do corpo ao voltar pro editor.

#### Returns

`boolean`

***

### sensitivity?

> `optional` **sensitivity?**: `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:17](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L17)

Sensibilidade do mouse (rad por pixel de movimento). Default `0.0022`.

***

### sprintSpeed?

> `optional` **sprintSpeed?**: `number`

Defined in: [src/systems/FirstPersonCameraSystem.ts:41](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/systems/FirstPersonCameraSystem.ts#L41)

**Corrida** (SPEC-0788, opt-in): velocidade (unidades/s) enquanto corre. Um toque na ação `sprint` liga a
corrida até o movimento parar; segurar a ação também corre. Só vale com `actions`. Ausente = sem corrida.
