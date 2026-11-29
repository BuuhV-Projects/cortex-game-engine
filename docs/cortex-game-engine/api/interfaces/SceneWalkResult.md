[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / SceneWalkResult

# Interface: SceneWalkResult

Defined in: src/core/PerfTrace.ts:137

Resultado de uma volta completa do [SceneWalk](../classes/SceneWalk.md).

## Properties

### frames

> **frames**: `number`

Defined in: src/core/PerfTrace.ts:147

Quadros que a volta levou — a idade máxima do dado.

***

### total

> **total**: `number`

Defined in: src/core/PerfTrace.ts:139

Nós da árvore (inclusive os invisíveis — o `updateMatrixWorld` desce neles).

***

### unchanged

> **unchanged**: `number`

Defined in: src/core/PerfTrace.ts:143

Nós com a matriz local igual à da volta anterior.

***

### visible

> **visible**: `number`

Defined in: src/core/PerfTrace.ts:141

Nós com visibilidade efetiva (o `visible` do three é herdado).

***

### visibleNodes

> **visibleNodes**: [`VisibleNode`](VisibleNode.md)[]

Defined in: src/core/PerfTrace.ts:145

Nós de cena no frustum, do mais caro (triângulos) pro menos.
