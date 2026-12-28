# ADR-0832 - Passo máximo da simulação no `World`, por opção do jogo

**Data:** 2026-12-28
**Status:** aceito
**Relacionado:** SPEC-0833 (comportamento), SPEC-0648 (quadro longo no `CharacterPhysicsSystem`), SPEC-0671/ADR-0672 (subpasso do Rapier), SPEC-0515 e SPEC-0667 (resolução e escala de render)

## Contexto

O Backstitch (2.5D, `PlatformerPhysicsSystem`) quebrou num PC com RX 580 e monitor 4K: o pulo não alcançava os
degraus, o coelho atravessava o chão da caverna e as regras das fases se desencontravam. Em 1080p não acontecia.

A causa tem dois elos, os dois reproduzidos em 28/12/2026:

1. **Resolução vira fps.** O host desenha em `monitor × renderScale` (padrão 2,0). Num monitor 4K o alvo interno é
   7680×4320, quatro vezes os pixels de 1080p. Na RX 6600, a fase `subsolo` cai de ~75 fps para 15 a 30 fps com esse
   alvo; a RX 580 fica perto de 10 a 15. Com a janela em 4K lógico e a mesma câmera, a imagem é a mesma de 1080p
   (diferença média de 1,2 em 255): nada no desenho depende do tamanho da tela.
2. **fps baixo vira outra simulação.** O `GameLoop` entrega o quadro inteiro ao `world.tick`, até 100 ms, e os
   sistemas integram esse passo de uma vez. Com `jumpSpeed` 2,42 e gravidade 9,8, o pulo sobe 27,9 cm a 60 fps,
   23,9 a 20, 22,3 a 15 e 19,0 a 10: os degraus de 20 a 25 cm deixam de ser alcançáveis. Na cena real do `subsolo`,
   a 10 fps, a queda de 1 m atravessa o chão em x de 52 a 54. Os testes de fase do jogo passam a 30, 60 e 144 fps e
   falham em 13, 18 e 32 casos (de ~100) a 20, 15 e 10 fps.

O teto de 100 ms do `GameLoop` evita o passo gigante, mas 100 ms ainda é seis vezes o passo em que o jogo foi afinado.

## Alternativas

1. **Subpasso dentro do `PlatformerPhysicsSystem`.** Corrige pulo e queda, mas as regras do jogo (vento, correnteza,
   gangorra, balanço) continuam recebendo o quadro inteiro, e cada sistema de física teria o seu subpasso.
2. **`onFixedUpdate` do `GameLoop` com acumulador.** É o modelo clássico, mas o `Game` não o usa: adotá-lo muda a
   ordem do quadro de todo jogo e pede interpolação no desenho para não tremer.
3. **Passo máximo no `World.tick`**: o quadro é dividido em passos iguais de no máximo `maxStepMs`, e todos os
   sistemas rodam uma vez por passo.
4. **Só baixar o custo de render em 4K.** Necessário (fica como pendência abaixo), mas não basta: qualquer máquina
   lenta, ou qualquer travada, volta a entregar quadros longos.

O Godot roda a física em passo fixo (`physics_ticks_per_second`, 60) com até `max_physics_steps_per_frame` (8) passos
por quadro; o Unity faz o mesmo com `fixedDeltaTime` e `maximumDeltaTime`.

## Decisão

Alternativa 3. `World.maxStepMs` (padrão `Infinity`, desligado): com um valor finito, `tick(dt)` divide `dt` em
passos iguais de no máximo `maxStepMs`, até 8 por chamada, com a mesma conta do subpasso do Rapier
(`physicsSubsteps`). Passos iguais, sem acumulador: o estado no fim do `tick` é o do instante do quadro, então o
desenho não precisa de interpolação.

O jogo liga com uma linha (`game.world.maxStepMs = 1000 / 60`). Sem ligar, o `tick` é o de hoje, chamada por
chamada.

## Consequências

- Com o passo máximo em 1/60 s, a simulação a 10 fps é a mesma de 60 fps com a entrada lida a cada 6 passos.
- Todo sistema do mundo roda uma vez por passo, inclusive os que só precisariam de uma por quadro
  (`Object3DSyncSystem`, câmera): a 10 fps são 6 execuções por quadro. O custo cresce justo quando o quadro já está
  lento, mas esses sistemas são baratos perto do desenho, e o teto de 8 passos limita a conta.
- A entrada é lida por quadro: uma tecla apertada vale para todos os passos do quadro. No `PlatformerInputSystem`, um
  pulo pedido no quadro em que o personagem pousa sai no mesmo quadro.
- `onUpdate` e `onLateUpdate` do `Game` continuam recebendo o quadro inteiro: lógica de jogo que precise do passo
  máximo fica num `System`.
- Acima de `8 × maxStepMs` o excedente do quadro é descartado (o jogo desacelera), como já faz o teto do `GameLoop`.

## Pendência (fora desta mudança)

O alvo de 7680×4320 num monitor 4K é o que derruba o fps. A SPEC-0515 já deixou "monitor que não seja 1080p" no
backlog do PRD-0009: falta um teto para o alvo interno do host (por exemplo, altura máxima declarada no
`cortex.json`). Até lá, o jogo pode declarar `"renderScale": 1`, que num monitor 4K custa o mesmo que 1080p com
escala 2.
