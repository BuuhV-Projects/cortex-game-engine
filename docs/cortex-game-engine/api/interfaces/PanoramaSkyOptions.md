[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / PanoramaSkyOptions

# Interface: PanoramaSkyOptions

Defined in: [src/core/Skybox.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L75)

Opções do [Skybox.fromPanorama](../classes/Skybox.md#frompanorama) (céu desenhado PNG/JPG/KTX2).

## Properties

### environmentIntensity?

> `optional` **environmentIntensity?**: `number`

Defined in: [src/core/Skybox.ts:83](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L83)

Intensidade da luz do panorama, quando `lighting`.

#### Default

```ts
1
```

***

### lighting?

> `optional` **lighting?**: `boolean`

Defined in: [src/core/Skybox.ts:81](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/Skybox.ts#L81)

Também iluminar a cena com o panorama (environment/IBL). Sem isto ele é só
o fundo visível e a luz continua vindo do céu já instalado (ADR-0295).

#### Default

```ts
false
```
