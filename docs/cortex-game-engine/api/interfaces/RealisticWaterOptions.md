[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / RealisticWaterOptions

# Interface: RealisticWaterOptions

Defined in: [src/scene/RealisticWater.ts:13](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L13)

Opções do [RealisticWater](../classes/RealisticWater.md): as da superfície e as do plano.

## Extends

- [`WaterSurfaceOptions`](WaterSurfaceOptions.md)

## Properties

### camera?

> `optional` **camera?**: `PerspectiveCamera` \| `OrthographicCamera`

Defined in: [src/scene/RealisticWater.ts:21](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L21)

Câmera que o plano segue (mar "infinito"). Omita para um plano fixo.

***

### choppy?

> `optional` **choppy?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:65](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L65)

Agudez das cristas, de 0 a 1.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`choppy`](WaterSurfaceOptions.md#choppy)

***

### clarity?

> `optional` **clarity?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:53](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L53)

Transparência: maior = enxerga mais fundo (divide a absorção).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`clarity`](WaterSurfaceOptions.md#clarity)

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: [src/scene/WaterSurfaceMaterial.ts:47](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L47)

Cor da água rasa (vista sobre o fundo claro).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`color`](WaterSurfaceOptions.md#color)

***

### deepColor?

> `optional` **deepColor?**: `ColorRepresentation`

Defined in: [src/scene/WaterSurfaceMaterial.ts:49](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L49)

Cor da água funda.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`deepColor`](WaterSurfaceOptions.md#deepcolor)

***

### depth?

> `optional` **depth?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:51](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L51)

Profundidade da coluna d'água no meio do rio ou no mar aberto (m).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`depth`](WaterSurfaceOptions.md#depth)

***

### detailScale?

> `optional` **detailScale?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:73](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L73)

Escala do detalhe (ondulação fina): maior = ondulação menor.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`detailScale`](WaterSurfaceOptions.md#detailscale)

***

### detailStrength?

> `optional` **detailStrength?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L75)

Força do detalhe na normal.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`detailStrength`](WaterSurfaceOptions.md#detailstrength)

***

### flow?

> `optional` **flow?**: `boolean`

Defined in: [src/scene/WaterSurfaceMaterial.ts:81](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L81)

`true` = lê o atributo `waterFlow` da geometria (rio com traçado, ver `applyWaterFlow`).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`flow`](WaterSurfaceOptions.md#flow)

***

### flowFoam?

> `optional` **flowFoam?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:79](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L79)

Flocos de espuma levados pela correnteza (só com `flow`), de 0 a 1.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`flowFoam`](WaterSurfaceOptions.md#flowfoam)

***

### flowSpeed?

> `optional` **flowSpeed?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:71](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L71)

Velocidade da correnteza (m/s): o detalhe anda no sentido do traçado (rio) ou do vento (mar).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`flowSpeed`](WaterSurfaceOptions.md#flowspeed)

***

### foam?

> `optional` **foam?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:57](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L57)

Quantidade de espuma, de 0 a 1.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`foam`](WaterSurfaceOptions.md#foam)

***

### foamColor?

> `optional` **foamColor?**: `ColorRepresentation`

Defined in: [src/scene/WaterSurfaceMaterial.ts:55](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L55)

Cor da espuma.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`foamColor`](WaterSurfaceOptions.md#foamcolor)

***

### follow?

> `optional` **follow?**: `boolean`

Defined in: [src/scene/RealisticWater.ts:23](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L23)

Seguir a câmera (requer `camera`). Default `true`.

***

### reflection?

> `optional` **reflection?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:88](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L88)

Reflexo da cena sobre o gradiente do céu, de 0 a 1 (SPEC-0812). 0 = desligado (o padrão). Exige PostFX: sem o alvo
da cena, a água desenha como sem a opção. Com `reflection` ou `refraction` > 0 ao criar, o material nasce com a
variante de tela; mudar `rows.screen.value` depois ajusta a força, mas não liga a variante num material criado sem
ela.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`reflection`](WaterSurfaceOptions.md#reflection)

***

### refraction?

> `optional` **refraction?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:92](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L92)

Refração do fundo (distorção pela normal; a espessura passa a ser a real). 0 = desligado (o padrão). Exige PostFX.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`refraction`](WaterSurfaceOptions.md#refraction)

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:77](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L77)

Rugosidade do brilho do sol (tamanho do reflexo).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`roughness`](WaterSurfaceOptions.md#roughness)

***

### segments?

> `optional` **segments?**: `number`

Defined in: [src/scene/RealisticWater.ts:17](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L17)

Subdivisões por lado (a onda é por vértice). Default `200`.

***

### shoreFade?

> `optional` **shoreFade?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:97](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L97)

Transição da margem (SPEC-0812 §Margem): espessura (m) em que reflexo, brilho e opacidade nascem aos poucos, e a
borda vira chão molhado em vez de uma linha. 0 = desligado (o padrão). Não precisa de PostFX.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`shoreFade`](WaterSurfaceOptions.md#shorefade)

***

### shoreWidth?

> `optional` **shoreWidth?**: `number`

Defined in: [src/scene/RealisticWater.ts:25](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L25)

Largura da faixa rasa e com espuma no contorno da costa (m). Default `4`.

***

### size?

> `optional` **size?**: `number`

Defined in: [src/scene/RealisticWater.ts:15](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L15)

Lado do plano (m). Default `1600`.

***

### slopeFoam?

> `optional` **slopeFoam?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:103](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L103)

Espuma pela inclinação da malha (SPEC-0818), de 0 a 1. 0 = desligado (o padrão). A água que cai (cachoeira,
corredeira) espuma sozinha, crescendo de ~20° a ~50° de inclinação, sem cortar a lâmina em outro nó. Não depende de
`foam`. Lê a normal da geometria.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`slopeFoam`](WaterSurfaceOptions.md#slopefoam)

***

### touches?

> `optional` **touches?**: `boolean`

Defined in: [src/scene/WaterSurfaceMaterial.ts:108](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L108)

A superfície reage a toques (SPEC-0838): anéis de onda e espuma onde o jogo chamar [touchWater](../functions/touchWater.md). `false` =
desligado (o padrão), e nada entra no shader.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`touches`](WaterSurfaceOptions.md#touches)

***

### waveCount?

> `optional` **waveCount?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:63](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L63)

Ondas somadas, de 0 a [WATER\_MAX\_WAVES](../variables/WATER_MAX_WAVES.md).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`waveCount`](WaterSurfaceOptions.md#wavecount)

***

### waveHeight?

> `optional` **waveHeight?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:59](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L59)

Amplitude da maior onda (m). 0 = sem ondas (o padrão, bom para rio).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`waveHeight`](WaterSurfaceOptions.md#waveheight)

***

### waveLength?

> `optional` **waveLength?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:61](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L61)

Comprimento da maior onda (m).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`waveLength`](WaterSurfaceOptions.md#wavelength)

***

### waveSpeed?

> `optional` **waveSpeed?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:67](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L67)

Multiplicador da velocidade das ondas.

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`waveSpeed`](WaterSurfaceOptions.md#wavespeed)

***

### windDirection?

> `optional` **windDirection?**: \[`number`, `number`\]

Defined in: [src/scene/WaterSurfaceMaterial.ts:69](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L69)

Direção do vento no plano XZ (as ondas e o detalhe do mar andam por ela).

#### Inherited from

[`WaterSurfaceOptions`](WaterSurfaceOptions.md).[`windDirection`](WaterSurfaceOptions.md#winddirection)

***

### y?

> `optional` **y?**: `number`

Defined in: [src/scene/RealisticWater.ts:19](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/RealisticWater.ts#L19)

Altura (Y) do nível médio. Default `0`.
