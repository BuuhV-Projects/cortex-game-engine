[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / MouseMoveEventDetail

# Interface: MouseMoveEventDetail

Defined in: src/core/InputManager.ts:51

Detalhe transportado pelo evento `mouse:move`.

## Properties

### delta

> **delta**: [`MouseDelta`](MouseDelta.md)

Defined in: src/core/InputManager.ts:58

Delta de movimento **desta** ocorrência de `mousemove`
(equivale a `movementX/Y` do evento DOM).

***

### originalEvent

> **originalEvent**: `MouseEvent`

Defined in: src/core/InputManager.ts:60

Evento DOM original.

***

### position

> **position**: [`MousePosition`](MousePosition.md)

Defined in: src/core/InputManager.ts:53

Posição atual do mouse relativa ao elemento.
