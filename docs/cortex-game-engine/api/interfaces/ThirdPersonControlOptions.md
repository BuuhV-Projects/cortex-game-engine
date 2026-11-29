[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / ThirdPersonControlOptions

# Interface: ThirdPersonControlOptions

Defined in: src/systems/ThirdPersonControlSystem.ts:17

Opções do [ThirdPersonControlSystem](../classes/ThirdPersonControlSystem.md) (porta o ThirdPersonController do Unity StarterAssets).

## Properties

### actions?

> `optional` **actions?**: [`InputActions`](../classes/InputActions.md) \| `null`

Defined in: src/systems/ThirdPersonControlSystem.ts:62

**Ações de input remapeáveis** (ADR-0164) — passe `game.actions` pra que
mover/olhar/correr/pular sigam os bindings que o jogador escolheu na tela
de Controles. Sem isso, valem as teclas fixas de sempre (WASD/setas,
Shift, Espaço, A e sticks), byte a byte. Passe `null` pra forçar o modo
fixo mesmo indo pelo `setupThirdPerson` (que injeta `game.actions`).

***

### cameraAvoid?

> `optional` **cameraAvoid?**: `boolean`

Defined in: src/systems/ThirdPersonControlSystem.ts:81

**Desvio da câmera** (SPEC-0625): sem espaço pro braço mínimo atrás do personagem
(colado na parede), a câmera gira rápido pro lado livre — no sentido em que o
jogador gira, nunca contra. Só no modo `free`. Default true.

***

### cameraDistance?

> `optional` **cameraDistance?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:27

Distância da câmera atrás do personagem (m). Default 5.5.

***

### cameraHeight?

> `optional` **cameraHeight?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:29

Altura do alvo que a câmera mira (m, acima dos pés). Default 1.5.

***

### faceCamera?

> `optional` **faceCamera?**: `boolean`

Defined in: src/systems/ThirdPersonControlSystem.ts:75

**Modo mira** (SPEC-0297): `true` faz o personagem encarar a direção da câmera
todo frame (strafe), em vez de virar pra onde anda. Default false. Mutável em
runtime via [ThirdPersonControlSystem.faceCamera](../classes/ThirdPersonControlSystem.md#facecamera).

***

### facingOffset?

> `optional` **facingOffset?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:33

Offset de orientação do modelo (rad) se o personagem nascer virado ao contrário. Default 0.

***

### initialPitch?

> `optional` **initialPitch?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:54

Pitch inicial da câmera (rad; positivo = de cima). Default 0.35.

***

### initialYaw?

> `optional` **initialYaw?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:52

Yaw inicial da câmera (rad). Default 0 (câmera atrás de +Z).

***

### invertLookY?

> `optional` **invertLookY?**: `boolean`

Defined in: src/systems/ThirdPersonControlSystem.ts:37

Inverte o eixo Y do stick direito (olhar). Default false.

***

### jumpBlocked?

> `optional` **jumpBlocked?**: () => `boolean`

Defined in: src/systems/ThirdPersonControlSystem.ts:43

Bloqueia o pulo quando `true` — ex.: há interação em alcance, então A vira "interagir".

#### Returns

`boolean`

***

### moveSpeed?

> `optional` **moveSpeed?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:19

Velocidade de caminhada (u/s). Default 2.0 (Unity MoveSpeed).

***

### orbit?

> `optional` **orbit?**: `"free"` \| `"locked"`

Defined in: src/systems/ThirdPersonControlSystem.ts:50

Modo da câmera: `free` (default) = orbital por mouse/stick (pointer lock);
`locked` = ângulo FIXO (yaw/pitch/distância) — câmera de perseguição elevada
estilo obstacle course (Fall Guys): segue o player sem o jogador pilotar.
Troque em runtime com [ThirdPersonControlSystem.setOrbit](../classes/ThirdPersonControlSystem.md#setorbit).

***

### padIndex?

> `optional` **padIndex?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:39

Slot do gamepad (0..3). Default 0.

***

### padLookSpeed?

> `optional` **padLookSpeed?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:35

Velocidade de orbita da câmera pelo stick direito do gamepad (rad/s). Default 2.6.

***

### pauseWhen?

> `optional` **pauseWhen?**: () => `boolean`

Defined in: src/systems/ThirdPersonControlSystem.ts:41

Pausa (ex.: `() => game.editorActive`). Quando true, não move/olha (mostra o corpo).

#### Returns

`boolean`

***

### rotationSmoothTime?

> `optional` **rotationSmoothTime?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:25

Suavização da rotação do personagem ao virar (s). Default 0.12 (Unity RotationSmoothTime).

***

### runThreshold?

> `optional` **runThreshold?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:31

Acima de qual velocidade troca walk→run (u/s). Default 3.5.

***

### sensitivity?

> `optional` **sensitivity?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:23

Sensibilidade do mouse (rad/px). Default 0.0022.

***

### shoulderOffset?

> `optional` **shoulderOffset?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:69

**Câmera de ombro** (m, SPEC-0297): desloca alvo e câmera ao longo da direita
da câmera (XZ). Positivo = ombro direito, e o personagem sai do centro da tela
(onde fica a mira de um jogo de tiro). Default 0. Mutável em runtime via
[ThirdPersonControlSystem.shoulderOffset](../classes/ThirdPersonControlSystem.md#shoulderoffset).

***

### sprintSpeed?

> `optional` **sprintSpeed?**: `number`

Defined in: src/systems/ThirdPersonControlSystem.ts:21

Velocidade de corrida com Shift (u/s). Default 5.335 (Unity SprintSpeed).
