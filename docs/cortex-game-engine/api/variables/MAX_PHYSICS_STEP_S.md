[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / MAX\_PHYSICS\_STEP\_S

# Variable: MAX\_PHYSICS\_STEP\_S

> `const` **MAX\_PHYSICS\_STEP\_S**: `number`

Defined in: src/physics/RapierPhysics.ts:140

Maior passo de [RapierPhysics.advance](../classes/RapierPhysics.md#advance) (s). Acima disso a suspensão
raycast perde estabilidade; é também o timestep padrão do Rapier, então a
60 fps nada muda.
