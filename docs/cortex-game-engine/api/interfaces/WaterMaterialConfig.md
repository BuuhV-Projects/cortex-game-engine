[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / WaterMaterialConfig

# Interface: WaterMaterialConfig

Defined in: src/scene/waterMaterialConfig.ts:12

Material de água por objeto (data-driven; ver `WaterSurfaceOptions` para cada campo).

## Properties

### choppy?

> `optional` **choppy?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:24

***

### clarity?

> `optional` **clarity?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:19

***

### color?

> `optional` **color?**: `ColorRepresentation`

Defined in: src/scene/waterMaterialConfig.ts:14

***

### deepColor?

> `optional` **deepColor?**: `ColorRepresentation`

Defined in: src/scene/waterMaterialConfig.ts:15

***

### depth?

> `optional` **depth?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:18

Profundidade no eixo do rio (m).

***

### detailScale?

> `optional` **detailScale?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:29

***

### detailStrength?

> `optional` **detailStrength?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:30

***

### flow?

> `optional` **flow?**: [`FlowPoint`](../type-aliases/FlowPoint.md)[]

Defined in: src/scene/waterMaterialConfig.ts:43

Traçado do rio, [x, z] no espaço local da malha, da nascente para a foz.

***

### flowFoam?

> `optional` **flowFoam?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:33

Flocos de espuma levados pela correnteza (0–1).

***

### flowSpeed?

> `optional` **flowSpeed?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:28

Velocidade da correnteza (m/s), no sentido do traçado.

***

### foam?

> `optional` **foam?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:20

***

### foamColor?

> `optional` **foamColor?**: `ColorRepresentation`

Defined in: src/scene/waterMaterialConfig.ts:16

***

### reflection?

> `optional` **reflection?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:35

Reflexo da cena (0–1, SPEC-0812); 0 = desligado.

***

### refraction?

> `optional` **refraction?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:37

Refração do fundo (SPEC-0812); 0 = desligado.

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:31

***

### shoreFade?

> `optional` **shoreFade?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:39

Transição da margem: espessura (m) em que a superfície nasce (SPEC-0812 §Margem); 0 = desligado.

***

### slopeFoam?

> `optional` **slopeFoam?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:41

Espuma pela inclinação da malha (0–1, SPEC-0818); 0 = desligado.

***

### type

> **type**: `"realisticWater"`

Defined in: src/scene/waterMaterialConfig.ts:13

***

### waveCount?

> `optional` **waveCount?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:23

***

### waveHeight?

> `optional` **waveHeight?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:21

***

### waveLength?

> `optional` **waveLength?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:22

***

### waveSpeed?

> `optional` **waveSpeed?**: `number`

Defined in: src/scene/waterMaterialConfig.ts:25

***

### windDirection?

> `optional` **windDirection?**: \[`number`, `number`\]

Defined in: src/scene/waterMaterialConfig.ts:26
