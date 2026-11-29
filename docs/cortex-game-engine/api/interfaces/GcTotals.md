[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / GcTotals

# Interface: GcTotals

Defined in: src/core/PerfTrace.ts:151

Totais do coletor do host (`__cortexGcStats`, SPEC-0264).

## Properties

### allocatedMB?

> `optional` **allocatedMB?**: `number`

Defined in: src/core/PerfTrace.ts:158

MB alocados pelo JS desde o boot (SPEC-0357); Δ entre amostras = alocação. Host antigo não tem.

***

### oldCount

> **oldCount**: `number`

Defined in: src/core/PerfTrace.ts:154

***

### oldCpuMs

> **oldCpuMs**: `number`

Defined in: src/core/PerfTrace.ts:156

***

### oldWallMs

> **oldWallMs**: `number`

Defined in: src/core/PerfTrace.ts:155

***

### youngCount

> **youngCount**: `number`

Defined in: src/core/PerfTrace.ts:152

***

### youngMs

> **youngMs**: `number`

Defined in: src/core/PerfTrace.ts:153
