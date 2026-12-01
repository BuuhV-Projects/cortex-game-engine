[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / prepareWaterMesh

# Function: prepareWaterMesh()

> **prepareWaterMesh**(`mesh`, `config`): `void`

Defined in: src/scene/waterMaterialConfig.ts:77

Prepara a malha para a água: marca e, com traçado, grava a correnteza numa cópia própria da geometria (a do `.glb`
pode ser compartilhada pelo cache entre clones; uma cópia por malha, reaproveitada ao reaplicar).

## Parameters

### mesh

`Mesh`

### config

[`WaterMaterialConfig`](../interfaces/WaterMaterialConfig.md)

## Returns

`void`
