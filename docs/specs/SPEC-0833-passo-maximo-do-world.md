# SPEC-0833 - `World.maxStepMs`: o quadro longo vira vários passos curtos

**Data:** 2026-12-28
**Status:** implementado
**Relacionado:** ADR-0832 (a escolha e as medidas)

## Contexto

O `world.tick(dt)` entrega o quadro inteiro a cada sistema. Abaixo de ~30 fps a física de plataforma e as regras de
jogo dão outro resultado: pulo mais baixo, queda que atravessa o chão (ADR-0832).

## Decisão

- `World.maxStepMs: number`, padrão `Infinity`.
- `Infinity`, `NaN`, zero ou negativo: desligado. `tick(dt)` roda cada sistema uma vez com `dt`, como antes.
- Valor finito e positivo: `tick(dt)` roda `n = ceil(dt / maxStepMs)` passos, cada um com `dt / n`, e em cada passo
  todos os sistemas, em ordem de prioridade. `n` vai de 1 a `MAX_STEPS_PER_TICK` (8); acima disso o passo fica em
  `maxStepMs` e o resto do quadro é descartado.
- `dt` menor ou igual a `maxStepMs` dá um passo só, com o `dt` recebido.
- `dt` zero ou negativo: um passo com o `dt` recebido, como antes (os sistemas já tratam).
- `pauseWhen` é consultado a cada passo. O perfil por sistema soma os passos do quadro.

Uso no jogo:

```ts
game.world.maxStepMs = 1000 / 60
```

## Consequências

- Teste de regressão (`tests/ecs/worldMaxStep.test.ts`): sem a opção, a sequência de chamadas é idêntica à de antes;
  com ela, o pulo de 2,42 m/s sobe o mesmo a 10, 15, 20 e 60 fps, e a queda que a 10 fps atravessava uma plataforma
  de mão única pousa nela.
- Sistemas rodam mais de uma vez por quadro quando o quadro é longo: não contar quadros dentro de `update`.
