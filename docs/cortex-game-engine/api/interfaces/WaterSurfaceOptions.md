[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterSurfaceOptions

# Interface: WaterSurfaceOptions

Defined in: src/scene/WaterSurfaceMaterial.ts:37

Opções da superfície (todas opcionais; SPEC-0808).

## Extended by

- [`RealisticWaterOptions`](RealisticWaterOptions.md)

## Properties

### choppy?

> `optional` **choppy?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:57

Agudez das cristas, de 0 a 1.

***

### clarity?

> `optional` **clarity?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:45

Transparência: maior = enxerga mais fundo (divide a absorção).

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: src/scene/WaterSurfaceMaterial.ts:39

Cor da água rasa (vista sobre o fundo claro).

***

### deepColor?

> `optional` **deepColor?**: `ColorRepresentation`

Defined in: src/scene/WaterSurfaceMaterial.ts:41

Cor da água funda.

***

### depth?

> `optional` **depth?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:43

Profundidade da coluna d'água no meio do rio ou no mar aberto (m).

***

### detailScale?

> `optional` **detailScale?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:65

Escala do detalhe (ondulação fina): maior = ondulação menor.

***

### detailStrength?

> `optional` **detailStrength?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:67

Força do detalhe na normal.

***

### flow?

> `optional` **flow?**: `boolean`

Defined in: src/scene/WaterSurfaceMaterial.ts:73

`true` = lê o atributo `waterFlow` da geometria (rio com traçado, ver `applyWaterFlow`).

***

### flowFoam?

> `optional` **flowFoam?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:71

Flocos de espuma levados pela correnteza (só com `flow`), de 0 a 1.

***

### flowSpeed?

> `optional` **flowSpeed?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:63

Velocidade da correnteza (m/s): o detalhe anda no sentido do traçado (rio) ou do vento (mar).

***

### foam?

> `optional` **foam?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:49

Quantidade de espuma, de 0 a 1.

***

### foamColor?

> `optional` **foamColor?**: `ColorRepresentation`

Defined in: src/scene/WaterSurfaceMaterial.ts:47

Cor da espuma.

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:69

Rugosidade do brilho do sol (tamanho do reflexo).

***

### waveCount?

> `optional` **waveCount?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:55

Ondas somadas, de 0 a [WATER\_MAX\_WAVES](../variables/WATER_MAX_WAVES.md).

***

### waveHeight?

> `optional` **waveHeight?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:51

Amplitude da maior onda (m). 0 = sem ondas (o padrão, bom para rio).

***

### waveLength?

> `optional` **waveLength?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:53

Comprimento da maior onda (m).

***

### waveSpeed?

> `optional` **waveSpeed?**: `number`

Defined in: src/scene/WaterSurfaceMaterial.ts:59

Multiplicador da velocidade das ondas.

***

### windDirection?

> `optional` **windDirection?**: \[`number`, `number`\]

Defined in: src/scene/WaterSurfaceMaterial.ts:61

Direção do vento no plano XZ (as ondas e o detalhe do mar andam por ela).
