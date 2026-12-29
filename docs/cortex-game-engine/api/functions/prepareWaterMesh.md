[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / prepareWaterMesh

# Function: prepareWaterMesh()

> **prepareWaterMesh**(`mesh`, `config`): `void`

Defined in: [src/scene/waterMaterialConfig.ts:101](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/waterMaterialConfig.ts#L101)

Prepara a malha para a água: marca e, com traçado, grava a correnteza (com `slopeFoam`, também a normal suavizada)
numa cópia própria da geometria (a do `.glb`
pode ser compartilhada pelo cache entre clones; uma cópia por malha, reaproveitada ao reaplicar).

## Parameters

### mesh

`Mesh`

### config

[`WaterMaterialConfig`](../interfaces/WaterMaterialConfig.md)

## Returns

`void`
