[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / VegetationCull

# Interface: VegetationCull

Defined in: [src/scene/vegetationCull.ts:9](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/vegetationCull.ts#L9)

Corte por distância de um nó de vegetação.

## Properties

### distance

> **distance**: `number`

Defined in: [src/scene/vegetationCull.ts:11](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/vegetationCull.ts#L11)

Distância horizontal (m) da câmera até a instância a partir da qual ela some.

***

### fade?

> `optional` **fade?**: `number`

Defined in: [src/scene/vegetationCull.ts:13](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/vegetationCull.ts#L13)

Faixa (m) antes da borda em que a instância encolhe de 1 a 0.

#### Default

```ts
0 (corte seco)
```

***

### near?

> `optional` **near?**: `number`

Defined in: [src/scene/vegetationCull.ts:19](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/vegetationCull.ts#L19)

Raio interno (m): só desenha a partir desta distância, sem encolher. Com dois nós da mesma espécie — o modelo
completo com `distance: D` e um low-poly com `near: D` — a troca é seca, um LOD sem árvore crescendo.

#### Default

```ts
0
```
