[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterSurface

# Interface: WaterSurface

Defined in: [src/scene/WaterSurfaceMaterial.ts:253](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L253)

Um material da água montado.

## Properties

### material

> **material**: `MeshBasicNodeMaterial`

Defined in: [src/scene/WaterSurfaceMaterial.ts:254](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L254)

***

### rows

> **rows**: `Record`\<`WaterRow`, `RowUniform`\>

Defined in: [src/scene/WaterSurfaceMaterial.ts:256](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L256)

As linhas de parâmetro (SPEC-0808, tabela): mudar `.value` muda a água ao vivo, no navegador e no export.

## Methods

### setShoreline()

> **setShoreline**(`mask`): `void`

Defined in: [src/scene/WaterSurfaceMaterial.ts:258](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L258)

Liga a máscara de margem (`createShorelineMask`): espuma e água rasa no contorno.

#### Parameters

##### mask

###### bounds

`Vector4`

###### texture

`Texture`

#### Returns

`void`

***

### touch()

> **touch**(`touch`): `void`

Defined in: [src/scene/WaterSurfaceMaterial.ts:260](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L260)

Algo bateu na superfície (só com a opção `touches`, SPEC-0838).

#### Parameters

##### touch

[`WaterTouch`](WaterTouch.md)

#### Returns

`void`
