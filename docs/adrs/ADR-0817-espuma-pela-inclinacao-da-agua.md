# ADR-0817 - Espuma da água pela inclinação da malha

**Data:** 2026-12-05
**Status:** aceito
**Spec:** SPEC-0818

## Contexto

A espuma do `realisticWater` é uma quantidade por material (`foam`, `flowFoam`). Para uma cachoeira ou corredeira ter
espuma e o trecho calmo não, o jogo precisava cortar a lâmina em dois nós (um com espuma, outro sem). O corte aparece
como uma aresta reta: a espuma liga ou desliga de uma vez onde a malha muda de nó. O INFERNO (SPEC-0041 do jogo) teve
o dono apontando essa aresta em três lugares.

## Decisão

Opção `slopeFoam` (0 a 1, desligada por padrão) no material: a energia da espuma ganha um termo pela inclinação da
própria malha no vértice. Abaixo de ~20° não soma nada, acima de ~50° soma `slopeFoam` inteiro, e entre os dois a
transição é suave. A água que cai ganha espuma sozinha, que cresce do lábio para a face e some no pé, sem cortar a
lâmina.

Alternativas consideradas:

- **Espuma por vértice gravada na cena** (um número por posição do nó `mesh`): dá controle total, mas acrescenta um
  campo por vértice ao formato da cena, que precisa sobreviver a qualquer reconstrução da geometria (a malha do nó é
  triangulada pela engine e a ordem dos vértices não é garantida). Também obriga o gerador a calcular a espuma.
- **Vários nós em faixas de espuma crescente**: só troca uma aresta por várias.

A inclinação já está na malha, sai da normal que a geometria tem, e é exatamente o que separa a água que cai da que
corre.

## Consequências

- Sem a opção (`slopeFoam` 0 ou ausente), o sombreamento é o mesmo de antes: o termo soma 0, e no nativo a variante
  com a normal só existe com a opção ligada.
- Com a opção, o modelo nativo lê o atributo `normal` da malha (variante `slope`). Uma malha sem normal fica sem o termo.
- A espuma por inclinação não depende de `foam`: uma água sem espuma nenhuma (`foam` 0) pode ter espuma só onde cai.
- Não cobre espuma em água plana (o poço ao pé da queda). Isso continua sendo da margem e da correnteza.
