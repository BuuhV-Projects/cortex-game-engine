[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / NativeModelDef

# Interface: NativeModelDef

Defined in: [src/render/native/models/NativeModel.ts:49](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L49)

## Properties

### attributeTypes?

> `readonly` `optional` **attributeTypes?**: `Readonly`\<`Record`\<`string`, `string`\>\>

Defined in: [src/render/native/models/NativeModel.ts:66](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L66)

WGSL type of each own attribute of the model, by geometry attribute name (a game WGSL, SPEC-0565):
e.g. `{ instancePaint: 'vec3<f32>', paintMask: 'f32' }`. An `InstancedBufferAttribute` is per instance.

***

### name

> `readonly` **name**: `string`

Defined in: [src/render/native/models/NativeModel.ts:51](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L51)

Name the classifier gives (`unlit`, `lambert`, …, or `wgsl:<game material>`).

***

### paramFloats

> `readonly` **paramFloats**: `number`

Defined in: [src/render/native/models/NativeModel.ts:70](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L70)

Floats of the material params block (a multiple of 4: std140 rows); starts with the color rgb.

## Methods

### attributes()

> **attributes**(`variant`): readonly `string`[]

Defined in: [src/render/native/models/NativeModel.ts:61](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L61)

Vertex attributes the variant reads, in location order (`position` first): the
[VertexSemantic](../type-aliases/VertexSemantic.md)s, or a geometry attribute named in [attributeTypes](#attributetypes).

#### Parameters

##### variant

readonly `string`[]

#### Returns

readonly `string`[]

***

### sceneCopy()?

> `optional` **sceneCopy**(`variant`): `boolean`

Defined in: [src/render/native/models/NativeModel.ts:80](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L80)

The variant reads the scene copy (SPEC-0812): the list captures it before the draw. Absent = no.

#### Parameters

##### variant

readonly `string`[]

#### Returns

`boolean`

***

### textures()

> **textures**(`material`, `variant`): readonly `unknown`[]

Defined in: [src/render/native/models/NativeModel.ts:78](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L78)

Textures bound in group 2 after the params UBO, one sampler + texture pair each, visible in the
vertex and fragment stages. A `FloatType` texture (a `DataTexture` of per-instance data) is
bound `unfilterable-float` with a `non-filtering` sampler: read it with `textureLoad`.

#### Parameters

##### material

`Material`

##### variant

readonly `string`[]

#### Returns

readonly `unknown`[]

***

### variant()

> **variant**(`c`, `object`, `material`): `string`[] \| `null`

Defined in: [src/render/native/models/NativeModel.ts:56](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L56)

Variant key for the MATERIAL features (the core already removed and checked the
object/pipeline ones), or `null` = refused (the three keeps the object).

#### Parameters

##### c

`Classification` & `object`

##### object

`Object3D`

##### material

`Material`

#### Returns

`string`[] \| `null`

***

### wgsl()

> **wgsl**(`variant`): `string`

Defined in: [src/render/native/models/NativeModel.ts:68](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L68)

WGSL of the variant: a `vs(vin : VIn) -> …` and an `fs`, against `coreWgsl`.

#### Parameters

##### variant

readonly `string`[]

#### Returns

`string`

***

### writeParams()

> **writeParams**(`material`, `out`): `void`

Defined in: [src/render/native/models/NativeModel.ts:72](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/render/native/models/NativeModel.ts#L72)

Writes the material params into `out` (the snapshot that detects a change, too).

#### Parameters

##### material

`Material`

##### out

`Float32Array`

#### Returns

`void`
