# SPEC-0788 - Corrida na câmera em primeira pessoa (opt-in)

**Data:** 2026-11-29
**Status:** aceito

## Contexto

O `FirstPersonCameraSystem` anda a uma velocidade só (`moveSpeed`). A ação `sprint` existe no catálogo (ADR-0164),
mas a câmera em primeira pessoa não a lê: no INFERNO: EXIT RUN, o jogador apertava L3 (ou Shift) e nada acontecia.
Num controle, segurar o L3 apertado enquanto empurra o analógico é desconfortável; o padrão dos FPS é um toque para
começar a correr.

## Decisão

Opção nova `sprintSpeed?: number` (m/s). Ausente = sem corrida, comportamento idêntico ao de antes.

Com ela e com `actions`:

- **Toque para correr:** apertar a ação `sprint` liga a corrida, que continua enquanto houver movimento.
- **Segurar também corre:** com a ação segurada (Shift), a corrida vale mesmo sem o toque.
- **Para ao parar:** soltar o movimento desliga a corrida; para voltar a correr, novo toque.
- Velocidade = `sprintSpeed` no lugar de `moveSpeed` enquanto corre. Getter `sprinting` para o jogo (animação,
  balanço da arma, fôlego).

## Consequências

- Sem `sprintSpeed`, nada muda (teste de igualdade).
- O jogo decide se a corrida cancela a mira, o tiro ou a recarga; a câmera só move.
