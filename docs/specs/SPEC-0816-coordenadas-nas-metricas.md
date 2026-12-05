# SPEC-0816 - Coordenadas no HUD de métricas

**Data:** 2026-12-04
**Status:** implementado
**Base:** HUD de métricas do modo debug (`src/ui/DebugHud.ts`, export `--debug` ou `?cortexHud=1`)

## Contexto

Testando um jogo no export, o dono aponta problemas de cenário por print. Sem a posição na tela, achar o lugar no mapa
é adivinhação (no INFERNO: EXIT RUN levou várias rodadas de medição para casar cada print com o rio ou a costa). O dono
pediu: "uma info no canto superior direito que pode ser ativada ou desativada: as coordenadas. Ajuda na investigação
saber onde foi no mapa que tava o problema a partir de um print. Isso deveria fazer parte das métricas."

## Decisão

- **Painel de coordenadas** no canto superior direito, parte do HUD de métricas: só existe quando as métricas estão
  ligadas (export `--debug`, `?cortexHud=1` ou o menu do Studio). Sem métricas, nada muda.
- **Conteúdo:** posição de mundo da câmera que desenha o quadro, `X  Y  Z` em metros com uma casa, e o rumo para onde
  ela olha, em graus e com o ponto cardeal (N = −Z, L = +X, como o three olha por padrão), por exemplo
  `X 65.0  Y 4.2  Z 150.0  ·  167° S`. Atualiza a cada 250 ms.
- **Liga e desliga com F3** (a convenção de coordenadas na tela de jogos de PC). Começa ligado junto com as métricas.
  Esconder o HUD inteiro (menu do Studio) esconde também o painel.
- **Sem tocar no `Game.ts`** (1.080 linhas, acima do limite): a câmera do quadro chega pelo `PerfTrace.tick`, que o
  `Game` já chama a cada quadro com a câmera ativa; ele a registra em `debugCamera.ts`, que o painel lê.
- Módulos internos (`src/core/debugCamera.ts`, `src/ui/DebugCoords.ts`), fora da API pública.

## Consequências

- A posição é da câmera (o olho do jogador em primeira pessoa; a câmera do editor no F2), não do corpo do personagem.
- F3 fica reservado pelo HUD de métricas quando ele está ligado; um jogo que use F3 recebe a tecla também (o painel só
  escuta, não consome).
- Teste: formatação e rumo (`formatCoords`) e o liga/desliga.
