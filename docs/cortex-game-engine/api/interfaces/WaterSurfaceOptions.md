[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterSurfaceOptions

# Interface: WaterSurfaceOptions

Defined in: src/scene/WaterSurfaceMaterial.ts:42

Opções da superfície (todas opcionais; SPEC-0808).

## Extended by

- [`RealisticWaterOptions`](RealisticWaterOptions.md)

## Properties

### choppy?

> `optional` **choppy?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:62

Agudez das cristas, de 0 a 1.

***

### clarity?

> `optional` **clarity?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:50

Transparência: maior = enxerga mais fundo (divide a absorção).

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: src/scene/WaterSurfaceMaterial.ts:44

Cor da água rasa (vista sobre o fundo claro).

***

### deepColor?

> `optional` **deepColor?**: `ColorRepresentation`

Defined in: src/scene/WaterSurfaceMaterial.ts:46

Cor da água funda.

***

### depth?

> `optional` **depth?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:48

Profundidade da coluna d'água no meio do rio ou no mar aberto (m).

***

### detailScale?

> `optional` **detailScale?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:70

Escala do detalhe (ondulação fina): maior = ondulação menor.

***

### detailStrength?

> `optional` **detailStrength?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:72

Força do detalhe na normal.

***

### flow?

> `optional` **flow?**: `boolean`

Defined in: src/scene/WaterSurfaceMaterial.ts:78

`true` = lê o atributo `waterFlow` da geometria (rio com traçado, ver `applyWaterFlow`).

***

### flowFoam?

> `optional` **flowFoam?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:76

Flocos de espuma levados pela correnteza (só com `flow`), de 0 a 1.

***

### flowSpeed?

> `optional` **flowSpeed?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:68

Velocidade da correnteza (m/s): o detalhe anda no sentido do traçado (rio) ou do vento (mar).

***

### foam?

> `optional` **foam?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:54

Quantidade de espuma, de 0 a 1.

***

### foamColor?

> `optional` **foamColor?**: `ColorRepresentation`

Defined in: src/scene/WaterSurfaceMaterial.ts:52

Cor da espuma.

***

### reflection?

> `optional` **reflection?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:85

Reflexo da cena sobre o gradiente do céu, de 0 a 1 (SPEC-0812). 0 = desligado (o padrão). Exige PostFX: sem o alvo
da cena, a água desenha como sem a opção. Com `reflection` ou `refraction` > 0 ao criar, o material nasce com a
variante de tela; mudar `rows.screen.value` depois ajusta a força, mas não liga a variante num material criado sem
ela.

***

### refraction?

> `optional` **refraction?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:89

Refração do fundo (distorção pela normal; a espessura passa a ser a real). 0 = desligado (o padrão). Exige PostFX.

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:74

Rugosidade do brilho do sol (tamanho do reflexo).

***

### shoreFade?

> `optional` **shoreFade?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:94

Transição da margem (SPEC-0812 §Margem): espessura (m) em que reflexo, brilho e opacidade nascem aos poucos, e a
borda vira chão molhado em vez de uma linha. 0 = desligado (o padrão). Não precisa de PostFX.

***

### waveCount?

> `optional` **waveCount?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:60

Ondas somadas, de 0 a [WATER\_MAX\_WAVES](../variables/WATER_MAX_WAVES.md).

***

### waveHeight?

> `optional` **waveHeight?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:56

Amplitude da maior onda (m). 0 = sem ondas (o padrão, bom para rio).

***

### waveLength?

> `optional` **waveLength?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:58

Comprimento da maior onda (m).

***

### waveSpeed?

> `optional` **waveSpeed?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:64

Multiplicador da velocidade das ondas.

***

### windDirection?

> `optional` **windDirection?**: \[`number`, `number`\]

Defined in: src/scene/WaterSurfaceMaterial.ts:66

Direção do vento no plano XZ (as ondas e o detalhe do mar andam por ela).
