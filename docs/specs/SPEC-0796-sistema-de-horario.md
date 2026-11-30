# SPEC-0796 - Sistema de horário (travado ou ciclo rápido)

**Data:** 2026-11-30
**Status:** em andamento (implementado no navegador e no host nativo, opcional; medição no export do INFERNO pendente)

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
- **Detalhes fixados na implementação:** `mode` é opcional (padrão: ciclo de 180 s começando às 12 h;
  `{ cycleSeconds?, startHour? }`). A trajetória (`path = { tilt, azimuth }`, padrão inclinação ~29° e nascer em +X
  às 6 h) põe sol e lua em pontos opostos do mesmo círculo; a intensidade da luz e dos raios é multiplicada por um
  apagamento no horizonte (`HORIZON_FADE_ELEVATION`, ~7°), então a troca sol/lua sempre acontece com a luz em ~0. A sombra segue
  o astro aceso: só a posição da `DirectionalLight` anda (alvo e câmera de sombra ficam), e no nativo o
  `LightsBlock` lê posição/alvo pelo `matrixWorld`.
  `scene.fog` só é escrita se o jogo já tiver criado uma `Fog` linear (com `FogExp2` ou sem neblina, fica como está —
  criar a `Fog` recompilaria). Neblina de altura e raios vão para `postfx.setHeightFog`/`setSunShafts` só se o
  `postfx` (duck-typed) tiver o método. No nativo sem `postfx`, a exposição reconfigura o composite do host
  (`enableNativeToneMapping`) só quando o valor muda.
- **Ambiente:** o keyframe tem `ambientScale` (opcional, padrão 1 = o ambiente que o jogo criou). Com
  `lighting.ambient` (opcional; o retorno do `setupOutdoorLighting` traz), `ambient.intensity = base·ambientScale`
  no navegador; no nativo o preenchimento somado ao hemisfério entra como `cor·I + fill·ambientScale`. Sem isso a
  noite ficava lavada pelo ambiente constante do preset.
- **Exposição:** com `postfx`, por `PostFX.setExposure` (navegador: `toneMappingExposure`, lido pelo
  `renderOutput`; nativo: reenvia a config do composite, só se mudou e só pelo dono atual do host). Sem `postfx`,
  `toneMappingExposure` e, no nativo, o composite do host **só se o tone mapping do preset já estiver ligado lá**
  (`nativeToneMappingActive()`): o `TimeOfDay` nunca liga ACES num jogo que não pediu.
- **Neblina de altura e raios:** `setHeightFog`/`setSunShafts` são da SPEC-0792/0793 (o `PostFX` desta frente
  ainda não os tem; o `TimeOfDay` pula o método ausente). Contrato para aquelas frentes: os métodos só AJUSTAM um
  efeito com que o `PostFX` foi criado — com o efeito desligado são no-op, senão os keyframes padrão ligariam
  neblina/raios que o jogo não pediu. Ao integrar, cobrir com teste.
- **Opcional:** a engine não cria `TimeOfDay` sozinha. Sem ele, nada muda. Keyframes padrão (madrugada, nascer, dia,
  pôr, noite) exportados para o jogo partir deles.

## Teste

Puro: hora travada devolve os valores do keyframe; ciclo de 180 s passa as 24 h; volta da meia-noite contínua; troca
sol/lua no horizonte sem salto de direção com intensidade alta. Aplicador: escreve nos objetos esperados sem trocar o
tipo de `scene.fog` nem o `environment`; sem `TimeOfDay`, o `LightsBlock` nativo é o de antes.

## Medição

Ciclo ligado no export: sem recompilação de pipeline (contador do `NativePipelineStore`) e mesmo fps que travado.
**Pendente:** ainda não medido — fazer no export de um jogo (ex.: INFERNO com hora travada e com ciclo) antes do
merge, conferindo também a sombra com a lua.
