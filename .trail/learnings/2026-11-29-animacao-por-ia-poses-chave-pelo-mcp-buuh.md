---
title: Animação por IA na Cortex é o Claude autorando poses-chave pelo MCP; o AnimGen da Unreal não gera clipe a partir de texto
author: Buuh
date: 2026-11-29
branch: worktree-anim-ia-mcp
cost: { minutes: 60, tokens: 600000 }
id: l-7c41e9a2
scope: repo
status: active
src: agent
touches:
  - mcp/tools/anim.ts
  - mcp/anim/keyposes.ts
  - mcp/anim/glbSkeleton.ts
  - mcp/anim/renderClip.ts
  - electron/renderer/glbAnimations.ts
  - docs/adrs/ADR-0765-animacao-por-ia-poses-chave-pelo-mcp.md
  - docs/specs/SPEC-0766-ferramentas-de-animacao-por-poses-chave.md
---

## Decided
O pedido era "fazer o AnimGen da Unreal na Cortex". O AnimGen (plugin experimental da UE 5.8, nao 5.9) NAO cria clipe a partir de descricao: e um controlador de personagem aprendido, treinado com o mocap do proprio estudio (5-10 min por andar e estilo, 4-18 h de treino em GPU), que gera a pose em runtime no lugar do blend. O que o usuario queria de fato era autoria de clipes por IA para NPC/animal/prop. Ficou: tres tools do MCP `cortex` (`anim_skeleton`, `anim_write_clip`, `anim_preview`) em que o Claude descreve poses-chave e ve uma folha de quadros (ADR-0765, SPEC-0766). O giro vem nos eixos do MODELO na pose de descanso, nao no eixo local do osso, porque o local muda de rig para rig.

## Tried and ruled out
- Controlador neural tipo AnimGen: exige acervo de mocap e inferencia por personagem por quadro, inclusive no host nativo (Hermes sem JIT).
- Modelo de texto->movimento local (familia MDM/MoMask): GPU + Python + pesos de bases com licenca de pesquisa, so humanoide, retarget obrigatorio. Pode entrar depois como outra fonte das mesmas poses.
- Usar a ponte do painel Auto-rig para a previa: so responde com o Studio aberto na aba Animacoes e com personagem do projeto; o Blender headless serve a qualquer GLB.

## Watch out
- No glTF o +X e a ESQUERDA do modelo (ele olha para +Z). Braco esquerdo sobe com giro Z positivo, o direito com Z negativo; olhar para cima e X negativo.
- Kits de terceiros (ex.: quaternius) tem a MALHA com o mesmo nome do OSSO (`Body`, `Head`). O `replaceAnimations` recusa no homonimo quando o canal vem so pelo nome; por isso o `BakedChannel` ganhou `index`, que vence o nome, e o assar escolhe a junta.
- No Blender, `to_track_quat('-Z', 'Z')` (trilha e "para cima" no mesmo eixo) nao da erro: devolve a camera rolada. Para camera e sempre `('-Z', 'Y')`.
- O `runBlender` herdava o stdout: num servidor MCP por stdio o stdout e o protocolo. Agora o stdout do Blender e descartado.
- Deslocamento (`pos`) do modelo para o espaco do pai: usar a inversa da matriz de mundo do pai, nao "girar e dividir pela escala media". A versao por escala media passava no Armature 0,01 do Mixamo e saia torta com escala desigual; o revisor segurou a nota em 4/5 por esse limite documentado ate ele ser resolvido.
- Tool do MCP que grava arquivo em caminho dado pela IA: checar a extensao e nao sobrescrever fora de `.cortex/`. So `isInside(projectRoot)` deixava a folha PNG apagar um .glb do jogo.
- Rig com pe em osso de IK solto da perna (o Character do quaternius): subir o `Hips` estica o corpo em vez de erguer o personagem.

## In the code:
- Conta do giro: local = descanso * W^-1 * D * W (W = giro de mundo do no no descanso), em `mcp/anim/keyposes.ts`.
- A previa manda ao Blender uma copia do GLB so com o clipe pedido (`soloClipGlb`), para nao depender de como o importador nomeia as acoes.
