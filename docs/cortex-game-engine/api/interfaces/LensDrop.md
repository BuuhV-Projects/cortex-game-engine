[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / LensDrop

# Interface: LensDrop

Defined in: [src/core/postfx/lensDrops.ts:7](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/lensDrops.ts#L7)

Uma gota na tela.

## Properties

### radius

> **radius**: `number`

Defined in: [src/core/postfx/lensDrops.ts:13](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/lensDrops.ts#L13)

Raio, em fração da altura da tela.

***

### seed?

> `optional` **seed?**: `number`

Defined in: [src/core/postfx/lensDrops.ts:15](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/lensDrops.ts#L15)

Torce o contorno: a mesma semente dá a mesma forma.

#### Default

```ts
0
```

***

### tail?

> `optional` **tail?**: `number`

Defined in: [src/core/postfx/lensDrops.ts:20](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/lensDrops.ts#L20)

Até onde a gota sobe acima do centro, em raios: 1 é redonda; escorrendo, de 3 a 8 ela afina atrás e deixa um
rastro que perde volume.

#### Default

```ts
1
```

***

### x

> **x**: `number`

Defined in: [src/core/postfx/lensDrops.ts:9](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/lensDrops.ts#L9)

Centro na horizontal, 0 (esquerda) a 1 (direita).

***

### y

> **y**: `number`

Defined in: [src/core/postfx/lensDrops.ts:11](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/lensDrops.ts#L11)

Centro na vertical, 0 (topo) a 1 (base).
