[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / withMaterialDefaults

# Function: withMaterialDefaults()

> **withMaterialDefaults**(`defs`): `object`[]

Defined in: [src/scene/materialDefaults.ts:22](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/materialDefaults.ts#L22)

**Padrão PBR da cena** (SPEC-0781): resolve o `materialDefaults` de cada
definição nos nós `model` (`.glb`) dela que não declaram `material` — eles
passam a ter `{ type: 'standard', ...materialDefaults }`. O `material` do nó
vence, e o overlay do editor (`data.material[id]`) vence os dois no
`buildScene` (`overlay ?? nó`). Sem `materialDefaults` (ou sem campo), a
definição volta como está.

Roda ANTES do `buildScene`: o material tem de estar no nó quando o build o
aplica, antes da fusão estática e do pré-aquecimento (no host nativo a fusão
agrupa por material — ajustar depois não alcançaria as malhas fundidas).

## Parameters

### defs

readonly `object`[]

## Returns

## Example

```ts
const defs = withMaterialDefaults([level] as unknown as SceneDefinition[]);
await buildScene(game.scene, defs, { overlay, renderer: game.renderer, world: game.world });
```
