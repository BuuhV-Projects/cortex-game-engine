[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / HeightFogConfig

# Interface: HeightFogConfig

Defined in: [src/core/postfx/effects.ts:27](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L27)

Neblina de altura com dispersão do sol/lua (SPEC-0792).

## Properties

### baseHeight?

> `optional` **baseHeight?**: `number`

Defined in: [src/core/postfx/effects.ts:33](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L33)

Altura (m, mundo) onde a densidade vale `density`.

#### Default

```ts
0
```

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: [src/core/postfx/effects.ts:29](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L29)

Cor da neblina (linear da cena).

#### Default

```ts
0xb0b8c0
```

***

### density?

> `optional` **density?**: `number`

Defined in: [src/core/postfx/effects.ts:31](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L31)

Densidade na altura-base (por metro); 0 desliga.

#### Default

```ts
0.02
```

***

### falloff?

> `optional` **falloff?**: `number`

Defined in: [src/core/postfx/effects.ts:35](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L35)

Queda exponencial da densidade por metro acima da base.

#### Default

```ts
0.1
```

***

### maxOpacity?

> `optional` **maxOpacity?**: `number`

Defined in: [src/core/postfx/effects.ts:41](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L41)

Opacidade máxima [0..1] (o céu continua visível).

#### Default

```ts
1
```

***

### scatter?

> `optional` **scatter?**: `number`

Defined in: [src/core/postfx/effects.ts:39](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L39)

Anisotropia do lóbulo Henyey-Greenstein (g, 0..0,95).

#### Default

```ts
0
```

***

### scatterColor?

> `optional` **scatterColor?**: `ColorRepresentation`

Defined in: [src/core/postfx/effects.ts:37](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L37)

Cor da luz espalhada na direção do astro.

#### Default

a própria `color`

***

### source?

> `optional` **source?**: `Object3D`\<`Object3DEventMap`\>

Defined in: [src/core/postfx/effects.ts:43](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L43)

Luz direcional (sol/lua) que dá a direção da dispersão.

#### Default

a `source` dos raios, se houver
