[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / AOConfig

# Interface: AOConfig

Defined in: [src/core/postfx/effects.ts:17](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L17)

Oclusão de ambiente pela profundidade (SPEC-0791).

## Properties

### intensity?

> `optional` **intensity?**: `number`

Defined in: [src/core/postfx/effects.ts:19](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L19)

Força do escurecimento [0..1]; 0 desliga sem recompilar.

#### Default

```ts
1
```

***

### radius?

> `optional` **radius?**: `number`

Defined in: [src/core/postfx/effects.ts:21](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L21)

Raio de busca em metros (espaço de vista).

#### Default

```ts
1
```

***

### samples?

> `optional` **samples?**: `number`

Defined in: [src/core/postfx/effects.ts:23](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L23)

Amostras no hemisfério (host: até 16).

#### Default

```ts
8
```
