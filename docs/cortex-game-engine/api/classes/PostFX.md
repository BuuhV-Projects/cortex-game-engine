[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / PostFX

# Class: PostFX

Defined in: [src/core/PostFX.ts:147](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L147)

## Constructors

### Constructor

> **new PostFX**(`renderer`, `scene`, `camera`, `options?`): `PostFX`

Defined in: [src/core/PostFX.ts:194](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L194)

#### Parameters

##### renderer

[`Renderer`](Renderer.md)

Renderer do engine (usa o `WebGPURenderer` interno).

##### scene

[`Scene`](Scene.md)

Cena a renderizar.

##### camera

`Camera`

Câmera ativa.

##### options?

[`PostFXOptions`](../interfaces/PostFXOptions.md) = `{}`

Efeitos a aplicar (ex.: `{ bloom: true, fxaa: true }`).

#### Returns

`PostFX`

#### Example

```ts
const postfx = new PostFX(renderer, scene, camera, {
  bloom: { strength: 0.9 },
  vignette: true,
  fxaa: true,
  toneMapping: THREE.ACESFilmicToneMapping,
  exposure: 1.1,
});
// no loop, em vez de renderer.render(scene.getThreeScene(), camera):
postfx.render();
```

## Accessors

### bloom

#### Get Signature

> **get** **bloom**(): `BloomNode` \| `null`

Defined in: [src/core/PostFX.ts:424](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L424)

Nó de bloom (ou `null` se desligado), pra ajuste em runtime:
`postfx.bloom?.strength.value = 1.2`.

##### Returns

`BloomNode` \| `null`

## Methods

### dispose()

> **dispose**(): `void`

Defined in: [src/core/PostFX.ts:442](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L442)

Libera os recursos GPU do pipeline.

#### Returns

`void`

***

### render()

> **render**(): `void`

Defined in: [src/core/PostFX.ts:313](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L313)

#### Returns

`void`

***

### setAO()

> **setAO**(`partial`): `void`

Defined in: [src/core/PostFX.ts:376](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L376)

Ajusta a oclusão de ambiente ao vivo. Sem `ao` no construtor, não faz nada.

#### Parameters

##### partial

[`AOConfig`](../interfaces/AOConfig.md)

#### Returns

`void`

***

### setDepthOfField()

> **setDepthOfField**(`partial`): `void`

Defined in: [src/core/PostFX.ts:396](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L396)

Ajusta o desfoque de profundidade ao vivo. Sem `depthOfField` no construtor, não faz nada.

#### Parameters

##### partial

[`DepthOfFieldConfig`](../interfaces/DepthOfFieldConfig.md)

#### Returns

`void`

***

### setExposure()

> **setExposure**(`exposure`): `void`

Defined in: [src/core/PostFX.ts:433](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L433)

Troca a exposição do tone mapping em runtime (ex.: `TimeOfDay`, SPEC-0796). No browser o `renderOutput`
lê a `toneMappingExposure` do renderer a cada quadro; no host a exposição mora no composite do C++, então a
config é reenviada — só se mudou e só enquanto este `PostFX` é o dono do host.

#### Parameters

##### exposure

`number`

#### Returns

`void`

***

### setHeightFog()

> **setHeightFog**(`partial`): `void`

Defined in: [src/core/PostFX.ts:381](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L381)

Ajusta a neblina de altura ao vivo. Sem `heightFog` no construtor, não faz nada.

#### Parameters

##### partial

[`HeightFogConfig`](../interfaces/HeightFogConfig.md)

#### Returns

`void`

***

### setHorizonFog()

> **setHorizonFog**(`partial`): `void`

Defined in: [src/core/PostFX.ts:386](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L386)

Ajusta a névoa do horizonte ao vivo. Sem `horizonFog` no construtor, não faz nada.

#### Parameters

##### partial

[`HorizonFogConfig`](../interfaces/HorizonFogConfig.md)

#### Returns

`void`

***

### setLensDrops()

> **setLensDrops**(`drops`): `void`

Defined in: [src/core/PostFX.ts:406](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L406)

Gotas na lente neste quadro (até `MAX_LENS_DROPS`; `[]` limpa). Sem `lensDrops` no construtor, não faz nada.

#### Parameters

##### drops

readonly [`LensDrop`](../interfaces/LensDrop.md)[]

#### Returns

`void`

#### Example

```ts
postfx.setLensDrops([{ x: 0.7, y: 0.3, radius: 0.008 }]);
```

***

### setRain()

> **setRain**(`partial`): `void`

Defined in: [src/core/PostFX.ts:416](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L416)

Ajusta a chuva ao vivo: no mínimo o `time`, a cada quadro. Sem `rain` no construtor, não faz nada.

#### Parameters

##### partial

[`RainConfig`](../interfaces/RainConfig.md)

#### Returns

`void`

#### Example

```ts
postfx.setRain({ time: seconds, cover: umbrellaOpen ? { x, y, z: 0, half: 0.2, depth: 0.4 } : null });
```

***

### setSunShafts()

> **setSunShafts**(`partial`): `void`

Defined in: [src/core/PostFX.ts:391](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/PostFX.ts#L391)

Ajusta os raios de sol/lua ao vivo. Sem `sunShafts` no construtor, não faz nada.

#### Parameters

##### partial

`Partial`\<[`SunShaftsConfig`](../interfaces/SunShaftsConfig.md)\>

#### Returns

`void`
