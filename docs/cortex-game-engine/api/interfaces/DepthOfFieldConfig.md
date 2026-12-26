[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / DepthOfFieldConfig

# Interface: DepthOfFieldConfig

Defined in: [src/core/postfx/effects.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L75)

Desfoque de profundidade (SPEC-0826): nítido no foco, desfocado na frente e no fundo.

## Properties

### blur?

> `optional` **blur?**: `number`

Defined in: [src/core/postfx/effects.ts:81](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L81)

Raio do desfoque no infinito, em fração da altura da tela; 0 desliga.

#### Default

```ts
0.01
```

***

### focusDistance?

> `optional` **focusDistance?**: `number`

Defined in: [src/core/postfx/effects.ts:77](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L77)

Distância da câmera ao plano nítido (m).

#### Default

```ts
10
```

***

### focusRange?

> `optional` **focusRange?**: `number`

Defined in: [src/core/postfx/effects.ts:79](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L79)

Espessura da faixa toda nítida, em volta do foco (m).

#### Default

```ts
0
```

***

### maxBlur?

> `optional` **maxBlur?**: `number`

Defined in: [src/core/postfx/effects.ts:83](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L83)

Teto do raio (fração da altura): segura o que está colado na câmera.

#### Default

```ts
0.02
```
