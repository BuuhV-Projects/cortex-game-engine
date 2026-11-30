# SPEC-0796 - Sistema de horário (travado ou ciclo rápido)

**Data:** 2026-11-30
**Status:** proposto

## Contexto

Um jogo quer escolher entre uma hora fixa (o INFERNO trava a noite) e um ciclo de dia completo rápido (~3 min), e
usar o horário para validar o visual de dia. Pelo mapeamento: no nativo cabe uma `DirectionalLight` só; ligar/desligar
`scene.fog` ou trocar o `environment` recompila pipelines; a exposição no nativo vai pelo composite do host.

## Decisão

- **Módulo puro** `src/scene/timeOfDayCurve.ts` (sem three): dada a hora (0–24) e uma tabela de keyframes, devolve
  direção/cor/intensidade da luz (sol de dia, lua de noite, cruzando no horizonte com intensidade ~0), cores e
  intensidade do hemisfério, cor/near/far da neblina linear, exposição, `environmentIntensity`,
  `backgroundIntensity` e, se houver `PostFX`, cor/densidade da neblina de altura e intensidade dos raios.
  Interpolação suave entre keyframes, com volta da meia-noite.
- **Aplicador** `src/scene/TimeOfDay.ts`: `new TimeOfDay({ lighting, scene, renderer, postfx?, keyframes?, mode })`,
  `mode = { lockedHour } | { cycleSeconds }` (padrão do ciclo 180 s), `update(dt)`, `setHour(h)`, `hour`.
  Só escreve valores: uma `DirectionalLight` (sol ou lua), hemisfério (no nativo reaplicando o preenchimento
  ambiente), `scene.fog` sempre um `Fog` (variando cor/near/far), exposição por `postfx.setExposure` ou pelo
  tone mapping do host, `environmentIntensity`/`backgroundIntensity`. Nada recompila pipeline.
- **Opcional:** a engine não cria `TimeOfDay` sozinha. Sem ele, nada muda. Keyframes padrão (madrugada, nascer, dia,
  pôr, noite) exportados para o jogo partir deles.

## Teste

Puro: hora travada devolve os valores do keyframe; ciclo de 180 s passa as 24 h; volta da meia-noite contínua; troca
sol/lua no horizonte sem salto de direção com intensidade alta. Aplicador: escreve nos objetos esperados sem trocar o
tipo de `scene.fog` nem o `environment`; sem `TimeOfDay`, o `LightsBlock` nativo é o de antes.

## Medição

Ciclo ligado no export: sem recompilação de pipeline (contador do `NativePipelineStore`) e mesmo fps que travado.
