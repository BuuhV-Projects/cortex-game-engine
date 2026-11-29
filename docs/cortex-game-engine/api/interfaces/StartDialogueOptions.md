[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / StartDialogueOptions

# Interface: StartDialogueOptions

Defined in: src/dialogue/startDialogue.ts:16

Opções de [startDialogue](../functions/startDialogue.md).

## Extends

- [`DialogueUIOptions`](DialogueUIOptions.md)

## Properties

### accent?

> `optional` **accent?**: `string`

Defined in: src/dialogue/DialogueUI.ts:33

#### Inherited from

[`DialogueUIOptions`](DialogueUIOptions.md).[`accent`](DialogueUIOptions.md#accent)

***

### advanceKeys?

> `optional` **advanceKeys?**: `string`[]

Defined in: src/dialogue/startDialogue.ts:27

Teclas que avançam linhas simples. Default `['e', 'Enter', ' ']`. Escolhas
são por clique (e teclas numéricas `1..9`).

***

### onClue?

> `optional` **onClue?**: (`clueId`) => `void`

Defined in: src/dialogue/startDialogue.ts:20

Recebe pistas concedidas (`give`) — ligue ao sistema de investigação do jogo.

#### Parameters

##### clueId

`string`

#### Returns

`void`

***

### onEnd?

> `optional` **onEnd?**: () => `void`

Defined in: src/dialogue/startDialogue.ts:22

Chamado quando a conversa termina (naturalmente ou via `stop`).

#### Returns

`void`

***

### parent?

> `optional` **parent?**: `HTMLElement`

Defined in: src/dialogue/DialogueUI.ts:32

#### Inherited from

[`DialogueUIOptions`](DialogueUIOptions.md).[`parent`](DialogueUIOptions.md#parent)

***

### story?

> `optional` **story?**: [`StoryState`](../classes/StoryState.md)

Defined in: src/dialogue/startDialogue.ts:18

Estado de história pra `requires`/`set`.

***

### ui?

> `optional` **ui?**: [`UiLayer`](../classes/UiLayer.md)

Defined in: src/dialogue/startDialogue.ts:32

`game.ui` — usa a UI de runtime (ADR-0102): funciona no console e as
escolhas ficam navegáveis por d-pad/A. Sem isso, DOM legado (browser).
