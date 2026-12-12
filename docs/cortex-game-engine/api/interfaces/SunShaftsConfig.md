[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / SunShaftsConfig

# Interface: SunShaftsConfig

Defined in: [src/core/postfx/effects.ts:54](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L54)

Raios de sol/lua em tela (SPEC-0793).

## Properties

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: [src/core/postfx/effects.ts:66](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L66)

Cor dos raios (linear).

#### Default

```ts
branco
```

***

### decay?

> `optional` **decay?**: `number`

Defined in: [src/core/postfx/effects.ts:60](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L60)

Queda do peso a cada amostra do desfoque radial [0..1].

#### Default

```ts
0.95
```

***

### intensity?

> `optional` **intensity?**: `number`

Defined in: [src/core/postfx/effects.ts:58](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L58)

Força dos raios somados na cor HDR; 0 desliga.

#### Default

```ts
1
```

***

### maxLuminance?

> `optional` **maxLuminance?**: `number`

Defined in: [src/core/postfx/effects.ts:71](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L71)

Teto da luminância HDR do céu que entra na máscara, acima do limiar (SPEC-0803). Um sol de HDRI de dia passa
de dezenas de milhares e lava a tela; de 2 a 8 segura o clarão. 0 = sem teto.

#### Default

```ts
0
```

***

### samples?

> `optional` **samples?**: `number`

Defined in: [src/core/postfx/effects.ts:64](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L64)

Amostras do desfoque radial (host: até 64).

#### Default

```ts
32
```

***

### source

> **source**: `Object3D`

Defined in: [src/core/postfx/effects.ts:56](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L56)

Luz direcional (sol/lua): a direção sai do objeto a cada quadro.

***

### weight?

> `optional` **weight?**: `number`

Defined in: [src/core/postfx/effects.ts:62](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L62)

Peso inicial de cada amostra [0..1].

#### Default

```ts
0.4
```
