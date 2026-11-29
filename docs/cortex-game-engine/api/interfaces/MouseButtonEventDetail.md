[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / MouseButtonEventDetail

# Interface: MouseButtonEventDetail

Defined in: src/core/InputManager.ts:41

Detalhe transportado pelos eventos `mouse:down` e `mouse:up`.

## Properties

### button

> **button**: `number`

Defined in: src/core/InputManager.ts:43

Índice do botão: 0 = esquerdo, 1 = meio, 2 = direito.

***

### originalEvent

> **originalEvent**: `MouseEvent`

Defined in: src/core/InputManager.ts:47

Evento DOM original.

***

### position

> **position**: [`MousePosition`](MousePosition.md)

Defined in: src/core/InputManager.ts:45

Posição do mouse no momento do evento, relativa ao elemento.
