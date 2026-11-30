# SPEC-0793 - Raios de sol e lua (light shafts em tela)

**Data:** 2026-11-30
**Status:** em andamento (implementado no navegador e no host nativo, opcional; medição no export do INFERNO pendente)
**Decisão:** ADR-0789

## Decisão

- **Opção:** `new PostFX(..., { sunShafts: { intensity, decay, weight, samples?, color?, source } })`, desligada sem o
  campo; `setSunShafts(partial)` ao vivo. `source` é a luz direcional (sol/lua): a direção dela vem do objeto por
  quadro.
- **Máscara:** pixels de céu (profundidade = far) com brilho em volta do disco do astro (raio angular), mais a
  luminância HDR do céu acima de um limiar, só no halo em volta do astro (SPEC-0801).
- **Desfoque radial** (GPU Gems 3) da máscara em direção ao astro projetado na tela, em meia resolução, somado na cor
  HDR depois da neblina e antes do bloom. A intensidade apaga suavemente quando o astro sai da tela ou fica atrás da
  câmera (fator calculado em JS e enviado nos `params`).
- **Nativo:** `post_godrays.{h,cpp}` + WGSL (máscara + blur radial, 2 passes, `PassOrigin::Shafts`). O desfoque usa a
  MESMA conta do `radialBlur` do three (`0,5 · Σ(wᵢ·sᵢ)/n · exposição 5 + máscara no pixel`), para a paridade. Constantes
  (disco 0,02–0,08 em UV corrigida pelo aspecto, limiar de luminância 1,0) em `post_math.h` e `sunShaftsNode.ts`.
  **Navegador:** `radialBlur` do three sobre a mesma máscara (`src/core/postfx/sunShaftsNode.ts`). Diferenças aceitas:
  a máscara do navegador roda em resolução cheia (o `convertToTexture` segue o tamanho do renderer) e o `radialBlur` tem
  ruído contra banding. Embaixo d'água (`UnderwaterPass`), o navegador monta a máscara uma vez, com a cor do grafo
  seco, e o grafo da água a reaproveita sem a distorção; no host a máscara lê a cena sem distorção, enquanto a neblina
  e o AO usam a UV distorcida. A diferença só aparece com água e raios ao mesmo tempo, e é aceita (ADR-0789: paridade
  aproximada). A `source` dos raios também dá a direção da dispersão da neblina (SPEC-0792) quando ela não
  tem `source` própria.

## Teste

JS puro: projeção do astro, apagamento fora da tela e atrás da câmera. `cortex_host_tests`: pesos do blur radial
(decaimento) e máscara de céu.

## Medição

Custo dos dois passes por origem no `gpu-work`.

**Pendente** (junto da medição da SPEC-0790, no export do INFERNO). Validação na GPU sem o jogo: ver SPEC-0790, Teste.
