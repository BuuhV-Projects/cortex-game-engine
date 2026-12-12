[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / releaseWaterMesh

# Function: releaseWaterMesh()

> **releaseWaterMesh**(`mesh`): `void`

Defined in: [src/scene/waterMaterialConfig.ts:77](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/waterMaterialConfig.ts#L77)

A malha deixa de ser água (outro preset no lugar do `realisticWater`): tira a marca, senão ela seguiria fora da fusão
estática e do chão do personagem. Só age se o material que sai é o da água (o `Water` tem a marca por outro motivo).

## Parameters

### mesh

`Mesh`

## Returns

`void`
