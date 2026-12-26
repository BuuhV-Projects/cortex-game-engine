[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / ParticleEmitter

# Class: ParticleEmitter

Defined in: [src/scene/Particles.ts:142](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L142)

## Constructors

### Constructor

> **new ParticleEmitter**(`options?`): `ParticleEmitter`

Defined in: [src/scene/Particles.ts:174](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L174)

#### Parameters

##### options?

[`ParticleEmitterOptions`](../interfaces/ParticleEmitterOptions.md) = `{}`

#### Returns

`ParticleEmitter`

## Properties

### object

> `readonly` **object**: `Object3D`

Defined in: [src/scene/Particles.ts:144](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L144)

Nó a adicionar na cena (contém o `InstancedMesh`).

## Accessors

### active

#### Get Signature

> **get** **active**(): `boolean`

Defined in: [src/scene/Particles.ts:232](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L232)

O emissor ainda vai soltar partículas novas?

##### Returns

`boolean`

***

### alive

#### Get Signature

> **get** **alive**(): `number`

Defined in: [src/scene/Particles.ts:227](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L227)

Partículas vivas agora (diagnóstico e teste).

##### Returns

`number`

## Methods

### burst()

> **burst**(`n`): `void`

Defined in: [src/scene/Particles.ts:237](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L237)

Dispara `n` partículas de uma vez (o "evento": pouso, coleta, clarão).

#### Parameters

##### n

`number`

#### Returns

`void`

***

### dispose()

> **dispose**(): `void`

Defined in: [src/scene/Particles.ts:306](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L306)

Libera geometria, material e a textura gerada (se for a default).

#### Returns

`void`

***

### start()

> **start**(): `void`

Defined in: [src/scene/Particles.ts:247](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L247)

Volta a emitir (só faz efeito se `rate > 0`).

#### Returns

`void`

***

### stop()

> **stop**(): `void`

Defined in: [src/scene/Particles.ts:242](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L242)

Para de EMITIR; as vivas terminam a vida normalmente.

#### Returns

`void`

***

### update()

> **update**(`deltaSeconds`, `camera?`): `void`

Defined in: [src/scene/Particles.ts:255](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Particles.ts#L255)

Avança a simulação. `camera` orienta os quads (billboard); sem ela, os quads
mantêm a última orientação.

#### Parameters

##### deltaSeconds

`number`

##### camera?

`Camera`

#### Returns

`void`
