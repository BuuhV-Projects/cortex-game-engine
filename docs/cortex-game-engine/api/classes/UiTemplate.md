[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / UiTemplate

# Class: UiTemplate

Defined in: src/ui/runtime/UiTemplate.ts:63

Template compilado (parse 1x; `build` quantas vezes quiser).

## Constructors

### Constructor

> **new UiTemplate**(`roots`, `sheet`): `UiTemplate`

Defined in: src/ui/runtime/UiTemplate.ts:64

#### Parameters

##### roots

`TemplateNode`[]

##### sheet

[`UiStylesheet`](UiStylesheet.md) \| `null`

#### Returns

`UiTemplate`

## Accessors

### fontFaces

#### Get Signature

> **get** **fontFaces**(): readonly [`UiFontFace`](../interfaces/UiFontFace.md)[]

Defined in: src/ui/runtime/UiTemplate.ts:70

`@font-face` do `<style>` (registre com `loadUiFont` antes do `build`).

##### Returns

readonly [`UiFontFace`](../interfaces/UiFontFace.md)[]

## Methods

### build()

> **build**(`ui`, `options?`): [`UiTemplateInstance`](../interfaces/UiTemplateInstance.md)

Defined in: src/ui/runtime/UiTemplate.ts:75

Instancia os widgets na camada.

#### Parameters

##### ui

[`UiLayer`](UiLayer.md)

##### options?

[`UiTemplateBuildOptions`](../interfaces/UiTemplateBuildOptions.md) = `{}`

#### Returns

[`UiTemplateInstance`](../interfaces/UiTemplateInstance.md)
