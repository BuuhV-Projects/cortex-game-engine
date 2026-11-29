[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / AssetResidencyOptions

# Interface: AssetResidencyOptions

Defined in: src/core/AssetResidency.ts:100

Opções de [AssetResidency](../classes/AssetResidency.md).

## Properties

### budgetBytes

> **budgetBytes**: `number`

Defined in: src/core/AssetResidency.ts:102

Teto de bytes residentes estimados; acima dele o `trim()` solta o que está sem uso.

***

### loader?

> `optional` **loader?**: [`ResidencyLoader`](ResidencyLoader.md)

Defined in: src/core/AssetResidency.ts:108

Loader das cargas e dos descartes. Padrão: um [AssetLoader](../classes/AssetLoader.md) próprio da residência. Tem de ser exclusivo
dela: o descarte chama `release(url)`, que dispõe e fecha as imagens do GLTF que o mesmo cache entregaria a
outros sistemas.

***

### onEvict?

> `optional` **onEvict?**: (`url`, `gltf`) => `void`

Defined in: src/core/AssetResidency.ts:115

Chamado antes do `release` de cada URL descartada, para o jogo largar o que derivou do GLTF. A URL já saiu da
residência; o `onEvict` não pode chamar a residência (pedir, soltar, segurar).

#### Parameters

##### url

`string`

##### gltf

`GLTF`

#### Returns

`void`

***

### sizeOf?

> `optional` **sizeOf?**: (`gltf`) => `number`

Defined in: src/core/AssetResidency.ts:110

Estimativa de bytes de cada GLB, na chegada. Padrão: [estimateGltfBytes](../functions/estimateGltfBytes.md).

#### Parameters

##### gltf

`GLTF`

#### Returns

`number`
