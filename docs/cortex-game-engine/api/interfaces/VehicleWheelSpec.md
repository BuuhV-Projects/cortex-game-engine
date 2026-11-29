[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / VehicleWheelSpec

# Interface: VehicleWheelSpec

Defined in: src/physics/vehicleSpec.ts:5

Uma roda do `Vehicle` (posição relativa ao chassi + flags).

## Properties

### gripScale?

> `optional` **gripScale?**: `number`

Defined in: src/physics/vehicleSpec.ts:15

Multiplica o grip desta roda (ex.: traseira 0.7 = escapa mais → sobreesterço). Default 1.

***

### position

> **position**: [`Vec3Like`](Vec3Like.md)

Defined in: src/physics/vehicleSpec.ts:7

Posição da roda relativa ao centro do chassi.

***

### powered?

> `optional` **powered?**: `boolean`

Defined in: src/physics/vehicleSpec.ts:13

Tem tração (motor)?

***

### radius

> **radius**: `number`

Defined in: src/physics/vehicleSpec.ts:9

Raio da roda (m).

***

### steering?

> `optional` **steering?**: `boolean`

Defined in: src/physics/vehicleSpec.ts:11

Esterça? (dianteiras = `true`).
