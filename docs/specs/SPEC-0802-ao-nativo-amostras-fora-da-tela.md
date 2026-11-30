# SPEC-0802 - AO do host: amostra fora da tela não conta como oculta

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0791 (oclusão de ambiente), ADR-0789

## Contexto

Depois da correção da SPEC-0791, o export do INFERNO ainda mostrava, só com o AO ligado:

- faixas finas no chão ao pé de uma parede;
- metade da estrada mais escura, com a fronteira a uma distância fixa da câmera, andando com o jogador.

A/B no export, 30/11: base, sem a amostragem da sombra, sem AO e sem pós. As faixas somem já sem o AO; a sombra não é a
causa. Um build de depuração que mostrava só o buffer do AO revelou uma faixa de distância mais escura no chão perto da
câmera, com a borda de cima reta (em chão plano, distância constante é linha horizontal na tela).

A causa: cada amostra do hemisfério (raio de 1,2 m no jogo) é projetada na tela e comparada com a profundidade daquele
ponto. Perto da câmera, parte das amostras projeta abaixo da borda da tela. O `sceneDepth` prende o UV na borda e
devolve a profundidade da última linha, mais perto que a amostra, e ela contava como oculta. A faixa começa onde as
primeiras amostras saem da tela.

Descartado no caminho: limitar a inclinação do núcleo (amostras a pelo menos 24° do plano). O erro continuou no export
com essa mudança.

## Decisão

- No `fsAo` do host (`kAoWgsl`, `post_shaders.cpp`), a amostra cujo UV projetado sai de [0, 1] é ignorada: não soma
  oclusão (a contagem do denominador não muda, como no GTAO, que trata o que não se vê como livre).
- O resto do AO não muda (núcleo, viés, normal, blur).

## Teste

`cortex_host_tests` (`post_ao_test.cpp`): o WGSL do AO traz o descarte da amostra fora da tela.

## Validação

Export do INFERNO, com o AO ligado: sem a faixa escura que anda com o jogador e sem as faixas ao pé da parede.
