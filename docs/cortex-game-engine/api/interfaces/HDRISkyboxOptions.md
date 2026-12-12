[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / HDRISkyboxOptions

# Interface: HDRISkyboxOptions

Defined in: [src/core/Skybox.ts:33](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L33)

## Properties

### asBackground?

> `optional` **asBackground?**: `boolean`

Defined in: [src/core/Skybox.ts:38](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L38)

Usar o HDRI também como fundo VISÍVEL da cena, não só pra iluminação/reflexo.

#### Default

```ts
true
```

***

### backgroundBlurriness?

> `optional` **backgroundBlurriness?**: `number`

Defined in: [src/core/Skybox.ts:44](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L44)

Desfoque do fundo, de `0` (nítido) a `1` (totalmente borrado). Útil pra um
céu suave sem distrair. Só tem efeito quando `asBackground` é `true`.

#### Default

```ts
0
```

***

### environmentIntensity?

> `optional` **environmentIntensity?**: `number`

Defined in: [src/core/Skybox.ts:49](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L49)

Intensidade da iluminação que o environment lança na cena.

#### Default

```ts
1
```

***

### nativeApproximation?

> `optional` **nativeApproximation?**: `boolean`

Defined in: [src/core/Skybox.ts:57](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L57)

No export nativo com o renderer próprio, desenha este environment como **aproximação**
(irradiância SH L1 no hemisfério + especular borrado, SPEC-0786) em vez de mandar a cena
inteira para o three em JS. Muda o visual (sem reflexo nítido do HDRI), por isso é opt-in.
No navegador/Studio não muda nada.

#### Default

```ts
false
```
