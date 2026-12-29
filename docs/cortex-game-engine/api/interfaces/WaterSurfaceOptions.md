[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterSurfaceOptions

# Interface: WaterSurfaceOptions

Defined in: [src/scene/WaterSurfaceMaterial.ts:45](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L45)

Opções da superfície (todas opcionais; SPEC-0808).

## Extended by

- [`RealisticWaterOptions`](RealisticWaterOptions.md)

## Properties

### choppy?

> `optional` **choppy?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:65](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L65)

Agudez das cristas, de 0 a 1.

***

### clarity?

> `optional` **clarity?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:53](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L53)

Transparência: maior = enxerga mais fundo (divide a absorção).

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: [src/scene/WaterSurfaceMaterial.ts:47](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L47)

Cor da água rasa (vista sobre o fundo claro).

***

### deepColor?

> `optional` **deepColor?**: `ColorRepresentation`

Defined in: [src/scene/WaterSurfaceMaterial.ts:49](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L49)

Cor da água funda.

***

### depth?

> `optional` **depth?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:51](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L51)

Profundidade da coluna d'água no meio do rio ou no mar aberto (m).

***

### detailScale?

> `optional` **detailScale?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:73](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L73)

Escala do detalhe (ondulação fina): maior = ondulação menor.

***

### detailStrength?

> `optional` **detailStrength?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:75](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L75)

Força do detalhe na normal.

***

### flow?

> `optional` **flow?**: `boolean`

Defined in: [src/scene/WaterSurfaceMaterial.ts:81](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L81)

`true` = lê o atributo `waterFlow` da geometria (rio com traçado, ver `applyWaterFlow`).

***

### flowFoam?

> `optional` **flowFoam?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:79](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L79)

Flocos de espuma levados pela correnteza (só com `flow`), de 0 a 1.

***

### flowSpeed?

> `optional` **flowSpeed?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:71](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L71)

Velocidade da correnteza (m/s): o detalhe anda no sentido do traçado (rio) ou do vento (mar).

***

### foam?

> `optional` **foam?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:57](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L57)

Quantidade de espuma, de 0 a 1.

***

### foamColor?

> `optional` **foamColor?**: `ColorRepresentation`

Defined in: [src/scene/WaterSurfaceMaterial.ts:55](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L55)

Cor da espuma.

***

### reflection?

> `optional` **reflection?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:88](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L88)

Reflexo da cena sobre o gradiente do céu, de 0 a 1 (SPEC-0812). 0 = desligado (o padrão). Exige PostFX: sem o alvo
da cena, a água desenha como sem a opção. Com `reflection` ou `refraction` > 0 ao criar, o material nasce com a
variante de tela; mudar `rows.screen.value` depois ajusta a força, mas não liga a variante num material criado sem
ela.

***

### refraction?

> `optional` **refraction?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:92](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L92)

Refração do fundo (distorção pela normal; a espessura passa a ser a real). 0 = desligado (o padrão). Exige PostFX.

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:77](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L77)

Rugosidade do brilho do sol (tamanho do reflexo).

***

### shoreFade?

> `optional` **shoreFade?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:97](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L97)

Transição da margem (SPEC-0812 §Margem): espessura (m) em que reflexo, brilho e opacidade nascem aos poucos, e a
borda vira chão molhado em vez de uma linha. 0 = desligado (o padrão). Não precisa de PostFX.

***

### slopeFoam?

> `optional` **slopeFoam?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:103](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L103)

Espuma pela inclinação da malha (SPEC-0818), de 0 a 1. 0 = desligado (o padrão). A água que cai (cachoeira,
corredeira) espuma sozinha, crescendo de ~20° a ~50° de inclinação, sem cortar a lâmina em outro nó. Não depende de
`foam`. Lê a normal da geometria.

***

### touches?

> `optional` **touches?**: `boolean`

Defined in: [src/scene/WaterSurfaceMaterial.ts:108](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L108)

A superfície reage a toques (SPEC-0838): anéis de onda e espuma onde o jogo chamar [touchWater](../functions/touchWater.md). `false` =
desligado (o padrão), e nada entra no shader.

***

### waveCount?

> `optional` **waveCount?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:63](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L63)

Ondas somadas, de 0 a [WATER\_MAX\_WAVES](../variables/WATER_MAX_WAVES.md).

***

### waveHeight?

> `optional` **waveHeight?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:59](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L59)

Amplitude da maior onda (m). 0 = sem ondas (o padrão, bom para rio).

***

### waveLength?

> `optional` **waveLength?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:61](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L61)

Comprimento da maior onda (m).

***

### waveSpeed?

> `optional` **waveSpeed?**: `number`

Defined in: [src/scene/WaterSurfaceMaterial.ts:67](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L67)

Multiplicador da velocidade das ondas.

***

### windDirection?

> `optional` **windDirection?**: \[`number`, `number`\]

Defined in: [src/scene/WaterSurfaceMaterial.ts:69](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/WaterSurfaceMaterial.ts#L69)

Direção do vento no plano XZ (as ondas e o detalhe do mar andam por ela).
