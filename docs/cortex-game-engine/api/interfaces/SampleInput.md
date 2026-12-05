[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / SampleInput

# Interface: SampleInput

Defined in: src/core/PerfTrace.ts:279

Dados do frame que a amostra precisa, já lidos pelo chamador.

## Properties

### born?

> `optional` **born?**: `object`

Defined in: src/core/PerfTrace.ts:287

#### buffers

> **buffers**: `number`

#### pipelines

> **pipelines**: `number`

#### textures

> **textures**: `number`

***

### camera

> **camera**: `Camera`

Defined in: src/core/PerfTrace.ts:294

***

### cpu

> **cpu**: `Record`\<`string`, `number`\>

Defined in: src/core/PerfTrace.ts:282

***

### cpuAvg?

> `optional` **cpuAvg?**: `Record`\<`string`, `number`\>

Defined in: src/core/PerfTrace.ts:285

Opcionais porque `buildSample` é pública e já tinha chamadores; ausentes
viram `{}`, que é o que um trace sem a janela do profiler tem a dizer.

***

### cpuP99?

> `optional` **cpuP99?**: `Record`\<`string`, `number`\>

Defined in: src/core/PerfTrace.ts:286

***

### draws

> **draws**: `number`

Defined in: src/core/PerfTrace.ts:292

***

### frameMs

> **frameMs**: `number`

Defined in: src/core/PerfTrace.ts:281

***

### game?

> `optional` **game?**: `Record`\<`string`, `number`\>

Defined in: src/core/PerfTrace.ts:296

***

### gc?

> `optional` **gc?**: [`GcTotals`](GcTotals.md)

Defined in: src/core/PerfTrace.ts:291

***

### nativePipelinesBorn?

> `optional` **nativePipelinesBorn?**: [`PipelineBirth`](PipelineBirth.md)[]

Defined in: src/core/PerfTrace.ts:289

***

### pipelineLookups?

> `optional` **pipelineLookups?**: `number`

Defined in: src/core/PerfTrace.ts:290

***

### pipelinesBorn?

> `optional` **pipelinesBorn?**: [`PipelineBirth`](PipelineBirth.md)[]

Defined in: src/core/PerfTrace.ts:288

***

### timeMs

> **timeMs**: `number`

Defined in: src/core/PerfTrace.ts:280

***

### tris

> **tris**: `number`

Defined in: src/core/PerfTrace.ts:293

***

### visible

> **visible**: [`VisibleNode`](VisibleNode.md)[]

Defined in: src/core/PerfTrace.ts:295
