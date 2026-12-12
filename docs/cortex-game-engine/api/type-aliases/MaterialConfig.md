[**cortex-game-engine**](../README.md)

***

[cortex-game-engine](../README.md) / MaterialConfig

# Type Alias: MaterialConfig

> **MaterialConfig** = `object` & [`PbrTuning`](../interfaces/PbrTuning.md) \| [`WaterMaterialConfig`](../interfaces/WaterMaterialConfig.md) \| \{ `alphaTest?`: `number`; `color?`: `ColorRepresentation`; `cull?`: [`CullMode`](CullMode.md); `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `intensity?`: `number`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `ColorRepresentation`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \} \| \{ `color?`: `ColorRepresentation`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `ColorRepresentation`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}

Defined in: [src/scene/Materials.ts:50](https://github.com/BuuhV-Projects/cortex-game-engine/blob/main/src/scene/Materials.ts#L50)

Configuração de material por objeto (data-driven; vai no nó da cena/overlay).

## Union Members

`object` & [`PbrTuning`](../interfaces/PbrTuning.md)

***

[`WaterMaterialConfig`](../interfaces/WaterMaterialConfig.md)

***

### Type Literal

\{ `alphaTest?`: `number`; `color?`: `ColorRepresentation`; `cull?`: [`CullMode`](CullMode.md); `depthTest?`: `boolean`; `depthWrite?`: `boolean`; `intensity?`: `number`; `opacity?`: `number`; `outline?`: `number`; `outlineColor?`: `ColorRepresentation`; `textured?`: `boolean`; `transparent?`: `boolean`; `type`: `"unlit"`; \}

#### alphaTest?

> `optional` **alphaTest?**: `number`

Recorte por alpha (0 = sem corte).

#### color?

> `optional` **color?**: `ColorRepresentation`

Tint multiplicado na textura (`_Color`). Default branco.

#### cull?

> `optional` **cull?**: [`CullMode`](CullMode.md)

Cull mode: `back` (default), `front` ou `none` (dois lados).

#### depthTest?

> `optional` **depthTest?**: `boolean`

Testa o depth buffer (ZTest on/off). Default `true`.

#### depthWrite?

> `optional` **depthWrite?**: `boolean`

Escreve no depth buffer (ZWrite). Default `true`.

#### intensity?

> `optional` **intensity?**: `number`

**Intensidade de emissão (HDR)** — multiplica a cor. `1` (default) = cor
normal, no máximo branco (1.0). **Acima de 1** leva a cor pra faixa HDR
(ex.: `3` = 3×), que é o que faz o objeto **brilhar no bloom** com o
threshold no padrão de mercado (~1.0): só o que passa de 1.0 vira glow.
É o "quanto este objeto emite luz" do Unity/Unreal, por objeto.

#### opacity?

> `optional` **opacity?**: `number`

Opacidade 0–1 (liga `transparent` se < 1).

#### outline?

> `optional` **outline?**: `number`

Espessura do contorno (inverted-hull, em unidades de mundo). 0 = sem
contorno. O mesmo contorno do `toon` — "unlit toon": cor chapada sem
iluminação + borda de silhueta.

#### outlineColor?

> `optional` **outlineColor?**: `ColorRepresentation`

Cor do contorno. Default preto.

#### textured?

> `optional` **textured?**: `boolean`

Usa a textura (`map`) do modelo. Default `true`. `false` = cor
**CHAPADA**, ignorando o texture do GLB — some com o `map` e pinta a
malha com `color` puro. Útil quando o asset embute um **atlas de paleta**
(a UV amostra um swatch fixo): aí `color` sozinho só multiplica o swatch
e não consegue clarear/trocar o matiz; com `textured: false` a cor é
exatamente a escolhida (ex.: moeda amarelo-sol, independente do swatch).

#### transparent?

> `optional` **transparent?**: `boolean`

Força transparência (alpha blending).

#### type

> **type**: `"unlit"`

***

### Type Literal

\{ `color?`: `ColorRepresentation`; `gradientSteps?`: `number`; `outline?`: `number`; `outlineColor?`: `ColorRepresentation`; `preserveGloss?`: `boolean`; `shading?`: `"bands"` \| `"cel"`; `type`: `"toon"`; \}

#### color?

> `optional` **color?**: `ColorRepresentation`

Cor base. Default: mantém a do material original (ou branco).

#### gradientSteps?

> `optional` **gradientSteps?**: `number`

Nº de bandas de luz (2–8), usado apenas em `shading: 'bands'`.

#### outline?

> `optional` **outline?**: `number`

Espessura do contorno (inverted-hull, em unidades de mundo). 0 = sem contorno.

#### outlineColor?

> `optional` **outlineColor?**: `ColorRepresentation`

Cor do contorno. Default preto.

#### preserveGloss?

> `optional` **preserveGloss?**: `boolean`

Mantém PBR nos materiais originais metálicos (>= 0.2) ou polidos (roughness <= 0.35), com contorno toon. Default false.

#### shading?

> `optional` **shading?**: `"bands"` \| `"cel"`

Acabamento: `bands` (default) quantiza a luz; `cel` usa dois tons com uma transição suave curta.

#### type

> **type**: `"toon"`
