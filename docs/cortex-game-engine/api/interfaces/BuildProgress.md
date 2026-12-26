[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / BuildProgress

# Interface: BuildProgress

Defined in: [src/scene/SceneBuilder.ts:146](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/SceneBuilder.ts#L146)

Progresso da montagem da cena (SPEC-0219).

## Properties

### done

> **done**: `number`

Defined in: [src/scene/SceneBuilder.ts:148](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/SceneBuilder.ts#L148)

Nós já instanciados.

***

### fraction

> **fraction**: `number`

Defined in: [src/scene/SceneBuilder.ts:152](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/SceneBuilder.ts#L152)

Fração `0..1` da etapa de instanciação (0 fora dela, 1 depois dela).

***

### phase

> **phase**: [`BuildPhase`](../type-aliases/BuildPhase.md)

Defined in: [src/scene/SceneBuilder.ts:154](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/SceneBuilder.ts#L154)

Em que etapa o build está.

***

### total

> **total**: `number`

Defined in: [src/scene/SceneBuilder.ts:150](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/SceneBuilder.ts#L150)

Total de nós a instanciar.
