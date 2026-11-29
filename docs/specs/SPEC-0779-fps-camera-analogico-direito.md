# SPEC-0779 - Câmera de 1ª pessoa: analógico direito e giro acessível ao jogo

**Data:** 2026-11-29
**Status:** aceito

## Contexto

O `FirstPersonCameraSystem` só girava a visão pelo mouse (com pointer lock), e o yaw/pitch era privado. Um jogo
FPS (INFERNO: EXIT RUN) precisa de duas coisas que faltavam:

1. Girar a visão pelo **analógico direito do controle Xbox** (regra do projeto: 100% jogável no controle). As
   ações `lookLeft/lookRight/lookUp/lookDown` (eixos 2/3) já existiam em `src/input/defaultActions.ts`, mas
   nenhum sistema de 1ª pessoa as lia.
2. Ler e escrever o giro a partir do jogo, para mira travada no inimigo.

## Decisão

1. Nova opção `lookSpeed` em `FirstPersonCameraOptions` (rad/s com o stick no fundo). Padrão `2.6`.
2. Quando o sistema recebe `actions`, a cada quadro não pausado:
   - `yaw -= actions.axis('lookLeft', 'lookRight') * lookSpeed * dt`
   - `pitch -= actions.axis('lookUp', 'lookDown') * lookSpeed * dt`

   O sinal é o mesmo do mouse: stick para a direita gira para a direita; empurrar para cima olha para cima. O
   pitch fica preso ao `PITCH_LIMIT` existente (~85°).
3. O stick **não** depende de pointer lock (o controle não trava o cursor). O mouse continua exigindo pointer lock.
4. Pausado (editor F2 / pause), nem mouse nem stick giram — o update retorna antes, como já fazia.
5. API pública nova: getters `yaw` e `pitch` (rad) e `setLook(yaw, pitch)`, que prende o pitch ao limite. O
   personagem vira junto porque o movimento e `t.rotationY` já usam o yaw.

## Consequências

- Jogos que passam `game.actions` (ex.: via `setupFirstPerson`) ganham olhar pelo analógico direito sem código.
- Sem `actions`, nada muda: só o mouse gira.
- `setLook` sobrescreve o giro do quadro; mira travada deve chamá-lo a cada quadro em que estiver ativa (o
  input do jogador soma por cima no quadro seguinte).
- Sem aceleração/curva de resposta do stick nem inversão de eixo: valem a zona morta e o mapeamento do
  `InputActions`. Adicionar quando o jogo pedir.
