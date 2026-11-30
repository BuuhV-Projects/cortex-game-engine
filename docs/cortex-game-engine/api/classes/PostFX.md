[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / PostFX

# Class: PostFX

Defined in: src/core/PostFX.ts:119

## Constructors

### Constructor

> **new PostFX**(`renderer`, `scene`, `camera`, `options?`): `PostFX`

Defined in: src/core/PostFX.ts:166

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

Defined in: src/core/PostFX.ts:351

Nó de bloom (ou `null` se desligado), pra ajuste em runtime:
`postfx.bloom?.strength.value = 1.2`.

##### Returns

`BloomNode` \| `null`

## Methods

### dispose()

> **dispose**(): `void`

Defined in: src/core/PostFX.ts:369

Libera os recursos GPU do pipeline.

#### Returns

`void`

***

### render()

> **render**(): `void`

Defined in: src/core/PostFX.ts:282

#### Returns

`void`

***

### setAO()

> **setAO**(`partial`): `void`

Defined in: src/core/PostFX.ts:333

Ajusta a oclusão de ambiente ao vivo. Sem `ao` no construtor, não faz nada.

#### Parameters

##### partial

[`AOConfig`](../interfaces/AOConfig.md)

#### Returns

`void`

***

### setExposure()

> **setExposure**(`exposure`): `void`

Defined in: src/core/PostFX.ts:360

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

Defined in: src/core/PostFX.ts:338

Ajusta a neblina de altura ao vivo. Sem `heightFog` no construtor, não faz nada.

#### Parameters

##### partial

[`HeightFogConfig`](../interfaces/HeightFogConfig.md)

#### Returns

`void`

***

### setSunShafts()

> **setSunShafts**(`partial`): `void`

Defined in: src/core/PostFX.ts:343

Ajusta os raios de sol/lua ao vivo. Sem `sunShafts` no construtor, não faz nada.

#### Parameters

##### partial

`Partial`\<[`SunShaftsConfig`](../interfaces/SunShaftsConfig.md)\>

#### Returns

`void`
