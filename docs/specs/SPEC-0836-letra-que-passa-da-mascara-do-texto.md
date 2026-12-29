# SPEC-0836 - A letra que passa da máscara do texto é recortada, não descartada

**Data:** 2026-12-29
**Status:** implementado
**Relacionado:** ADR-0102 (UI no host), ADR-0715 (fonte de arquivo), SPEC-0313 (texto do canvas 2D)

## Contexto

No Backstitch, o texto "5 de 5" aparecia como " de 5" no export nativo. O `__cortexRasterText` desenha cada letra direto
na máscara e pulava a letra **inteira** quando a caixa dela passava de qualquer borda. A folga à esquerda é de 1 px, e o
"5" da Sorts Mill Goudy recua 0,047 em: a 36 px a caixa começa em -1 e a letra some quando abre o texto.

O mesmo valia para as outras bordas: o "Ĩ" no fim do texto (avanço menor que o desenho) e o "Å" da Bebas Neue, mais
alto que o `ascent` declarado pela fonte.

## Decisão

- Cada letra é rasterizada num buffer temporário do tamanho da caixa dela, e só a parte que cabe é copiada para a
  máscara. Nenhuma letra some por passar da borda.
- A cópia guarda o **maior** valor de cobertura por pixel: a caixa de uma letra não apaga a vizinha que ela sobrepõe.
- As dimensões da máscara, a folga (1 px à esquerda, 2 px na largura) e a linha de base não mudam. Por isso o texto
  fica no mesmo lugar, e `canvas2d/text.js` e `RendererUiBackend.ts` não mudam.
- A conta sai do binding para uma função pura, `rasterTextCoverage` (`native/src/shims/text_coverage.*`), testável sem
  NAPI no `cortex_host_tests`.

## Consequências

- O que passa da máscara é cortado. O "5" da Sorts Mill Goudy perde 1 px a 36 px e 2 px a 48 px. A perda cresce com o
  corpo: a 92 px são 4 px.
- Se um título grande mostrar o corte, o próximo passo é a máscara com sobra: o host devolve quantos pixels acrescentou
  de cada lado, e a `maskAdvance`, a `maskPadLeft` e o layout do `RendererUiBackend` descontam. Não foi feito agora
  porque muda o formato do raster em três lugares para recuperar de 1 a 2 px nos corpos em uso.
- Teste: `native/tests/text_coverage_test.cpp` (letra que passa à esquerda, à direita e no topo; posição e dimensões
  de um texto comum).
