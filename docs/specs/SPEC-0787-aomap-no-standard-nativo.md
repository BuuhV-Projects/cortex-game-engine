# SPEC-0787 - `aoMap` no modelo `standard` do renderer próprio

**Data:** 2026-11-29
**Status:** aceito

## Contexto

O classificador recusava `map:aoMap`: o `zombie.glb` do INFERNO (ORM com `occlusionTexture`) e todo glTF com oclusão
iam para o three em JS.

## Decisão

- O classificador marca `aoMap` como feature (`aoMap`) **só quando o modelo é `standard`**; para os demais
  (`lambert`, `toon`, `unlit`, WGSL de jogo — que ignorariam a feature) segue recusando `map:aoMap`, como antes.
- O `standard` com `aoMap` (canal de UV 0; outro canal recusa `uvChannel`) amostra a textura no mesmo `uv` com a
  transformação de UV do próprio mapa e calcula como o three (`MaterialNode` / `PhysicalLightingModel.ambientOcclusion`):
  `ao = (aoMap.r − 1) · aoMapIntensity + 1`; `indirectDiffuse *= ao`; o especular indireto (só existe com
  `envSpecular`, SPEC-0786) `*= clamp(ao − (1 − pow(dotNV + ao, exp2(−16·rugosidade − 1))))`.
- Params novos (`aoMapIntensity` e a transformação de UV do `aoMap`) entram **depois** dos do `standard`, só no WGSL
  da variante `aoMap`; o buffer de params do `standard` cresce 16 floats. Textura `ao` antes da LUT DFG.
- `aoMapIntensity` do ajuste PBR (SPEC-0781) passa a agir no nativo (é o `material.aoMapIntensity`).
- Sem `aoMap`, o WGSL é byte a byte o de antes (teste por hash).

## Teste

`tests/render/native/standardAoMap.test.ts`: hash sem `aoMap` igual; com `aoMap` a variante tem a feature, o WGSL lê
`aoTexture` e os params levam a intensidade; canal 1 recusa; `lambert` segue recusando `map:aoMap`.

## Consequências

- O zumbi e os glTF com oclusão passam a ser desenhados pelo nativo; a oclusão age só na luz indireta (hemisfério e
  ambiente dobrado), como no three.
