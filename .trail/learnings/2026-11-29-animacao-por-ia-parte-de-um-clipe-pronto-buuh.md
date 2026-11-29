---
title: Animacao por IA sai dura quando parte do descanso - o clipe novo parte de um clipe de mocap que o GLB ja tem
author: Buuh
date: 2026-11-29
branch: feat/anim-clipe-base
cost: { minutes: 40, tokens: 300000 }
id: l-7c41d9e6
scope: repo
status: active
src: agent
touches:
  - mcp/anim/baseClip.ts
  - mcp/anim/keyposes.ts
  - mcp/tools/anim.ts
  - docs/adrs/ADR-0769-animacao-por-ia-parte-de-um-clipe-pronto.md
  - docs/specs/SPEC-0770-anim-write-clip-com-clipe-base.md
---

## Decided
O `anim_write_clip` aceita `base`: o clipe novo copia os canais de um clipe que o GLB ja tem e as poses do Claude mexem so nos nos citados (`blend: replace` ou `add`). Motivo: no primeiro teste num NPC de missao do Port Hollow (aceno do Nico Bell, npc-137), o usuario reprovou duas versoes feitas so com poses sobre o descanso. Com o `idle` de mocap por baixo e o gesto em `add`, o corpo respira e muda o peso sem ninguem escrever isso.

## Tried and ruled out
- Aceno girando o braco so em Z: a palma, que no descanso olha para a coxa, termina virada para o lado. Tem que torcer o braco 90 graus no proprio eixo antes de subir.
- Aceno so com o antebraco balancando: o usuario achou feio ("o braco tambem se move quando se acena"). Braco, antebraco e punho balancam defasados, com tronco e cabeca acompanhando.
- Interpolar o Euler direto de "zero" ate a pose erguida com torcao: o caminho no meio fica estranho. Gerar poses densas (a cada 0,1 s) com a subida e a torcao escaladas por um envelope.

## Watch out
- O Claude ve a animacao em quadros parados e nao percebe defeito de naturalidade: os dois defeitos acima foram apontados pelo usuario. Conferir de frente E de lado, e olhar a palma.
- O giro do filho e nos eixos do modelo carregados pelo pai: depois de torcer o braco, o eixo do balanco do antebraco deixa de ser Z e vira o eixo torcido. Calcular em eixo-angulo e converter para Euler XYZ (R = Rx.Ry.Rz), nao chutar os tres numeros.
- NPC de missao do Port Hollow (F:/dev-jogos/port-hollow, `assets/personagens/npc/<codigo>-skinned.glb`) ja vem com rig de 34 ossos e 22 clipes: nao passa pelo `anim_rig`. Tem ossos auxiliares (`*ElbowHelper`, `*KneeHelper`) que precisam de metade do giro do antebraco/perna.
- Com `loop`, o ciclo so fecha se a duracao cobrir um numero inteiro de voltas do base (idle do Port Hollow: 8,33 s).

## In the code:
- Leitura e soma do base em `mcp/anim/baseClip.ts` (`sampleChannel`, `addOverBase`); `bakeClip(spec, rig, base?)` em `mcp/anim/keyposes.ts`.
- `readAnimations` devolve o indice do no em cada canal (no homonimo volta ao mesmo no).
