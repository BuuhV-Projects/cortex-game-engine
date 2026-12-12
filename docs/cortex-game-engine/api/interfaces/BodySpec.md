[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / BodySpec

# Interface: BodySpec

Defined in: [src/physics/RapierPhysics.ts:60](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L60)

Spec declarativa de um corpo (vira RigidBody + Collider no Rapier).

## Properties

### friction?

> `optional` **friction?**: `number`

Defined in: [src/physics/RapierPhysics.ts:70](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L70)

Atrito.

***

### isSensor?

> `optional` **isSensor?**: `boolean`

Defined in: [src/physics/RapierPhysics.ts:72](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L72)

`true` = trigger (detecta sobreposição mas NÃO bloqueia).

***

### position?

> `optional` **position?**: [`Vec3Like`](Vec3Like.md)

Defined in: [src/physics/RapierPhysics.ts:64](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L64)

Posição inicial. Default origem.

***

### restitution?

> `optional` **restitution?**: `number`

Defined in: [src/physics/RapierPhysics.ts:68](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L68)

Quão "quicante" (0 = não quica).

***

### shape

> **shape**: [`PhysicsShape`](../type-aliases/PhysicsShape.md)

Defined in: [src/physics/RapierPhysics.ts:66](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L66)

Forma do collider.

***

### type

> **type**: `"dynamic"` \| `"fixed"` \| `"kinematic"`

Defined in: [src/physics/RapierPhysics.ts:62](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/RapierPhysics.ts#L62)

`dynamic` cai/é empurrado; `fixed` é imóvel (chão/parede); `kinematic` você move.
