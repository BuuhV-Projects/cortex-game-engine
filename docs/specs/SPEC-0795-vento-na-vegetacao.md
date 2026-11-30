# SPEC-0795 - Vento na vegetação

**Data:** 2026-11-30
**Status:** proposto
**Decisão:** ADR-0794

## Decisão

- **Opção por nó:** `wind?: { strength: number, flex?: number }` no nó `vegetation` (zod) e `Vegetation.setWind(w | null)`.
  Sem o campo, o material é o mesmo objeto do GLB e nada muda.
- **Globais:** `setWindGlobals({ direction: [x, z], frequency, gust })` num módulo irmão do `ShaderClock`; tempo do
  `shaderTime`.
- **Fórmula (única, nos três lugares):** deslocamento horizontal na direção do vento, `strength · peso(y) · (sin(t·f +
  fase) + gust · sin(2,3·t·f + 1,7·fase))`, com `peso(y) = (max(y,0)/altura)^flex` (a base não se mexe) e `fase` pela
  translação da instância no mundo (`x·0,37 + z·0,21`).
- **Navegador:** clona o material de cada sub-malha com o `positionNode` TSL da fórmula e marca `userData.cortexWind`;
  o three leva o nó para a sombra.
- **Nativo, passe principal:** o `RendererClassifier` aceita `cortexWind` (recusa `positionNode` comum); feature `wind`
  no núcleo WGSL, aplicada no espaço local do ramo instanciado; parâmetros do nó no bloco do objeto/material.
- **Nativo, sombra:** flag no espelho (bit livre do `NodeFlag`), o gate não recusa nó com vento, store por nó no molde
  do `alpha_clip_store` gravando amplitude/flex/frequência nos floats de preenchimento do `ShadowCasterUniforms`
  (256 B), e variantes de pipeline instanciadas com vento (± recorte alfa).
- Folga na esfera das instâncias pela amplitude (culling não corta a copa que se mexe).

## Teste

`tests/scene/VegetationWind.test.ts` (novo): sem `wind`, mesmo material e sem `positionNode`; com `wind`, clone marcado.
Classificador aceita `cortexWind`. Hash do WGSL do núcleo sem a feature igual ao de antes. Deslocamento TSL × WGSL em
pontos fixos (mesma fórmula). `cortex_host_tests`: gate não recusa nó com vento; uniformes do caster com os parâmetros
no preenchimento.

## Medição

Export do INFERNO com a vegetação ligada ao vento: fps p50/p95 com e sem.
