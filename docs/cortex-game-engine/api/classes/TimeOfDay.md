[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / TimeOfDay

# Class: TimeOfDay

Defined in: [src/scene/TimeOfDay.ts:110](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L110)

Hora do dia aplicada na cena: sol de dia e lua de noite na MESMA `DirectionalLight`, hemisfério, neblina
linear, exposição, `environmentIntensity`/`backgroundIntensity` e, com `postfx`, neblina de altura e raios.

- Hora travada (`{ lockedHour }`): aplica uma vez; `update` só reaplica a neblina linear se a `Fog` ainda não
  existia (o editor a tira da cena enquanto está ativo, SPEC-0804).
- Ciclo (`{ cycleSeconds }`): chame `update(dt)` por quadro; o dia dá a volta em `cycleSeconds`.

`scene.fog` só é escrita se já for uma `Fog` (linear): crie-a antes, com a cor/near/far que quiser.
O `ambient` (opcional em `lighting`) é escalado por `ambientScale`. No host nativo com o renderer próprio,
o hemisfério reaplica o preenchimento ambiente do `setupOutdoorLighting` (SPEC-0645), também escalado, e a
exposição vai pelo composite do host só se o tone mapping do preset já estiver ligado lá.

## Example

```ts
const lighting = setupOutdoorLighting(renderer, scene)
scene.getThreeScene().fog = new Fog(0xbfd8ea, 60, 500)
const time = new TimeOfDay({ lighting, scene, renderer, mode: { cycleSeconds: 180 } })
game.onUpdate((dt) => time.update(dt))
```

## Constructors

### Constructor

> **new TimeOfDay**(`options`): `TimeOfDay`

Defined in: [src/scene/TimeOfDay.ts:135](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L135)

#### Parameters

##### options

[`TimeOfDayOptions`](../interfaces/TimeOfDayOptions.md)

#### Returns

`TimeOfDay`

## Accessors

### hour

#### Get Signature

> **get** **hour**(): `number`

Defined in: [src/scene/TimeOfDay.ts:155](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L155)

Hora atual, em [0, 24).

##### Returns

`number`

***

### locked

#### Get Signature

> **get** **locked**(): `boolean`

Defined in: [src/scene/TimeOfDay.ts:160](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L160)

Está em hora travada?

##### Returns

`boolean`

***

### sample

#### Get Signature

> **get** **sample**(): `Readonly`\<[`TimeOfDaySample`](../interfaces/TimeOfDaySample.md)\>

Defined in: [src/scene/TimeOfDay.ts:165](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L165)

Últimos valores aplicados (só leitura; reusado a cada quadro).

##### Returns

`Readonly`\<[`TimeOfDaySample`](../interfaces/TimeOfDaySample.md)\>

## Methods

### setHour()

> **setHour**(`hour`): `void`

Defined in: [src/scene/TimeOfDay.ts:184](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L184)

Vai para a hora `hour` e aplica. Em hora travada, troca a trava; no ciclo, o ciclo segue dali.

#### Parameters

##### hour

`number`

#### Returns

`void`

***

### update()

> **update**(`dt`): `void`

Defined in: [src/scene/TimeOfDay.ts:173](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/TimeOfDay.ts#L173)

Avança o ciclo `dt` segundos e reaplica. Em hora travada não avança: só reaplica os valores de cena enquanto a
`Fog` linear não existir (SPEC-0804).

#### Parameters

##### dt

`number`

#### Returns

`void`
