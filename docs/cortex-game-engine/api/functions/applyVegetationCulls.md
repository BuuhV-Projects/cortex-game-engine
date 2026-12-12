[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / applyVegetationCulls

# Function: applyVegetationCulls()

> **applyVegetationCulls**(`root`): `number`

Defined in: [src/scene/vegetationCull.ts:149](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/vegetationCull.ts#L149)

Liga o corte das vegetações montadas pelo `buildScene` dentro de `root` cujo nó traz `cull` (o `buildScene` guarda o
nó em `userData.cortexNodeDef` e o controlador em `userData.cortexVegetation`). Não mexe em quem já tem o mesmo corte
nem em vegetação sem `cull` no nó. Devolve quantas ligou.

## Parameters

### root

`Object3D`

## Returns

`number`

## Example

```ts
applyVegetationCulls(game.scene.getThreeScene())
```
