[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / SunShaftsConfig

# Interface: SunShaftsConfig

Defined in: src/core/postfx/effects.ts:46

Raios de sol/lua em tela (SPEC-0793).

## Properties

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: src/core/postfx/effects.ts:58

Cor dos raios (linear).

#### Default

```ts
branco
```

***

### decay?

> `optional` **decay?**: `number`

Defined in: src/core/postfx/effects.ts:52

Queda do peso a cada amostra do desfoque radial [0..1].

#### Default

```ts
0.95
```

***

### intensity?

> `optional` **intensity?**: `number`

Defined in: src/core/postfx/effects.ts:50

Força dos raios somados na cor HDR; 0 desliga.

#### Default

```ts
1
```

***

### samples?

> `optional` **samples?**: `number`

Defined in: src/core/postfx/effects.ts:56

Amostras do desfoque radial (host: até 64).

#### Default

```ts
32
```

***

### source

> **source**: `Object3D`

Defined in: src/core/postfx/effects.ts:48

Luz direcional (sol/lua): a direção sai do objeto a cada quadro.

***

### weight?

> `optional` **weight?**: `number`

Defined in: src/core/postfx/effects.ts:54

Peso inicial de cada amostra [0..1].

#### Default

```ts
0.4
```
