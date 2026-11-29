---
title: Previa de animacao segue o clipe com deslocamento - camera pelo ponto medio das juntas, medido contra a primeira coluna
author: Buuh
date: 2026-11-29
branch: fix/anim-previa-acompanha
cost: { minutes: 20, tokens: 150000 }
id: l-4d9a1c7e
scope: repo
status: active
src: agent
touches:
  - mcp/anim/previewScript.ts
  - mcp/anim/renderClip.ts
  - docs/specs/SPEC-0773-previa-acompanha-o-clipe-que-anda.md
---

## Decided
O `anim_preview` enquadrava o descanso com a camera fixa; clipe de mocap com deslocamento de raiz (entrar no carro, morrer caindo para a frente) sumia do quadro na terceira coluna. Agora a camera de cada coluna e deslocada pelo deslocamento horizontal do ponto medio das juntas, e a subida (salto) entra no tamanho do quadro (SPEC-0773). A resposta traz o deslocamento por coluna em metros.

## Tried and ruled out
- Medir o deslocamento contra a pose de descanso: uma guarda de luta fica 25 cm a frente do descanso sem sair do lugar, e a camera "seguia" um personagem parado. Mede-se contra a primeira coluna.
- Limiar de 10% do quadro: o soco ficava na borda (22 cm de 2,3 m). Ficou 15%.
- Seguir tambem na vertical: esconderia a altura do salto e a queda.

## Watch out
- Com a camera seguindo, a folha nao mostra quanto o personagem se deslocou; so o texto.
- O ponto medio das juntas e a media das cabecas dos ossos do primeiro armature; o osso raiz nao serve de ancora, porque em rig com no acima do quadril (o `SkinRig` dos NPCs do Port Hollow) a raiz nao se mexe.

## In the code:
- `travel` no JSON de enquadramento do script (`mcp/anim/previewScript.ts`); `columnTravel` em `mcp/anim/renderClip.ts` leva ao espaco do modelo (Blender x, y -> glTF x, -y).
