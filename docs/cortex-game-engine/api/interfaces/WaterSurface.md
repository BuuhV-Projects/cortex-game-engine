[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterSurface

# Interface: WaterSurface

Defined in: [src/scene/WaterSurfaceMaterial.ts:245](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L245)

Um material da água montado.

## Properties

### material

> **material**: `MeshBasicNodeMaterial`

Defined in: [src/scene/WaterSurfaceMaterial.ts:246](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L246)

***

### rows

> **rows**: `Record`\<`WaterRow`, `RowUniform`\>

Defined in: [src/scene/WaterSurfaceMaterial.ts:248](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L248)

As linhas de parâmetro (SPEC-0808, tabela): mudar `.value` muda a água ao vivo, no navegador e no export.

## Methods

### setShoreline()

> **setShoreline**(`mask`): `void`

Defined in: [src/scene/WaterSurfaceMaterial.ts:250](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L250)

Liga a máscara de margem (`createShorelineMask`): espuma e água rasa no contorno.

#### Parameters

##### mask

###### bounds

`Vector4`

###### texture

`Texture`

#### Returns

`void`
