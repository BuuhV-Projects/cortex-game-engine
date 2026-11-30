[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / PbrTuning

# Interface: PbrTuning

Defined in: src/scene/pbrTuning.ts:8

**Ajuste PBR por objeto e por cena** (SPEC-0781). Campos opcionais de
`{ type: 'standard' }` (e do `materialDefaults` da cena) que dosam o PBR do
material ORIGINAL do modelo. Ausente = sem mudança.

## Properties

### anisotropy?

> `optional` **anisotropy?**: `number`

Defined in: src/scene/pbrTuning.ts:20

Anisotropia das texturas do material — cor, normal, ORM, emissiva (valor).

***

### aoMapIntensity?

> `optional` **aoMapIntensity?**: `number`

Defined in: src/scene/pbrTuning.ts:18

Força da oclusão do `aoMap`, quando o modelo tem (valor).

***

### envMapIntensity?

> `optional` **envMapIntensity?**: `number`

Defined in: src/scene/pbrTuning.ts:16

Intensidade do reflexo do ambiente (valor, não multiplicador).

***

### metalness?

> `optional` **metalness?**: `number`

Defined in: src/scene/pbrTuning.ts:12

Multiplica a metalicidade original; resultado em [0, 1].

***

### normalScale?

> `optional` **normalScale?**: `number`

Defined in: src/scene/pbrTuning.ts:14

Multiplica o `normalScale` original (força do relevo).

***

### roughness?

> `optional` **roughness?**: `number`

Defined in: src/scene/pbrTuning.ts:10

Multiplica a rugosidade original (fator, e portanto o mapa ORM); resultado em [0, 1].
