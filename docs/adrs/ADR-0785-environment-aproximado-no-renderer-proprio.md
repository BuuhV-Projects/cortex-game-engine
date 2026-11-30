# ADR-0785 - `scene.environment` no renderer próprio: dobra SH L1 no hemisfério (opt-in), não IBL completo

**Data:** 2026-11-29
**Status:** aceito

## Contexto

Com `scene.environment` (ex.: `Skybox.fromHDRI`) o bloco de luzes recusa a cena inteira (`lights:environment`) e tudo
vai para o three em JS. INFERNO: 110 contra 175 fps; com 40 zumbis, 33 contra 59. A SPEC-0645 já dobrava no hemisfério
o environment **uniforme** do `outdoorLighting`; o HDRI (céu não uniforme) seguia recusado.

## Alternativas

1. **IBL completo no WGSL nativo** — amostrar a textura PMREM do three (cube UV com mips por rugosidade) no `standard`
   e no terreno: irradiância e especular pré-filtrado iguais ao three. Exige binding novo no grupo 1 (textura +
   sampler para todos os modelos lit, muda o WGSL e o orçamento de texturas do terreno, que já está no limite de 16),
   portar `textureCubeUV` e acompanhar a troca de environment. Grande demais para esta mudança.
2. **Irradiância por SH L1 dobrada no hemisfério + especular aproximado (escolhida)** — projetar o equiretangular em SH
   de ordem 1 no eixo vertical na carga (CPU, uma vez), somar ao céu/chão do hemisfério do bloco de luzes; o `standard`
   ganha, numa variante própria, um especular do ambiente lido do hemisfério na direção refletida. Nenhum binding
   novo, WGSL dos outros intocado.
3. **Continuar recusando** — paridade total, desempenho do three em JS.

## Decisão

Alternativa 2, **opt-in**: muda o visual de quem já usa environment no export (perde o especular nítido do HDRI e os
gradientes laterais), então só liga quando o jogo pede (`Skybox.fromHDRI(..., { nativeApproximation: true })`).
Sem a opção, nada muda: a cena é recusada como antes. Detalhes em SPEC-0786.

## Consequências

- Difuso do céu: certo no eixo vertical (é o termo dominante de um céu), sem os gradientes norte/sul/leste/oeste.
- Especular do ambiente: sempre "borrado" (como rugosidade 1), e inclui o hemisfério da cena; metal polido perde o
  reflexo nítido.
- O IBL completo continua possível depois (alternativa 1) sem desfazer esta: a opção apenas troca de implementação.
