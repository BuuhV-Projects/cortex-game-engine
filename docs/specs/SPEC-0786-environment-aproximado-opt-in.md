# SPEC-0786 - Environment aproximado no renderer próprio (opt-in)

**Data:** 2026-11-29
**Status:** aceito

Decisão e alternativas: ADR-0785.

## Contexto

`scene.environment` fazia o bloco de luzes (`frame/lights.ts`) recusar a cena (`lights:environment`). O environment
na cena é a textura PMREM do three (GPU), sem pixels em CPU: a aproximação tem de ser calculada onde o equiretangular
ainda está em memória.

## Decisão

### Opt-in e dobra na carga

- `HDRISkyboxOptions.nativeApproximation?: boolean` (padrão `false`). Com `true`, `Skybox.fromHDRI` calcula
  `environmentHemisphereFold(texture)` (`src/scene/NativeEnvironmentFold.ts`) e grava o resultado em
  `scene.environment.userData['cortexNativeEnvironment']` (`NATIVE_ENVIRONMENT_KEY`): `{ sky: [r,g,b], ground: [r,g,b] }`,
  irradiância RGB linear, sem a intensidade.
- A dobra é SH L1 só no eixo Y (cima): com `L(ω)` a radiância e `dω` o ângulo sólido de cada texel,
  `A = ¼ ∫L dω` e `B = ½ ∫L ω_y dω`; `sky = max(A + B, 0)`, `ground = max(A − B, 0)`. É a irradiância exata de L1
  (`E(n) = A + B·n_y`), e `mix(ground, sky, n_y·½ + ½)` do hemisfério reproduz `A + B·n_y`. Para um céu uniforme dá
  `π·L` — o mesmo da SPEC-0645. Amostra em grade de no máximo 256×128 texels (custo só na carga). Aceita
  `HalfFloatType`/`FloatType` linear e `Uint8` sRGB; `flipY` decide se a 1ª linha é o zênite. Rotação do
  environment em Y não muda a dobra; em X/Z é ignorada.

### No bloco de luzes

- Com `scene.environment` **e** a dobra no `userData`, o bloco não recusa: soma `fold · environmentIntensity` ao céu e
  ao chão do hemisfério. Sem hemisfério na cena, o bloco liga um (`hemiCount = 1`, direção `(0, 1, 0)`). Com
  hemisfério de outra direção, a soma usa a direção dele (aproximação).
- Sem a dobra, recusa `lights:environment` como antes.
- `environmentFoldActive()` diz aos modelos se o quadro tem ambiente dobrado.

### Especular aproximado (variante `envSpecular` do `standard`)

- Com o ambiente dobrado ativo, o `standard` acrescenta a feature `envSpecular` à variante: radiância
  `≈ nativeHemiIrradiance(R) / π` na direção refletida `R = reflect(-v, n)`, vezes o `EnvironmentBRDF`
  (`specularColor · dfg.x + dfg.y`, LUT DFG já presente) — o especular do ambiente "borrado" (rugosidade 1). Sem a
  feature, o WGSL é byte a byte o de antes (teste por hash).
- O terreno (`terrainSplat`) recebe só o difuso (pelo hemisfério).

## Teste

`tests/scene/NativeEnvironmentFold.test.ts`: céu uniforme dá `π·L` nas duas pontas; céu claro em cima e escuro embaixo
dá `sky > ground` com `A ± B` exatos; `flipY` inverte. `tests/render/native/lightsEnvironment.test.ts`: com a dobra o
bloco soma ao hemisfério (criando um se faltar) e não recusa; sem ela recusa; o `standard` só ganha `envSpecular`
com a dobra ativa e o WGSL sem ela tem o hash de antes.

## Consequências

- Opt-in: sem `nativeApproximation`, nada muda para quem já usa environment no export.
- O ambiente perde o especular nítido e os gradientes laterais (ADR-0785).

## Medição (export do INFERNO, `feat/m2-posto-jogavel` e8921e5, 60 s, janela fora da tela)

| Rodada | fps p50 | frame p50 / p95 | Recusas lit |
| --- | --- | --- | --- |
| Sem a opção (environment → three em JS), base | 114,9 | 8,7 / 10,8 ms | `standard:lights:environment` |
| Sem a opção, horda 40 | 49,3 | 20,3 / 22,8 ms | idem |
| `nativeApproximation: true`, base | 181,8 | 5,5 / 6,8 ms | nenhuma |
| `nativeApproximation: true`, horda 40 | 85,5 | 11,7 / 13,8 ms | nenhuma |

Quadro capturado (1920×1080) three com IBL × aproximado: diferença média de ~3/255 por canal; estrada e arma um
pouco mais escuras no aproximado (sem o especular nítido do HDRI).
