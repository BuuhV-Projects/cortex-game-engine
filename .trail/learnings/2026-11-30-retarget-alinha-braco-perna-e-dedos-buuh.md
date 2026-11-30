---
title: Retarget do Mixamo alinha braço, perna e as falanges dos dedos; coluna, pescoço, mão e pé seguem sem alinhamento
author: Buuh
date: 2026-11-30
branch: fix/retarget-dedos
id: l-82d0aac6
scope: repo
status: active
replaces: l-b82e05a4
src: agent
touches:
  - mcp/anim/retarget.ts
  - tests/mcp/animRetarget.test.ts
  - docs/specs/SPEC-0772-anim-import-fbx-e-clipe-base-de-outro-glb.md
  - docs/specs/SPEC-0800-retarget-alinha-os-dedos.md
---

## Decided
O retarget do `anim_write_clip` com `baseGlb` (ADR-0771, SPEC-0772) alinha a direção de descanso de cada osso cujo nome termina em `arm`/`leg` (Arm, ForeArm, UpLeg, Leg) e, desde a SPEC-0800 (30/11), também das falanges dos dedos (`Thumb`, `Index`, `Middle`, `Ring`, `Pinky` 1 a 3). Nos dedos, como no braço, a direção do osso é anatômica: a diferença entre rigs é de pose de descanso (a base do dedão de cada autor), não de onde a junta foi posta. Sem o alinhamento o polegar saía torto: no INFERNO (`Handgun Idle` no soldado CC) a ponta do dedão ficava reta (1,7° de desvio) em vez de cruzar o cabo (−28,9° no mocap); com ele, −23,2°.

## Tried and ruled out
- Copiar o giro local osso a osso pelo nome: o Mixamo está em pose T e o NPC em pose A, o braço sai 45 graus fora.
- Alinhar a direção de descanso de TODOS os ossos: o corpo inteiro inclinou para trás e a cabeça olhou para cima. Na coluna e no pescoço a direção do osso muda de um rig para outro por onde a junta foi posta (o pescoço do NPC vai 32 graus para a frente até a cabeça), não pela pose. Coluna, pescoço, mão e pé continuam sem alinhamento próprio.

## Watch out
- Clipes gravados antes de 30/11 têm os dedos com o erro antigo: para corrigir um personagem, regrave os clipes dele.
- Dedo sem filho com par no destino (falange final de um rig sem a ponta) herda o alinhamento do pai.
- Rig sem os nomes `HandIndex1`… (o NPC do Port Hollow tem `HandFingers`/`HandThumb`) não casa os dedos: a mão fica na pose de descanso.

## In the code:
- `LIMB` em `mcp/anim/retarget.ts`; conta `W_dst(t) = W_org(t) · W_org_descanso⁻¹ · A · W_dst_descanso`.
- Teste: `tests/mcp/animRetarget.test.ts`, "as falanges são alinhadas".
