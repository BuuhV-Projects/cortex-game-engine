[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TerrainPaintData

# Interface: TerrainPaintData

Defined in: [src/scene/Terrain.ts:59](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L59)

Pintura do terreno serializável (camadas + splatmap) — persistência do editor.

## Properties

### anisotropy?

> `optional` **anisotropy?**: `number`

Defined in: [src/scene/Terrain.ts:67](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L67)

Anisotropia das texturas de camada deste terreno (SPEC-0780). Ausente = sem anisotropia.

***

### antiTile?

> `optional` **antiTile?**: `boolean`

Defined in: [src/scene/Terrain.ts:72](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L72)

Anti-ladrilho (SPEC-0780): segunda amostra de cada camada em escala 0,23× com deslocamento, misturada por um
ruído de baixa frequência (cor, normal e ARM). Ausente/`false` = desligado.

***

### layers

> **layers**: [`TerrainPaintLayer`](TerrainPaintLayer.md)[]

Defined in: [src/scene/Terrain.ts:61](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L61)

Camadas em uso (1–4; o índice é o canal RGBA do splatmap).

***

### size

> **size**: `number`

Defined in: [src/scene/Terrain.ts:63](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L63)

Lado do splatmap (quadrado, `size×size` texels).

***

### splat

> **splat**: `string`

Defined in: [src/scene/Terrain.ts:65](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L65)

Pesos RGBA do splatmap (`size*size*4` bytes) em base64.
