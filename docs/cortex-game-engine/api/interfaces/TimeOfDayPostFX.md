[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDayPostFX

# Interface: TimeOfDayPostFX

Defined in: [src/scene/TimeOfDay.ts:40](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L40)

O que o `TimeOfDay` usa de um pós-processamento. Duck-typed: qualquer método ausente é pulado. O `PostFX`
da engine tem `setExposure`; `setHeightFog`/`setSunShafts` vêm com a SPEC-0792/0793 e só AJUSTAM um efeito
que o `PostFX` já foi criado com — nunca o ligam (sem a opção, o grafo/WGSL ficam os de antes).

## Methods

### setExposure()?

> `optional` **setExposure**(`exposure`): `void`

Defined in: [src/scene/TimeOfDay.ts:42](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L42)

Exposição do tone mapping (no nativo, a do composite do host).

#### Parameters

##### exposure

`number`

#### Returns

`void`

***

### setHeightFog()?

> `optional` **setHeightFog**(`partial`): `void`

Defined in: [src/scene/TimeOfDay.ts:44](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L44)

Cor e densidade da neblina de altura, ao vivo.

#### Parameters

##### partial

###### color

`Color`

###### density

`number`

#### Returns

`void`

***

### setSunShafts()?

> `optional` **setSunShafts**(`partial`): `void`

Defined in: [src/scene/TimeOfDay.ts:46](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L46)

Intensidade dos raios de sol/lua, ao vivo.

#### Parameters

##### partial

###### intensity

`number`

#### Returns

`void`
