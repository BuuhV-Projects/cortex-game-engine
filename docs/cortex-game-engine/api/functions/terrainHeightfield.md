[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / terrainHeightfield

# Function: terrainHeightfield()

> **terrainHeightfield**(`mesh`): [`TerrainHeightfieldGrid`](../interfaces/TerrainHeightfieldGrid.md) \| `null`

Defined in: [src/physics/terrainHeightfield.ts:51](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/terrainHeightfield.ts#L51)

A grade do nó de `Terrain` `mesh` (com a `matrixWorld` em dia), ou `null` quando ela não reproduz o trimesh: nó que
não é terreno, com giro, escala não positiva, morph ou o atributo `position` fora de `(res+1)²` vértices. As alturas
são o Y do atributo (a altura efetiva, com o corte das estradas).

## Parameters

### mesh

`Mesh`

## Returns

[`TerrainHeightfieldGrid`](../interfaces/TerrainHeightfieldGrid.md) \| `null`
