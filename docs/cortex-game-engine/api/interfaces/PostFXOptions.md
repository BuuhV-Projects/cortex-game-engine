[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / PostFXOptions

# Interface: PostFXOptions

Defined in: [src/core/PostFX.ts:74](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L74)

## Properties

### ao?

> `optional` **ao?**: [`AOConfig`](AOConfig.md)

Defined in: [src/core/PostFX.ts:102](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L102)

Oclusão de ambiente pela profundidade (SPEC-0791). Desligada sem o campo;
`setAO` ajusta ao vivo (`intensity` 0 desliga sem recompilar).

***

### bloom?

> `optional` **bloom?**: `boolean` \| [`BloomConfig`](BloomConfig.md)

Defined in: [src/core/PostFX.ts:76](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L76)

Liga o bloom. `true` usa defaults; objeto ajusta os parâmetros.

#### Default

```ts
false
```

***

### depthOfField?

> `optional` **depthOfField?**: [`DepthOfFieldConfig`](DepthOfFieldConfig.md)

Defined in: [src/core/PostFX.ts:123](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L123)

Desfoque de profundidade (SPEC-0826): nítido em `focusDistance`, desfocado na
frente e no fundo. Desligado sem o campo; `setDepthOfField` ajusta ao vivo.

***

### exposure?

> `optional` **exposure?**: `number`

Defined in: [src/core/PostFX.ts:87](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L87)

Exposição do tone mapping. Quando omitido, mantém a do renderer.

***

### fxaa?

> `optional` **fxaa?**: `boolean`

Defined in: [src/core/PostFX.ts:80](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L80)

Liga o FXAA (anti-aliasing de pós-processamento).

#### Default

```ts
false
```

***

### heightFog?

> `optional` **heightFog?**: [`HeightFogConfig`](HeightFogConfig.md)

Defined in: [src/core/PostFX.ts:107](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L107)

Neblina de altura com dispersão do sol/lua (SPEC-0792). Desligada sem o campo;
`setHeightFog` ajusta ao vivo. Convive com a `scene.fog` linear.

***

### horizonFog?

> `optional` **horizonFog?**: [`HorizonFogConfig`](HorizonFogConfig.md)

Defined in: [src/core/PostFX.ts:113](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L113)

Névoa no pé do céu (SPEC-0815): o céu perto do horizonte puxado para a cor da
`scene.fog`, para o fim da névoa linear não virar uma linha reta. Desligada sem
o campo; `setHorizonFog` ajusta ao vivo.

***

### lensDrops?

> `optional` **lensDrops?**: `boolean`

Defined in: [src/core/PostFX.ts:128](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L128)

Gotas de água na lente (SPEC-0842): cada uma mostra a cena entortada, de cabeça para baixo. `true` só monta o
efeito; quem põe as gotas é `setLensDrops`.

#### Default

```ts
false
```

***

### rain?

> `optional` **rain?**: [`RainConfig`](RainConfig.md)

Defined in: [src/core/PostFX.ts:133](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L133)

Chuva em fios finos (SPEC-0844), desenhada depois do desfoque e cortada pela profundidade da cena. Para câmera que
anda sem girar muito. Desligada sem o campo; `setRain` ajusta ao vivo.

***

### sunShafts?

> `optional` **sunShafts?**: [`SunShaftsConfig`](SunShaftsConfig.md)

Defined in: [src/core/PostFX.ts:118](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L118)

Raios de sol/lua em tela (SPEC-0793). Desligados sem o campo; `setSunShafts`
ajusta ao vivo. A direção do astro sai da `source` a cada quadro.

***

### toneMapping?

> `optional` **toneMapping?**: `ToneMapping`

Defined in: [src/core/PostFX.ts:85](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L85)

Tone mapping aplicado na saída (ex.: `THREE.ACESFilmicToneMapping`,
`THREE.AgXToneMapping`). Quando omitido, mantém o do renderer.

***

### underwater?

> `optional` **underwater?**: `boolean`

Defined in: [src/core/PostFX.ts:97](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L97)

Monta no grafo o efeito embaixo d'água de `renderer.setUnderwater` (SPEC-0726).
Só vale no navegador: no host o efeito é sempre do composite do C++, com ou sem
esta opção. Por isso vem ligado, para o Studio mostrar o mesmo que o export.
Custo zero com o efeito desligado: o `PostFX` monta dois grafos (com e sem a água) e
só usa o com água enquanto `setUnderwater` está ligado. A primeira troca compila o
shader, então aqueça como o caminho do `Renderer` (ligar, `precompile`, desligar).
`false` nem monta o grafo com água.

#### Default

```ts
true
```

***

### vignette?

> `optional` **vignette?**: `boolean` \| [`VignetteConfig`](VignetteConfig.md)

Defined in: [src/core/PostFX.ts:78](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L78)

Liga a vinheta. `true` usa defaults; objeto ajusta os parâmetros.

#### Default

```ts
false
```
