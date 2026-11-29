[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / Bounds

# Interface: Bounds

Defined in: src/scene/SceneAssets.ts:37

Caixa delimitadora (axis-aligned) de um objeto em **world space**, com os
limites desempacotados em escalares. Use `maxX`/`minX`/`maxZ`/`minZ` pra
conectar peças pela borda real e `topY` pra empilhar algo no topo.

## Properties

### bottomY

> **bottomY**: `number`

Defined in: src/scene/SceneAssets.ts:53

Base do objeto (= `min.y`).

***

### center

> **center**: `Vector3`

Defined in: src/scene/SceneAssets.ts:45

Centro geométrico.

***

### max

> **max**: `Vector3`

Defined in: src/scene/SceneAssets.ts:41

Canto máximo (x,y,z) em world space.

***

### maxX

> **maxX**: `number`

Defined in: src/scene/SceneAssets.ts:47

***

### maxZ

> **maxZ**: `number`

Defined in: src/scene/SceneAssets.ts:49

***

### min

> **min**: `Vector3`

Defined in: src/scene/SceneAssets.ts:39

Canto mínimo (x,y,z) em world space.

***

### minX

> **minX**: `number`

Defined in: src/scene/SceneAssets.ts:46

***

### minZ

> **minZ**: `number`

Defined in: src/scene/SceneAssets.ts:48

***

### size

> **size**: `Vector3`

Defined in: src/scene/SceneAssets.ts:43

Dimensões reais (largura, altura, profundidade).

***

### topY

> **topY**: `number`

Defined in: src/scene/SceneAssets.ts:51

Topo do objeto (= `max.y`) — apoie outra peça aqui pra empilhar.
