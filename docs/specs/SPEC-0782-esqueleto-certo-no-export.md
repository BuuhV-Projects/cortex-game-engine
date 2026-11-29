# SPEC-0782 - Esqueleto certo no export (bind do SkinnedMesh no espelho de cena)

**Data:** 2026-11-29
**Status:** aceito

## Contexto

No export nativo o espelho de cena (SPEC-0233/0234) compõe o `matrixWorld` em C++ e desliga o
`matrixWorldAutoUpdate` de todo nó espelhado; a cena também não chama o `updateMatrixWorld` do `three`. Quem perde
com isso é o `SkinnedMesh`: no navegador, o `SkinnedMesh.updateMatrixWorld` refaz, a cada quadro,
`bindMatrixInverse = inverse(matrixWorld)` quando o `bindMode` é `attached` (o padrão). No export esse passo não roda,
o `bindMatrixInverse` fica com a matriz do carregamento e o skinning aplica a translação e o giro do personagem **duas
vezes**: o boneco flutua à frente, fica de costas, se afasta da câmera, enquanto a lógica (cápsula, câmera) está
certa. No Studio/navegador não acontece.

Até aqui cada jogo remendava com `scene.onBeforeRender = () => skinRoot.updateMatrixWorld(true)` (DDD 61
`installFigureSync`, Port Hollow, INFERNO `syncHordeSkins`) — e quem esquecia o remendo tinha o bug.

## Decisão

O próprio espelho mantém o bind em dia. É correção de **paridade** (o export passa a desenhar como o navegador), então
fica **sempre ligada**, sem opção.

- `src/core/sceneMirror/skinBinds.ts` (`SkinBindSync`): registro dos `SkinnedMesh` espelhados em dois arrays paralelos
  (malha, slot) com remoção por troca com o último — entrada/saída O(1), iteração por `for` indexado, **zero alocação
  por quadro** (nem iterador de `Set`).
- O registro acompanha o ciclo de vida do slot: entra no `_adotar` (install e append), sai no `removeSubtree`, zera no
  `install` e no desligamento por estouro (`_invalidarTudo`).
- `NativeSceneMirror.update`, logo depois do `api.update` (o ponto em que o `matrixWorld` do quadro acabou de chegar
  do C++ e antes de qualquer desenho), chama `sync`: para cada malha registrada com `visible` próprio e nenhum ancestral
  oculto (o contador `_ocultoAcima` que o gancho de `visible` já mantém, O(1)) e `bindMode === 'attached'`, faz
  `bindMatrixInverse.copy(matrixWorld).invert()` — exatamente o que o `SkinnedMesh.updateMatrixWorld` do `three` faz.
  O modo `detached` não depende do `matrixWorld` (o `bind()` já fixou o inverso do `bindMatrix`) e fica como está.
- O esqueleto não precisa de nada: os ossos também são nós espelhados (o `matrixWorld` deles vem do C++) e o
  `skeleton.update()` continua sendo chamado por quem desenha — o `SkinningNode` do `three` (o `three` em JS no host)
  ou o `NativeGeometryStore.writeSkin` (render nativo). Como o passo corrige o próprio objeto antes do render, **os dois
  caminhos de desenho** do host ficam certos.
- Sem espelho (navegador, Studio, espelho recusado ou desligado) nada muda: o `three` segue recompondo o bind sozinho.

### Jogos que já têm o remendo

Continuam iguais. Com o espelho instalado, o `skinRoot.updateMatrixWorld(true)` do remendo não recompõe o
`matrixWorld` (o `matrixWorldAutoUpdate` está desligado) e só refaz o mesmo inverso a partir da mesma matriz: a
operação é idempotente. O teste `tests/core/sceneMirror/skinBinds.test.ts` prova a igualdade com e sem o remendo.
O remendo pode ser apagado dos jogos quando eles re-vendorizarem a engine, sem pressa.

## Consequências

- Custo por quadro: uma inversão 4×4 (~100 operações de ponto flutuante, sem alocação) por `SkinnedMesh` visível.
  120 pedestres de 1 malha cada ≈ 120 inversões — microssegundos, contra o mesmo trabalho que o `three` faz no
  navegador dentro da travessia inteira da cena.
- Malha skinada escondida (própria ou por ancestral) não paga nada; quando volta a aparecer, o `update` do quadro
  seguinte (sempre antes do desenho) a acerta.
- Uma escrita de transform feita DURANTE o render (`onBeforeRender` de objeto) que mova o pai do personagem não é vista
  pelo passo neste quadro — o mesmo limite do `syncPending` da SPEC-0332. Nenhum jogo atual faz isso.
