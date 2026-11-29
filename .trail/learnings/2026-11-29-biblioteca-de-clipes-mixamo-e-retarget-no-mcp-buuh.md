---
title: Biblioteca de clipes do Mixamo vira um GLB e o retarget para o NPC e feito em Node, alinhando so braco e perna
author: Buuh
date: 2026-11-29
branch: feat/anim-biblioteca-retarget
cost: { minutes: 50, tokens: 400000 }
id: l-b82e05a4
scope: repo
status: active
src: agent
touches:
  - mcp/anim/retarget.ts
  - mcp/anim/importScript.ts
  - mcp/tools/animImport.ts
  - mcp/tools/anim.ts
  - docs/adrs/ADR-0771-biblioteca-de-clipes-e-retarget-no-mcp.md
  - docs/specs/SPEC-0772-anim-import-fbx-e-clipe-base-de-outro-glb.md
---

## Decided
O usuario escolheu o Mixamo como fonte de movimento capturado e baixa por lista de tipos (script dele, no console do navegador: `F:/ai-scripts/mixamo/`). `anim_import_fbx` junta a pasta de FBX num GLB so com esqueleto e um clipe por arquivo; `anim_write_clip { base, baseGlb }` leva o clipe ao esqueleto do personagem (ADR-0771, SPEC-0772). Provado com 43 clipes (biblioteca de 10,9 MB) no Nico Bell do Port Hollow: 24 ossos casados, auxiliares de cotovelo e joelho com metade do giro.

## Tried and ruled out
- Copiar o giro local osso a osso pelo nome: o Mixamo esta em pose T e o NPC em pose A, o braco sai 45 graus fora.
- Alinhar a direcao de descanso de TODOS os ossos: o corpo inteiro inclinou para tras e a cabeca olhou para cima. Na coluna e no pescoco a direcao do osso muda de um rig para outro por onde a junta foi posta (o pescoco do NPC vai 32 graus para a frente ate a cabeca), nao pela pose. O alinhamento vale so para os ossos longos de braco e perna.
- Juntar as acoes num armature so dentro do Blender: cada FBX vira um GLB temporario e a juncao e o `replaceAnimations` que ja existe, casando os nos pelo nome.

## Watch out
- A busca do Mixamo por nome devolve o primeiro resultado, e ha varios clipes com o mesmo nome: `Talking` e `Pointing` vieram SENTADOS, `Arms Crossed` virou "Female Sitting Pose" e `Cowering` virou "Great Sword Power Up". Antes de culpar o retarget, medir o FBX de origem: `F:/ai-scripts/mixamo/pose_check.py` da a altura do quadril e a direcao da coxa.
- FBX do Mixamo: 65 ossos com prefixo `mixamorig:`, armature em escala 0,01 girado 90 graus em X, quadril a 1,04 m. O `sanitizeNodeName` tira o `:` (vira `mixamorigHips`).
- A pasta Downloads do usuario e `E:\Downloads` (redirecionada), nao a do perfil.
- O prefixo de categoria do script de download nao chega ao nome do arquivo: separar por tipo com `F:/ai-scripts/mixamo/organize.mjs`.
- Dedos nao casam (o NPC tem `HandFingers`/`HandThumb`, o Mixamo tem `HandIndex1`...): a mao fica na pose de descanso.

## In the code:
- Conta do retarget em `mcp/anim/retarget.ts` (`retargetClip`): `W_dst(t) = W_org(t) . W_org_descanso^-1 . A . W_dst_descanso`, quadril pela razao das alturas, `inPlace` zera o deslocamento horizontal.
- `keys` do `anim_write_clip` e opcional quando ha `base`.
