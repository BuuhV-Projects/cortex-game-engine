# SPEC-0804 - Horário travado: a neblina linear é aplicada quando a `Fog` aparece

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0796 (sistema de horário)

## Contexto

Com hora travada (`{ lockedHour }`), o `TimeOfDay` aplica os valores uma vez, no construtor, e o `update` não faz
nada. A neblina linear só é escrita se `scene.fog` já for uma `Fog`.

No navegador com o editor (F2) e no Studio, o jogo abre em modo de edição, e o editor tira a neblina da cena enquanto
está ativo (`attachEditor`: `scene.fog = null` no editor, a `Fog` guardada volta no Play). O `TimeOfDay` criado no
carregamento encontra `scene.fog` nula, não escreve nada, e no Play a `Fog` que volta é a do `level.json`.

No INFERNO (30/11, navegador, fim de tarde travado às 17h) a neblina em jogo continuou a da noite (`#2f353c`,
15 a 140 m) em vez da do keyframe do dia (120 a 900 m): morro e árvores a 200 m saíam como silhueta escura, e o mar
distante virava uma faixa escura no horizonte. No export (sem editor) a `Fog` existe no carregamento e o problema não
aparece.

## Decisão

- Quando `_applyScene` não encontra uma `Fog` linear, o `TimeOfDay` marca a neblina como pendente.
- Em hora travada, o `update` continua sem avançar a hora, mas, com a neblina pendente, reaplica os valores de cena
  do último sample (intensidades do ambiente e do fundo, e a neblina). Assim que a `Fog` aparece, ela recebe cor,
  near e far da hora travada, e a pendência acaba.
- O resto não muda: o tipo de `scene.fog` nunca é trocado, `FogExp2` e cena sem neblina ficam como estão (a
  reaplicação só reescreve dois números por quadro enquanto não houver `Fog`), e no ciclo o `update` já reaplica tudo.
- Quem trava a hora precisa chamar `update(dt)` por quadro para a neblina tardia entrar (o exemplo da classe já chama).

## Teste

`tests/scene/TimeOfDayLateFog.test.ts`: hora travada sem `Fog` no construtor; a `Fog` criada depois recebe os valores
no `update` seguinte; com a `Fog` presente desde o início, o `update` travado não reescreve nada; `FogExp2` segue
intocada.

## Validação

Navegador, INFERNO às 17h: em jogo `scene.fog` passou de `#2f353c` 15 a 140 m (noite do `level.json`) para a do
keyframe do dia, e o morro distante deixou de ser silhueta escura. No export nativo (sem editor) nada muda.
