[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / SceneWalkResult

# Interface: SceneWalkResult

Defined in: src/core/PerfTrace.ts:138

Resultado de uma volta completa do [SceneWalk](../classes/SceneWalk.md).

## Properties

### frames

> **frames**: `number`

Defined in: src/core/PerfTrace.ts:148

Quadros que a volta levou — a idade máxima do dado.

***

### total

> **total**: `number`

Defined in: src/core/PerfTrace.ts:140

Nós da árvore (inclusive os invisíveis — o `updateMatrixWorld` desce neles).

***

### unchanged

> **unchanged**: `number`

Defined in: src/core/PerfTrace.ts:144

Nós com a matriz local igual à da volta anterior.

***

### visible

> **visible**: `number`

Defined in: src/core/PerfTrace.ts:142

Nós com visibilidade efetiva (o `visible` do three é herdado).

***

### visibleNodes

> **visibleNodes**: [`VisibleNode`](VisibleNode.md)[]

Defined in: src/core/PerfTrace.ts:146

Nós de cena no frustum, do mais caro (triângulos) pro menos.
