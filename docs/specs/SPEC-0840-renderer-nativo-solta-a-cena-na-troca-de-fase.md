# SPEC-0840 - O renderer nativo solta a cena na troca de fase

**Data:** 2026-12-30
**Status:** aceito
**Depende de:** SPEC-0152 (teardown de fase sem vazamento), SPEC-0495 (renderer nativo), SPEC-0585 (aquecimento de todas as malhas)

## Contexto

Com `nativeRenderer: true`, cada troca de fase deixava cerca de 300 MB presos na placa de vídeo. Medido no Backstitch, com `game.reset({ releaseAssets: true })` entre as fases: 1,76 GB na
primeira fase e 4,59 GB depois de oito.

O `NativeRenderer` solta as receitas de um objeto no evento `removed`. Mas o `three` só dispara `removed` no objeto tirado do pai, não nos descendentes. Na troca de fase o
`Scene.disposeAll` tira os filhos diretos da cena, e toda malha aninhada (qualquer GLB) ficava com as receitas vivas no host. Cada receita segura, por contagem de referência do lado C++, os
buffers de geometria e os grupos de textura: nem o `dispose` nem o GC alcançam isso. O lugar da malha no buffer de objetos também não voltava.

## Decisão

- **`NativeRenderer.releaseSubtree(raiz)`**: percorre a subárvore, solta as receitas e o lugar de cada instância e esquece o objeto (inclusive o recusado).
- **`Scene.disposeAll` a chama** em cada filho que vai embora, antes de dispor geometria e material. Os overlays preservados do editor não são tocados.
- Sem renderer nativo (browser, jogo que não o liga), não faz nada.
- Objeto que volte a ser desenhado depois disso é montado de novo, como na primeira vez.

## Fora

- Subárvore removida **durante** a fase (`remove` de um grupo com malhas dentro): as receitas dela ficam até o fim da página, como antes. Soltá-las no `remove` refaria grupos e receitas a
  cada volta de um objeto de pool, e isso pede medição própria.
- `destroy` explícito dos buffers: uma fonte pode ser dividida por geometrias diferentes, e buffer destruído em uso derruba o host. Sem a receita, o finalizador do GC (o `__cortexGC` do
  `reset`) já os devolve.

## Aceite

- Teste: malha aninhada desenhada, `disposeAll` da cena, todas as receitas soltas e o lugar reaproveitado.
- Backstitch, oito trocas de fase: a memória de vídeo para de subir a cada visita.
