---
title: Busca na biblioteca de mocap por palavras e queda para poses sobre o idle quando nada casa
author: Buuh
date: 2026-11-29
branch: feat/anim-mocap-primeiro
cost: { minutes: 30, tokens: 200000 }
id: l-a17c9e55
scope: repo
status: active
src: agent
touches:
  - mcp/anim/librarySearch.ts
  - mcp/tools/animLibrary.ts
  - mcp/tools/anim.ts
  - docs/specs/SPEC-0776-mocap-primeiro-pose-nova-se-faltar.md
---

## Decided
O usuario pediu que o MCP crie a animacao em cima de mocap e, se o mocap nao bastar, crie algo novo. Virou `anim_library` (procura no catalogo) e `baseSearch` no `anim_write_clip`: usa o clipe que casa TODAS as palavras; sem nenhum, as chaves do Claude entram sobre o `idle` do proprio GLB com `blend: add` (SPEC-0776).

## Tried and ruled out
- Tabela de sinonimos portugues para ingles dentro da ferramenta: manutencao sem fim. Quem busca traduz; a descricao da ferramenta manda buscar em ingles.
- Escolher o melhor resultado parcial no `baseSearch`: "scratch head" pegaria `Head Nod Yes`. So vale o que casa todas as palavras.
- Corte de "em pe" em 85% da altura do quadril: toda corrida (quadril a ~80%) virava "sentado/agachado". Ficou 72%; sentado fica em ~60%.

## Watch out
- O nome do clipe do Mixamo engana: `Reload` e recarga CORRENDO (11,9 m em 3,7 s). O catalogo mostra pelo deslocamento; olhar a coluna antes de usar.
- O movimento criado na queda para poses continua duro: no teste de "cocar a cabeca" a mao ficou ao lado da cabeca, sem encostar. A queda garante corpo com vida (idle), nao gesto bom.
- Projeto sem pacote de animacoes instalado: o `baseSearch` segue so com as poses e avisa, com a instrucao de declarar o pacote no `cortex.json`; ja um `baseGlb` explicito que nao resolve e erro.

## In the code:
- `searchCatalog`, `bestMatch`, `postureOf`, `readCatalog` em `mcp/anim/librarySearch.ts`; `pickBase` em `mcp/tools/anim.ts`.
- Os testes da busca rodam contra um catalogo de verdade guardado como dado de teste (`tests/mcp/animCatalog.fixture.json`: so nomes e medidas).
