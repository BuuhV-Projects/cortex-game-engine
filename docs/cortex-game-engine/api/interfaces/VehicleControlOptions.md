[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / VehicleControlOptions

# Interface: VehicleControlOptions

Defined in: src/systems/VehicleControlSystem.ts:12

Opções do [VehicleControlSystem](../classes/VehicleControlSystem.md).

## Properties

### actions?

> `optional` **actions?**: [`InputActions`](../classes/InputActions.md)

Defined in: src/systems/VehicleControlSystem.ts:105

**Ações de input remapeáveis** (ADR-0164) — passe `game.actions` pra dirigir
pelas ações `accelerate`/`brake`/`handbrake` + `moveLeft`/`moveRight`
(grupo `vehicle` da tela de Controles). Sem isso, valem RT/LT/stick e o
fallback WASD fixos.

***

### active?

> `optional` **active?**: () => `boolean`

Defined in: src/systems/VehicleControlSystem.ts:76

Só dirige/posiciona a câmera quando `true` (ex.: `() => car.driving`). Default sempre.

#### Returns

`boolean`

***

### autopilot?

> `optional` **autopilot?**: () => `boolean`

Defined in: src/systems/VehicleControlSystem.ts:91

**Piloto externo** (SPEC-0223) — quando `active()` é falso, o controlador
normalmente ESTACIONA o carro (motor 0 + freio de mão). Com `autopilot`
verdadeiro ele não escreve nada no veículo: motor, freio e esterço
definidos por outro código (uma IA, um replay) continuam valendo, e o
mundo avança igual. Ligar sem ninguém dirigindo deixa o carro em ponto
morto. Default `false`.

#### Returns

`boolean`

***

### camDistance?

> `optional` **camDistance?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:58

Câmera chase: distância e altura. Default 8 / 3.5.

***

### camFollowRate?

> `optional` **camFollowRate?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:72

Quão rápido a câmera recentra atrás ao dirigir (1/s). Default 2.

***

### camHeight?

> `optional` **camHeight?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:59

***

### camPitch?

> `optional` **camPitch?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:64

Inclinação inicial da chase cam (rad) acima do horizonte. A altura final é
`camHeight + camDistance·sin(camPitch)`. Default 0.32 (SPEC-0293).

***

### engineForce?

> `optional` **engineForce?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:14

Força do motor (N) com acelerador no talo. Default 5000.

***

### handbrakeForce?

> `optional` **handbrakeForce?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:24

Freio de mão (Espaço/A) — trava as rodas. Default 120 (mais forte que o freio normal).

***

### invertLookY?

> `optional` **invertLookY?**: `boolean`

Defined in: src/systems/VehicleControlSystem.ts:70

Inverte o eixo Y do olhar. Default false.

***

### lean?

> `optional` **lean?**: [`VehicleLeanOptions`](VehicleLeanOptions.md) & `object`

Defined in: src/systems/VehicleControlSystem.ts:56

**Inclinação visual** na curva (motos, SPEC-0735/ADR-0734): `object` é um nó FILHO do
`car` (ou o nome dele). Só gira esse nó; o corpo do Rapier fica de pé. Default sem inclinação.

#### Type Declaration

##### object

> **object**: `string` \| `Object3D`\<`Object3DEventMap`\>

***

### lookSensitivity?

> `optional` **lookSensitivity?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:66

Sensibilidade do mouse pra orbitar a câmera (rad/px). Default 0.0022.

***

### maxBrake?

> `optional` **maxBrake?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:22

Freio máximo (LT andando pra frente). Default 50.

***

### maxReverseSpeed?

> `optional` **maxReverseSpeed?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:18

Velocidade MÁXIMA de ré (m/s). Default 8.33 (~30 km/h).

***

### maxSpeedKmh?

> `optional` **maxSpeedKmh?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:20

Velocidade MÁXIMA pra frente (km/h) — limita o carro (e o ponteiro). Default sem limite.

***

### maxSteer?

> `optional` **maxSteer?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:33

Esterço máximo (rad). Default 0.7.

***

### padLookSpeed?

> `optional` **padLookSpeed?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:68

Velocidade de órbita pelo 2º stick (rad/s). Default 2.5.

***

### pauseWhen?

> `optional` **pauseWhen?**: () => `boolean`

Defined in: src/systems/VehicleControlSystem.ts:82

Pausa total (ex.: `() => game.editorActive`): o sistema não roda — sem input
nem passo de física. Lida a cada quadro, então pode ser trocada depois de
criado o sistema (SPEC-0306).

#### Returns

`boolean`

***

### recenterDelay?

> `optional` **recenterDelay?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:74

Tempo sem olhar (s) até começar a recentrar atrás. Default 1.2.

***

### reverseForce?

> `optional` **reverseForce?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:16

Força de ré (acelera de ré). Default `engineForce * 0.7`.

***

### rollingResistance?

> `optional` **rollingResistance?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:29

Freio de **resistência ao rolamento / freio-motor** aplicado ao soltar acelerador e
freio (senão o carro não desacelera). Default 4.

***

### steerSmooth?

> `optional` **steerSmooth?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:35

Suavização do esterço (1/s). Default 8.

***

### steerSpeedReduction?

> `optional` **steerSpeedReduction?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:40

Reduz o esterço na velocidade (0..1) — curva mais suave rápido, **anti-capotamento**.
Ex.: 0.5 = perde metade do esterço a partir de `steerSpeedRef`. Default 0.5.

***

### steerSpeedRef?

> `optional` **steerSpeedRef?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:42

Velocidade (m/s) em que a redução de esterço chega ao máximo. Default 28.

***

### stepPhysics?

> `optional` **stepPhysics?**: `boolean`

Defined in: src/systems/VehicleControlSystem.ts:98

Este sistema avança o mundo? Default `true`. Use `false` quando um
`VehicleArcadeSystem` já avança o mesmo `RapierPhysics` (vários carros na
cena): aqui sobra ler input, sincronizar a malha e posicionar a câmera —
sem isto o mundo avançaria duas vezes por frame (SPEC-0259).

***

### throttleSmooth?

> `optional` **throttleSmooth?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:31

Suavização do acelerador (1/s) — evita arranque brusco/empinada. Default 3.

***

### uprightDamping?

> `optional` **uprightDamping?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:46

Amortecimento da rolagem (anti-capotamento). Default 7.

***

### uprightStrength?

> `optional` **uprightStrength?**: `number`

Defined in: src/systems/VehicleControlSystem.ts:44

Força do estabilizador anti-capotamento (puxa o carro pra cima). 0 = desliga. Default 14.

***

### wheelObjects?

> `optional` **wheelObjects?**: `Object3D`\<`Object3DEventMap`\>[]

Defined in: src/systems/VehicleControlSystem.ts:51

Malhas das rodas (na ORDEM das rodas do veículo) — sincronizadas a cada frame
(suspensão sobe/desce, esterço, rolagem). Devem ser filhas do `car`.
