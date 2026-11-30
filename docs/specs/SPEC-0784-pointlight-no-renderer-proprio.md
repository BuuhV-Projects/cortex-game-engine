# SPEC-0784 - `PointLight` no renderer próprio (slots de spot), luz apagada não conta

**Data:** 2026-11-29
**Status:** aceito

## Contexto

O bloco de luzes do renderer próprio (`src/render/native/frame/lights.ts`, SPEC-0535) só desenhava sol, hemisfério e
spots: qualquer `PointLight` visível fazia `lightsRefusal()` = `lights:PointLight` e **todo material lit da cena** ia
para o three em JS. No INFERNO: brasas (`game/ambience.ts`), fenda (`game/fissure.ts`) e o clarão do tiro
(`game/weaponView.ts`, intensidade 0 quase sempre) — o censo mostrava `standard:lights:PointLight` em todos os lit.

## Decisão

- **Ponto = spot de cone aberto.** O `PointLightDataNode` do three usa a mesma atenuação do spot
  (`getDistanceAttenuation`, corte + decaimento) sem o cone. O bloco grava o ponto num slot de spot com
  `cone = (-2, -1.5)`: `smoothstep(-2, -1.5, dot)` é exatamente `1` para todo `dot ∈ [-1, 1]`, e a direção do slot
  fica `(0, 0, 1)` (não é lida com o cone aberto). O WGSL do bloco e dos modelos **não muda** (nem binding novo): o
  orçamento de uniform buffers do grupo 1 fica igual (SPEC-0783).
- **Teto:** o three no host limita spots e pontos a 8 cada (`DynamicLightingSwitch.ts`); o bloco tem 8 slots no
  total. Spots além de 8 continuam cortados como antes (o three também corta). Se spots + pontos passarem de 8, o
  bloco recusa (`lights:punctualCount`) — o three desenharia luzes que o nativo perderia.
- **Luz que não ilumina não conta.** Luz com `intensity <= 0` (ou invisível, ou fora das layers da câmera, como já era)
  é pulada antes de tudo: não ocupa slot e não recusa. O clarão do tiro só ocupa um slot no quadro em que acende.
- `PointLight` com `castShadow` recusa (`lights:pointShadow`), como o spot com sombra.

## Teste

`tests/render/native/lightsPoint.test.ts`: o ponto vai para o slot com posição em view space, corte, decaimento e cone
aberto; intensidade 0 não conta nem recusa; spots + pontos > 8 recusa; ponto com sombra recusa. O WGSL do bloco tem o
mesmo hash de antes.

## Consequências

- Paridade: a soma por luz é a do three (`cor · 1 · atenuação` = `cor · atenuação`, exato em float).
- Cenas com pontos deixam de cair inteiras no three em JS.
