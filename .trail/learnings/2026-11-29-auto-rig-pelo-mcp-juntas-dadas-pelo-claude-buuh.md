---
title: Auto-rig pelo MCP - o Claude da as juntas e o Blender pesa numa copia soldada da malha
author: Buuh
date: 2026-11-29
branch: feat/anim-auto-rig
cost: { minutes: 45, tokens: 450000 }
id: l-3e9b52d1
scope: repo
status: active
src: agent
touches:
  - mcp/tools/animRig.ts
  - mcp/anim/rigScript.ts
  - mcp/anim/rigBones.ts
  - mcp/anim/previewScript.ts
  - mcp/anim/renderClip.ts
  - docs/adrs/ADR-0767-auto-rig-pelo-mcp-com-juntas-dadas-pelo-claude.md
  - docs/specs/SPEC-0768-anim-rig-e-previa-do-esqueleto.md
---

## Decided
A ferramenta de animar cria o rig so quando a malha precisa deformar (NPC, animal, cauda, bandeira). O Claude ve a malha em vistas ortograficas com a medida de cada vista, descreve os ossos (nome, pai, posicao da junta em metros) e o Blender headless monta o Armature e os pesos por bone heat, gravando um GLB novo ao lado do original (ADR-0767, SPEC-0768). Peca rigida (porta, tampa, roda) nao leva rig: anima pelo no. GLB que ja tem skin e recusado pelo `anim_rig` e animado direto.

Provado com um peixe do kit survival (5 ossos, nado) e com um NPC gerado no Tripo (22 ossos com nomes do Mixamo, correr e pular): 5301 vertices, nenhum sem peso.

## Tried and ruled out
- Estender o auto-rig por marcadores do painel a outras especies: um layout de ossos por especie, e nada para o que nao tem layout.
- Rodar o bone heat direto na malha importada: devolve zero peso (ver abaixo).
- Soldar a malha que vai para o jogo para o heat funcionar: perderia a normal chapada e a costura de UV.
- Derivar o giro da camera com `to_track_quat`: a vista de cima cai num caso degenerado e sai espelhada.

## Watch out
- Bone heat do Blender devolve ZERO peso em malha vinda de glTF: os vertices vem duplicados por face e a malha fica em centenas de ilhas (peixe: 593 vertices, 180 ilhas, 0 resolvidos; soldando, 118 de 118). Pesar numa COPIA soldada e trazer os pesos por posicao (kdtree).
- O importador glTF do Blender cria uma malha `Icosphere` de 1 m (forma de exibicao dos ossos) em todo GLB com skin: entra no bbox se voce somar todas as malhas. Filtrar por `pose.bones[].custom_shape` e `hide_render`.
- Roxo/magenta num render do Blender e textura AUSENTE, nao a cor do modelo. Kits do Kenney guardam a textura em arquivo externo (`Textures/colormap.png`, URI relativa): copiar so o .glb para outra pasta perde a textura. A previa renderiza uma copia temporaria, entao a URI vira absoluta.
- O glTF nao guarda a cauda do osso: no GLB reimportado, o osso sem filho aparece com a cauda que o importador estima. As juntas (cabecas) ficam exatas.
- Modelo do Tripo vem olhando para +X e com cerca de 1 unidade de altura: rigar funciona, mas o balanco de perna e tronco vira giro em Z e os bracos saem do T com giro em X.
- Numeracao de ADR/SPEC e compartilhada: um PR que entra na main enquanto o seu esta aberto pode tomar os seus numeros (aconteceu com 0763/0764). Conferir de novo depois de atualizar a branch.
- `trail check` reprova quem EDITA um aprendizado que ja esta na main. Licao nova = arquivo novo.

## In the code:
- Ossos validados e caudas completadas em `mcp/anim/rigBones.ts` (puro); script do Blender em `mcp/anim/rigScript.ts`.
- `anim_preview` sem `clip` = pose de descanso; `skeleton: true` desenha os ossos; a resposta traz a medida de cada vista (`viewExtent` em `mcp/anim/renderClip.ts`).
- `runBlender` roda com `--python-exit-code 1`: excecao no script vira erro com traceback.
