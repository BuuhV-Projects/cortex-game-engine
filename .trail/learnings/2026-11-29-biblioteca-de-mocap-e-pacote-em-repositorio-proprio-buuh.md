---
title: Biblioteca de mocap e pacote em repositorio proprio, instalado pelo cortex.json - regra da engine para todo pacote
author: Buuh
date: 2026-11-29
branch: feat/anim-biblioteca-na-engine
cost: { minutes: 60, tokens: 450000 }
id: l-e6f0b3d2
scope: repo
status: active
src: agent
touches:
  - CLAUDE.md
  - mcp/anim/animPackages.ts
  - mcp/anim/libraryCatalog.ts
  - src/io/packages/manifest.ts
  - docs/adrs/ADR-0774-biblioteca-de-mocap-e-um-pacote-em-repositorio-a-parte.md
  - docs/specs/SPEC-0775-pacote-de-animacoes-catalogo-e-canais-parados.md
---

## Decided
Regra da engine dita pelo usuario em 29/11/2026: tudo que for pacote (biblioteca de animacoes, pack de texturas, de sons, de modelos) fica num repositorio a parte e chega ao jogo pelas dependencias do `cortex.json`; na engine ficam so as ferramentas. A biblioteca de 95 clipes do Mixamo virou pacote `kind: "animations"` (ADR-0774, SPEC-0775) e as ferramentas de animacao a leem por `package:<id>`.

## Tried and ruled out
- Commitar o binario da biblioteca de mocap dentro de `kits/anim-library/` do repositorio da engine: a revisao do PR ficou em 4/5 em quatro rodadas seguidas, sem defeito de codigo, por causa do binario de 14 MB no historico e dos clipes da Adobe redistribuidos com um repositorio publico.
- Referencia `engine:mixamo` resolvida pela pasta de kits empacotada com o Studio: saiu junto com o binario.

## Watch out
- O MCP nao instala pacote: quem baixa e instala e o Studio ao abrir o projeto. Projeto sem o pacote recebe erro com a linha de `"packages"` a acrescentar.
- O instalador de pacotes nao olha o `kind`; o filtro de export so leva material de textura usado. Para animacoes e o certo: o clipe usado mora no arquivo do personagem.
- Tirar canal parado baixou a biblioteca so de 16,7 para 14,2 MB: o peso e o giro dos 65 ossos a 30 quadros por segundo em clipes longos.
- `hipsMin` do catalogo separa em pe, sentado e no chao; e o que evita pegar a variante sentada de um clipe de mesmo nome.
- Item de "Tried and ruled out" escrito com palavras genericas faz o `trail check` reprovar linhas sem relacao em todo PR seguinte que toque os mesmos arquivos. Escrever o item com os nomes proprios do que foi descartado.

## In the code:
- `resolvePackageGlb` e `listAnimLibraries` em `mcp/anim/animPackages.ts`; `resolveSourceGlb` (leitura) e `resolveGlb` (recusa `package:`) em `mcp/tools/anim.ts`.
- `kind: z.enum(['textures', 'animations'])` e `animations[]` em `src/io/packages/manifest.ts`.
