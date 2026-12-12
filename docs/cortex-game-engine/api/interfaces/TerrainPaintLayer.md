[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TerrainPaintLayer

# Interface: TerrainPaintLayer

Defined in: [src/scene/Terrain.ts:30](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L30)

Uma camada de textura pintável do terreno (splat).

## Properties

### arm?

> `optional` **arm?**: `string`

Defined in: [src/scene/Terrain.ts:41](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L41)

ARM da camada (linear; SPEC-0780): G = rugosidade, B = metalicidade; R é ignorado (sem `aoMap`).

***

### normal?

> `optional` **normal?**: `string`

Defined in: [src/scene/Terrain.ts:39](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L39)

Normal map da camada (OpenGL, Y+, linear; SPEC-0780), no mesmo tiling da cor. Ausente = sem normal. O blend
entre camadas é a média ponderada pelo splat, depois normalizada.

***

### normalRough?

> `optional` **normalRough?**: `string`

Defined in: [src/scene/Terrain.ts:47](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L47)

Normal + rugosidade numa textura só (linear; SPEC-0780): R,G = normal XY (OpenGL, [0,1]→[-1,1]), Z reconstruído
no shader (`sqrt(max(0, 1 - x² - y²))`), B = rugosidade (× `roughness`). Cabe no orçamento de texturas do host
nativo com 4 camadas. **Precedência:** a camada com `normalRough` ignora `normal` e `arm`.

***

### repeat

> **repeat**: `number`

Defined in: [src/scene/Terrain.ts:34](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L34)

Quantas vezes a textura repete ao longo do terreno inteiro (tiling).

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: [src/scene/Terrain.ts:49](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L49)

Rugosidade da camada (SPEC-0780): sem textura, a rugosidade; com `arm`/`normalRough`, multiplica o G/B. Padrão 1.

***

### url

> **url**: `string`

Defined in: [src/scene/Terrain.ts:32](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Terrain.ts#L32)

Caminho da textura (relativo ao projeto, ex. `assets/textures/grama.png`).
