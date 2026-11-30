# SPEC-0793 - Raios de sol e lua (light shafts em tela)

**Data:** 2026-11-30
**Status:** proposto
**Decisão:** ADR-0789

## Decisão

- **Opção:** `new PostFX(..., { sunShafts: { intensity, decay, weight, samples?, color?, source } })`, desligada sem o
  campo; `setSunShafts(partial)` ao vivo. `source` é a luz direcional (sol/lua): a direção dela vem do objeto por
  quadro.
- **Máscara:** pixels de céu (profundidade = far) com brilho em volta do disco do astro (raio angular), mais a
  luminância HDR do céu acima de um limiar.
- **Desfoque radial** (GPU Gems 3) da máscara em direção ao astro projetado na tela, em meia resolução, somado na cor
  HDR depois da neblina e antes do bloom. A intensidade apaga suavemente quando o astro sai da tela ou fica atrás da
  câmera (fator calculado em JS e enviado nos `params`).
- **Nativo:** `post_godrays.{h,cpp}` + WGSL (máscara + blur radial, 2 passes). **Navegador:** `radialBlur` do three
  sobre a mesma máscara, no módulo `src/core/postfx/`.

## Teste

JS puro: projeção do astro, apagamento fora da tela e atrás da câmera. `cortex_host_tests`: pesos do blur radial
(decaimento) e máscara de céu.

## Medição

Custo dos dois passes por origem no `gpu-work`.
