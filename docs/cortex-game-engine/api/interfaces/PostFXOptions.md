[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / PostFXOptions

# Interface: PostFXOptions

Defined in: [src/core/PostFX.ts:69](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L69)

## Properties

### ao?

> `optional` **ao?**: [`AOConfig`](AOConfig.md)

Defined in: [src/core/PostFX.ts:97](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L97)

Oclusão de ambiente pela profundidade (SPEC-0791). Desligada sem o campo;
`setAO` ajusta ao vivo (`intensity` 0 desliga sem recompilar).

***

### bloom?

> `optional` **bloom?**: `boolean` \| [`BloomConfig`](BloomConfig.md)

Defined in: [src/core/PostFX.ts:71](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L71)

Liga o bloom. `true` usa defaults; objeto ajusta os parâmetros.

#### Default

```ts
false
```

***

### exposure?

> `optional` **exposure?**: `number`

Defined in: [src/core/PostFX.ts:82](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L82)

Exposição do tone mapping. Quando omitido, mantém a do renderer.

***

### fxaa?

> `optional` **fxaa?**: `boolean`

Defined in: [src/core/PostFX.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L75)

Liga o FXAA (anti-aliasing de pós-processamento).

#### Default

```ts
false
```

***

### heightFog?

> `optional` **heightFog?**: [`HeightFogConfig`](HeightFogConfig.md)

Defined in: [src/core/PostFX.ts:102](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L102)

Neblina de altura com dispersão do sol/lua (SPEC-0792). Desligada sem o campo;
`setHeightFog` ajusta ao vivo. Convive com a `scene.fog` linear.

***

### horizonFog?

> `optional` **horizonFog?**: [`HorizonFogConfig`](HorizonFogConfig.md)

Defined in: [src/core/PostFX.ts:108](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L108)

Névoa no pé do céu (SPEC-0815): o céu perto do horizonte puxado para a cor da
`scene.fog`, para o fim da névoa linear não virar uma linha reta. Desligada sem
o campo; `setHorizonFog` ajusta ao vivo.

***

### sunShafts?

> `optional` **sunShafts?**: [`SunShaftsConfig`](SunShaftsConfig.md)

Defined in: [src/core/PostFX.ts:113](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L113)

Raios de sol/lua em tela (SPEC-0793). Desligados sem o campo; `setSunShafts`
ajusta ao vivo. A direção do astro sai da `source` a cada quadro.

***

### toneMapping?

> `optional` **toneMapping?**: `ToneMapping`

Defined in: [src/core/PostFX.ts:80](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L80)

Tone mapping aplicado na saída (ex.: `THREE.ACESFilmicToneMapping`,
`THREE.AgXToneMapping`). Quando omitido, mantém o do renderer.

***

### underwater?

> `optional` **underwater?**: `boolean`

Defined in: [src/core/PostFX.ts:92](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L92)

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

Defined in: [src/core/PostFX.ts:73](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L73)

Liga a vinheta. `true` usa defaults; objeto ajusta os parâmetros.

#### Default

```ts
false
```
