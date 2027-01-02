[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / DepthOfFieldConfig

# Interface: DepthOfFieldConfig

Defined in: [src/core/postfx/effects.ts:76](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L76)

Desfoque de profundidade (SPEC-0826): nítido no foco, desfocado na frente e no fundo.

## Properties

### blur?

> `optional` **blur?**: `number`

Defined in: [src/core/postfx/effects.ts:82](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L82)

Raio do desfoque no infinito, em fração da altura da tela; 0 desliga.

#### Default

```ts
0.01
```

***

### focusDistance?

> `optional` **focusDistance?**: `number`

Defined in: [src/core/postfx/effects.ts:78](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L78)

Distância da câmera ao plano nítido (m).

#### Default

```ts
10
```

***

### focusRange?

> `optional` **focusRange?**: `number`

Defined in: [src/core/postfx/effects.ts:80](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L80)

Espessura da faixa toda nítida, em volta do foco (m).

#### Default

```ts
0
```

***

### maxBlur?

> `optional` **maxBlur?**: `number`

Defined in: [src/core/postfx/effects.ts:84](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/effects.ts#L84)

Teto do raio (fração da altura): segura o que está colado na câmera.

#### Default

```ts
0.02
```
