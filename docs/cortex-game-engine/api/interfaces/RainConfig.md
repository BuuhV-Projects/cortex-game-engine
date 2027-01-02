[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / RainConfig

# Interface: RainConfig

Defined in: [src/core/postfx/rain.ts:28](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L28)

Ajustes da chuva.

## Properties

### amount?

> `optional` **amount?**: `number`

Defined in: [src/core/postfx/rain.ts:32](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L32)

Quanto chove fora das zonas, 0 a 1.

#### Default

```ts
1
```

***

### backAmount?

> `optional` **backAmount?**: `number`

Defined in: [src/core/postfx/rain.ts:38](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L38)

Quanto chove no fundo, 0 a 1.

#### Default

```ts
1
```

***

### backDistance?

> `optional` **backDistance?**: `number`

Defined in: [src/core/postfx/rain.ts:36](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L36)

Além desta distância da câmera (m) vale `backAmount`, sem olhar as zonas.

#### Default

```ts
sem fundo
```

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: [src/core/postfx/rain.ts:42](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L42)

Cor dos fios (linear da cena).

#### Default

```ts
0xd5e2e8
```

***

### cover?

> `optional` **cover?**: [`RainCover`](RainCover.md) \| `null`

Defined in: [src/core/postfx/rain.ts:40](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L40)

Guarda-chuva; `null` tira.

#### Default

```ts
nenhum
```

***

### far?

> `optional` **far?**: `number`

Defined in: [src/core/postfx/rain.ts:56](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L56)

Distância (m) da última camada.

#### Default

```ts
12
```

***

### length?

> `optional` **length?**: `number`

Defined in: [src/core/postfx/rain.ts:48](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L48)

Comprimento do fio (m).

#### Default

```ts
0.3
```

***

### near?

> `optional` **near?**: `number`

Defined in: [src/core/postfx/rain.ts:54](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L54)

Distância (m) da primeira camada.

#### Default

```ts
1.2
```

***

### opacity?

> `optional` **opacity?**: `number`

Defined in: [src/core/postfx/rain.ts:44](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L44)

Força, 0 a 1; 0 desliga.

#### Default

```ts
0.6
```

***

### slant?

> `optional` **slant?**: `number`

Defined in: [src/core/postfx/rain.ts:52](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L52)

Metros para o lado (direita da câmera) a cada metro que cai.

#### Default

```ts
0
```

***

### speed?

> `optional` **speed?**: `number`

Defined in: [src/core/postfx/rain.ts:46](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L46)

Queda (m/s).

#### Default

```ts
8
```

***

### time?

> `optional` **time?**: `number`

Defined in: [src/core/postfx/rain.ts:30](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L30)

Relógio da chuva (s): quem o anda é o jogo.

#### Default

```ts
0
```

***

### width?

> `optional` **width?**: `number`

Defined in: [src/core/postfx/rain.ts:50](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L50)

Largura do fio, em fração da altura da tela.

#### Default

```ts
0.0014
```

***

### zones?

> `optional` **zones?**: readonly [`RainZone`](RainZone.md)[]

Defined in: [src/core/postfx/rain.ts:34](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/core/postfx/rain.ts#L34)

Até [MAX\_RAIN\_ZONES](../variables/MAX_RAIN_ZONES.md) faixas; vence a primeira que contém o fio.

#### Default

```ts
nenhuma
```
