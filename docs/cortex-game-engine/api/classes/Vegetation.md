[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / Vegetation

# Class: Vegetation

Defined in: [src/scene/Vegetation.ts:87](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L87)

**Vegetação instanciada** (SPEC-0077): espalha muitas cópias de um modelo (árvore,
grama, arbusto…) numa única malha por geometria via InstancedMesh — aguenta
milhares de instâncias com um draw call por sub-malha. As instâncias são **dado**
(`[x,y,z,rotY,scale]`), espalhadas pelo pincel do editor e persistidas no overlay.

Recebe um `source` (o `Object3D` do `.glb` ou um placeholder de [makePlaceholderVegetation](../functions/makePlaceholderVegetation.md));
coleta cada sub-malha (geometria+material, com a transform relativa ao root) e cria
uma InstancedMesh por sub-malha. Cada instância aplica
`T(pos)·Ry(rot)·S(scale)` por cima da transform local da sub-malha (modelos com tronco
+ copa separados mantêm o layout).

## Examples

```ts
const veg = new Vegetation(treeObject)
scene.add(veg.group)
veg.add(10, 0, 5, 0, 1.2) // uma árvore em (10,5), escala 1.2
```

```ts
// Escrita sem cópia (SPEC-0675): o buffer do chamador vira o armazenamento.
const data = new Float32Array(1900 * FLOATS_PER_INSTANCE)
veg.adoptInstances(data, 0)
veg.writeInstances(0, cell) // só a faixa [0, cell.length/5) sobe
```

## Constructors

### Constructor

> **new Vegetation**(`source`, `capacity?`): `Vegetation`

Defined in: [src/scene/Vegetation.ts:119](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L119)

`capacity` = máximo de instâncias (buffer pré-alocado). Default 8192.

#### Parameters

##### source

`Object3D`

##### capacity?

`number` = `8192`

#### Returns

`Vegetation`

## Properties

### group

> `readonly` **group**: `Group`\<`Object3DEventMap`\>

Defined in: [src/scene/Vegetation.ts:89](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L89)

Adicione à cena. Contém as InstancedMesh (uma por sub-malha do modelo).

## Accessors

### count

#### Get Signature

> **get** **count**(): `number`

Defined in: [src/scene/Vegetation.ts:220](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L220)

Número de instâncias espalhadas.

##### Returns

`number`

***

### distanceCull

#### Get Signature

> **get** **distanceCull**(): `Readonly`\<[`VegetationCull`](../interfaces/VegetationCull.md)\> \| `null`

Defined in: [src/scene/Vegetation.ts:455](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L455)

O corte atual, ou `null` (desenha todas).

##### Returns

`Readonly`\<[`VegetationCull`](../interfaces/VegetationCull.md)\> \| `null`

***

### instanceData

#### Get Signature

> **get** **instanceData**(): `Readonly`\<`ArrayLike`\<`number`\>\>

Defined in: [src/scene/Vegetation.ts:228](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L228)

O armazenamento atual (`[x,y,z,rotY,scale]` por instância), **só leitura** e válido para as primeiras
[count](#count) instâncias — sem a cópia de [getInstances](#getinstances) (SPEC-0675).

##### Returns

`Readonly`\<`ArrayLike`\<`number`\>\>

***

### version

#### Get Signature

> **get** **version**(): `number`

Defined in: [src/scene/Vegetation.ts:215](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L215)

Sobe a cada mudança das instâncias (ou da máscara de escondidas / do modelo): quem guarda uma cópia
derivada delas — os troncos do [CharacterPhysicsSystem](CharacterPhysicsSystem.md) — só relê quando muda (SPEC-0674).

##### Returns

`number`

***

### windOptions

#### Get Signature

> **get** **windOptions**(): `Readonly`\<[`VegetationWind`](../interfaces/VegetationWind.md)\> \| `null`

Defined in: [src/scene/Vegetation.ts:202](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L202)

O vento atual, ou `null` (desligado).

##### Returns

`Readonly`\<[`VegetationWind`](../interfaces/VegetationWind.md)\> \| `null`

## Methods

### add()

> **add**(`x`, `y`, `z`, `rotY`, `scale`): `boolean`

Defined in: [src/scene/Vegetation.ts:319](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L319)

Adiciona uma instância. Retorna `false` se a capacidade estourou.

#### Parameters

##### x

`number`

##### y

`number`

##### z

`number`

##### rotY

`number`

##### scale

`number`

#### Returns

`boolean`

***

### adoptInstances()

> **adoptInstances**(`data`, `count?`): `void`

Defined in: [src/scene/Vegetation.ts:251](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L251)

Substitui todas as instâncias **sem copiar** (SPEC-0675): `data` vira o armazenamento. Quem chama não muta
`data` sem avisar por [syncInstances](#syncinstances) (ou escrever por [writeInstances](#writeinstances)). Zera a máscara da estrada.

#### Parameters

##### data

`number`[] \| `Float32Array`\<`ArrayBufferLike`\> \| `Float64Array`\<`ArrayBufferLike`\>

`[x,y,z,rotY,scale]` por instância.

##### count?

`number` = `...`

Instâncias válidas em `data` (default: todas que cabem); limitado à capacidade.

#### Returns

`void`

***

### dispose()

> **dispose**(): `void`

Defined in: [src/scene/Vegetation.ts:490](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L490)

Libera as geometrias/materiais das instâncias.

#### Returns

`void`

***

### getInstances()

> **getInstances**(): `number`[]

Defined in: [src/scene/Vegetation.ts:311](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L311)

Instâncias atuais no formato plano serializável (`[x,y,z,rotY,scale]`).

#### Returns

`number`[]

***

### instanceAt()

> **instanceAt**(`i`): \{ `rotY`: `number`; `scale`: `number`; `x`: `number`; `y`: `number`; `z`: `number`; \} \| `null`

Defined in: [src/scene/Vegetation.ts:356](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L356)

Transform da instância `i` (`[x,y,z,rotY,scale]`), ou `null` se fora de faixa.

#### Parameters

##### i

`number`

#### Returns

\{ `rotY`: `number`; `scale`: `number`; `x`: `number`; `y`: `number`; `z`: `number`; \} \| `null`

***

### modelBounds()

> **modelBounds**(`out`): `Box3`

Defined in: [src/scene/Vegetation.ts:375](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L375)

Bounding box do MODELO em escala 1 (união das sub-malhas) — p/ gizmos de seleção.

#### Parameters

##### out

`Box3`

#### Returns

`Box3`

***

### removeAt()

> **removeAt**(`i`): `boolean`

Defined in: [src/scene/Vegetation.ts:364](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L364)

Remove a instância `i` (seleção individual no editor). Retorna `true` se removeu.

#### Parameters

##### i

`number`

#### Returns

`boolean`

***

### removeNear()

> **removeNear**(`x`, `z`, `radius`): `number`

Defined in: [src/scene/Vegetation.ts:331](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L331)

Remove instâncias cujo XZ está dentro de `radius` de `(x,z)` (borracha do pincel).
Retorna quantas removeu.

#### Parameters

##### x

`number`

##### z

`number`

##### radius

`number`

#### Returns

`number`

***

### setDistanceCull()

> **setDistanceCull**(`cull`): `void`

Defined in: [src/scene/Vegetation.ts:447](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L447)

**Corte por distância** (SPEC-0806, ADR-0805): só as instâncias a menos de `distance` m (XZ) da câmera são
desenhadas, encolhendo na faixa `fade` antes da borda. A posição vem de [updateDistanceCull](#updatedistancecull) (ou do
`VegetationCullSystem`); antes dela, tudo é desenhado. `null` volta a desenhar todas. As instâncias não mudam.

#### Parameters

##### cull

[`VegetationCull`](../interfaces/VegetationCull.md) \| `null`

#### Returns

`void`

#### Example

```ts
veg.setDistanceCull({ distance: 25, fade: 6 })
```

***

### setHidden()

> **setHidden**(`hidden`): `void`

Defined in: [src/scene/Vegetation.ts:304](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L304)

**Esconde instâncias** sem apagá-las (SPEC-0631 §3b: árvore no corredor da estrada).
`hidden[i] = 1` desenha a instância `i` com escala 0 (some do desenho, da sombra e do
raycast); [getInstances](#getinstances) continua com todas. `null` mostra todas de novo.

#### Parameters

##### hidden

`Uint8Array`\<`ArrayBufferLike`\> \| `null`

#### Returns

`void`

***

### setInstances()

> **setInstances**(`flat`): `void`

Defined in: [src/scene/Vegetation.ts:233](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L233)

Substitui todas as instâncias (ex.: restaurar do overlay) e atualiza as malhas. Copia `flat`.

#### Parameters

##### flat

`ArrayLike`\<`number`\>

#### Returns

`void`

***

### setSource()

> **setSource**(`source`): `void`

Defined in: [src/scene/Vegetation.ts:169](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L169)

**Troca o modelo** mantendo o grupo (mesmo `Object3D` na cena) e as instâncias —
descarta as InstancedMesh atuais, reconstrói a partir do `source` novo e
reaplica o espalhamento. Usado pelo editor pra trocar placeholder → `.glb` real.

#### Parameters

##### source

`Object3D`

#### Returns

`void`

***

### setWind()

> **setWind**(`wind`): `void`

Defined in: [src/scene/Vegetation.ts:190](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L190)

**Vento** (SPEC-0795, ADR-0794): a vegetação balança na direção das globais de `setWindGlobals`, com `strength`
metros de amplitude no topo do modelo e curvatura `flex` (padrão 2). Desligado por padrão; `null` volta ao material
do modelo. Liga clonando o material de cada sub-malha (o do GLB não é mexido); mudar a força depois não recompila.
A esfera de culling ganha a folga da amplitude. Força negativa vira 0 e `flex` ≤ 0 volta ao padrão.

#### Parameters

##### wind

[`VegetationWind`](../interfaces/VegetationWind.md) \| `null`

#### Returns

`void`

#### Example

```ts
veg.setWind({ strength: 0.15, flex: 2 })
```

***

### syncInstances()

> **syncInstances**(`first`, `count`): `void`

Defined in: [src/scene/Vegetation.ts:293](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L293)

Atualiza a faixa `[first, first+count)` depois que o chamador mutou o buffer adotado no lugar (SPEC-0675).
Limitada ao total atual.

#### Parameters

##### first

`number`

##### count

`number`

#### Returns

`void`

***

### updateDistanceCull()

> **updateDistanceCull**(`x`, `_y`, `z`): `void`

Defined in: [src/scene/Vegetation.ts:460](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L460)

Posição da câmera: refaz o corte se ela andou mais de [VEGETATION\_CULL\_STEP](../variables/VEGETATION_CULL_STEP.md) desde o último.

#### Parameters

##### x

`number`

##### \_y

`number`

##### z

`number`

#### Returns

`void`

***

### writeInstances()

> **writeInstances**(`first`, `flat`, `count?`): `void`

Defined in: [src/scene/Vegetation.ts:269](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Vegetation.ts#L269)

Escreve a faixa de instâncias `[first, first+count)` e atualiza **só ela** (SPEC-0675): matrizes, faixa de upload
do `instanceMatrix` e a esfera de culling, que só cresce (encolhe na próxima escrita inteira). A faixa passando do
total sobe o total; o vão entre o total antigo e `first` fica com escala 0 (invisível) no array próprio. Mantém a
máscara da estrada. Com buffer adotado, escreve nele.

#### Parameters

##### first

`number`

Índice da primeira instância.

##### flat

`ArrayLike`\<`number`\>

`[x,y,z,rotY,scale]` por instância.

##### count?

`number` = `...`

Instâncias a escrever (default: todas de `flat`).

#### Returns

`void`

#### Throws

RangeError se a faixa passa da capacidade (ou do tamanho do buffer adotado).
