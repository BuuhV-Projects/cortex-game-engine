[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / buildPbrTuned

# Function: buildPbrTuned()

> **buildPbrTuned**(`orig`, `tuning`): `MeshStandardMaterial`

Defined in: [src/scene/pbrTuning.ts:86](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/pbrTuning.ts#L86)

Cópia ajustada de `orig` (nunca muda o original). Rugosidade e metalicidade
multiplicam o fator original e ficam em [0, 1]; `normalScale` multiplica;
intensidades e anisotropia são valores.

## Parameters

### orig

`MeshStandardMaterial`

### tuning

[`PbrTuning`](../interfaces/PbrTuning.md)

## Returns

`MeshStandardMaterial`
