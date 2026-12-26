# SPEC-0824 - Vibração do controle, igual no navegador e no export nativo

**Data:** 2026-12-25
**Status:** aceito (falta sentir num controle físico)

## Contexto

A engine lia o controle, mas não vibrava: nem o `GamepadManager` nem o host tinham rumble. O jogo Caminho de Casa tem o
controle do Xbox como foco e precisa disso.

## Decisão

- **API pública**, no `GamepadManager`:
  - `rumble(index, { strong?, weak?, durationMs })`: `strong` é o motor grave (esquerdo) e `weak` o agudo (direito), de
    0 a 1. Um pedido novo substitui o anterior. Devolve `false` quando não há como vibrar.
  - `stopRumble(index)`: para na hora.
- **Limites:** intensidade presa em 0..1 e duração em 0..5000 ms (o teto da Gamepad API). Valor não finito vira 0.
- **Sem controle, sem motor, sem suporte ou sem foco:** não faz nada e não lança erro. A recusa assíncrona do navegador
  também é engolida, porque vibração é enfeite e nunca pode derrubar o jogo.
- **Navegador/Studio:** `Gamepad.vibrationActuator.playEffect('dual-rumble', …)` e `reset()`.
- **Host nativo:** o `input-bridge.js` põe em cada controle um `vibrationActuator` com a mesma forma, sobre
  `__cortexInput.rumble(index, strong, weak, ms)` (`SDL_RumbleGamepad`). O objeto é criado uma vez por slot, não por
  quadro. Perder o foco da janela para a vibração, como o navegador faz.

## Diferenças aceitas do host

- A promessa do `playEffect` resolve ao iniciar, não ao terminar.
- `startDelay` é ignorado e só existe `dual-rumble` (sem `trigger-rumble`).

## Fora do escopo

Opção de desligar a vibração: é preferência do jogo, que decide se chama `rumble`.

## Teste

Vitest com controle simulado: intensidade e duração chegam ao atuador, valores fora da faixa são presos, parar, e os
casos sem suporte. O shim do host é testado com um `__cortexInput` falso. A chamada ao SDL só se confirma com controle
físico.
