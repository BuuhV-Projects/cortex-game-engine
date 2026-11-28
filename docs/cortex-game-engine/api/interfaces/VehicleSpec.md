[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / VehicleSpec

# Interface: VehicleSpec

Defined in: [src/physics/vehicleSpec.ts:19](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L19)

Config de `RapierPhysics.createVehicle` (ADR-0081).

## Properties

### centerOfMass?

> `optional` **centerOfMass?**: [`Vec3Like`](Vec3Like.md)

Defined in: [src/physics/vehicleSpec.ts:36](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L36)

Centro de massa EXPLÍCITO (relativo à origem do corpo). **Baixo = anti-capotamento**
(carro estável em curva rápida); ex.: `{x:0,y:0,z:0}` (nível das rodas) ou negativo.
Quando definido, a massa vem daqui (o collider fica sem massa). Default: CM automático
do collider (no centro da caixa — alto, capota fácil).

***

### chassisFriction?

> `optional` **chassisFriction?**: `number`

Defined in: [src/physics/vehicleSpec.ts:46](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L46)

Atrito do chassi ao raspar. Default 0.4.

***

### chassisHalfExtents

> **chassisHalfExtents**: [`Vec3Like`](Vec3Like.md)

Defined in: [src/physics/vehicleSpec.ts:22](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L22)

Meia-extensão do chassi (box collider) — ex.: carro 4.85×1.4×2.27 → {2.42,0.7,1.13}.

***

### chassisOffset?

> `optional` **chassisOffset?**: [`Vec3Like`](Vec3Like.md)

Defined in: [src/physics/vehicleSpec.ts:29](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L29)

Desloca a CAIXA do chassi em relação à origem do corpo (= origem do `.glb`).
**Importante:** se a origem do modelo fica embaixo (nas rodas), suba a caixa
(`{x:0,y:~0.6,z:0}`) pra ela ficar ACIMA das rodas — senão a caixa encosta no chão
antes das rodas e o carro **flutua**. Default `{0,0,0}`.

***

### frictionSlip?

> `optional` **frictionSlip?**: `number`

Defined in: [src/physics/vehicleSpec.ts:55](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L55)

Grip lateral/longitudinal. Maior = mais aderente (arcade). Default 2.5.

***

### mass?

> `optional` **mass?**: `number`

Defined in: [src/physics/vehicleSpec.ts:44](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L44)

Massa do chassi (kg). Default 1200.

***

### maxSuspensionTravel?

> `optional` **maxSuspensionTravel?**: `number`

Defined in: [src/physics/vehicleSpec.ts:53](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L53)

***

### position?

> `optional` **position?**: [`Vec3Like`](Vec3Like.md)

Defined in: [src/physics/vehicleSpec.ts:20](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L20)

***

### suspensionCompression?

> `optional` **suspensionCompression?**: `number`

Defined in: [src/physics/vehicleSpec.ts:51](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L51)

***

### suspensionRelaxation?

> `optional` **suspensionRelaxation?**: `number`

Defined in: [src/physics/vehicleSpec.ts:52](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L52)

***

### suspensionRestLength?

> `optional` **suspensionRestLength?**: `number`

Defined in: [src/physics/vehicleSpec.ts:49](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L49)

***

### suspensionStiffness?

> `optional` **suspensionStiffness?**: `number`

Defined in: [src/physics/vehicleSpec.ts:50](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L50)

***

### wheels

> **wheels**: [`VehicleWheelSpec`](VehicleWheelSpec.md)[]

Defined in: [src/physics/vehicleSpec.ts:48](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L48)

As rodas (tipicamente 4: FL/FR dianteiras steering, RL/RR traseiras powered).

***

### yawInertiaScale?

> `optional` **yawInertiaScale?**: `number`

Defined in: [src/physics/vehicleSpec.ts:42](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/physics/vehicleSpec.ts#L42)

Escala da inércia de GUINADA (curva). `< 1` = carro mais ágil/leve pra virar (arcade);
`1` = físico (pode dar entendimento — vira a roda mas o carro custa a rodar). Default 1.
Só com `centerOfMass` definido. Editável ao vivo via `Vehicle.setMassProperties`.
