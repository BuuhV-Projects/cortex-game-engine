[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TerrainHeightfieldGrid

# Interface: TerrainHeightfieldGrid

Defined in: [src/physics/terrainHeightfield.ts:9](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L9)

Grade pronta para o `ColliderDesc.heightfield(rows, cols, heights, scale)` do rapier3d-compat.

## Properties

### cols

> **cols**: `number`

Defined in: [src/physics/terrainHeightfield.ts:13](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L13)

Células em X (colunas da matriz do parry).

***

### heights

> **heights**: `Float32Array`

Defined in: [src/physics/terrainHeightfield.ts:15](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L15)

`(rows+1)·(cols+1)` alturas em column-major: `heights[j + i·(rows+1)]` é o vértice (i em X, j em Z).

***

### rows

> **rows**: `number`

Defined in: [src/physics/terrainHeightfield.ts:11](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L11)

Células em Z (linhas da matriz do parry).

***

### scale

> **scale**: `object`

Defined in: [src/physics/terrainHeightfield.ts:17](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L17)

Escala do parry: largura em X, multiplicador da altura e profundidade em Z.

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`

***

### translation

> **translation**: `object`

Defined in: [src/physics/terrainHeightfield.ts:19](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L19)

Centro da grade em mundo (a translação do nó).

#### x

> **x**: `number`

#### y

> **y**: `number`

#### z

> **z**: `number`
