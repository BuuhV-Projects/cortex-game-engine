---
title: Biblioteca de mocap do Mixamo publicada com a engine em kits/anim-library, referenciada por engine:mixamo
author: Buuh
date: 2026-11-29
branch: feat/anim-biblioteca-na-engine
cost: { minutes: 35, tokens: 250000 }
id: l-e6f0b3d2
scope: repo
status: active
src: agent
touches:
  - kits/anim-library/NOTICE.md
  - mcp/anim/libraryCatalog.ts
  - mcp/tools/anim.ts
  - mcp/tools/animImport.ts
  - docs/adrs/ADR-0774-biblioteca-de-mocap-vem-com-a-engine.md
  - docs/specs/SPEC-0775-biblioteca-da-engine-catalogo-e-canais-parados.md
---

## Decided
O usuario decidiu em 29/11/2026, depois de avisado duas vezes do risco de licenca, que os 95 clipes do Mixamo entram no repositorio PUBLICO da engine (ADR-0774). Ficam em `kits/anim-library/` (GLB de 14,2 MB, catalogo JSON e NOTICE): `kits/` ja e empacotada com o Studio e o MCP ja a acha pela `kitsDir`, entao nao houve encanamento novo. As ferramentas leem por `engine:mixamo`.

## Tried and ruled out
- Pasta nova na raiz com entrada propria no `electron-builder.json` e campo novo no contexto do MCP: mais pecas para o mesmo resultado.
- Git LFS para o GLB: os kits (1.555 GLBs, 208 MB) estao direto no git; migrar e outra frente.
- Esperar reduzir muito o tamanho tirando canal parado: caiu so de 16,7 para 14,2 MB. O peso e o giro dos 65 ossos a 30 quadros por segundo em clipes longos (um de 45 s, outro de 39 s), nao posicao e escala.

## Watch out
- O binario fica no historico do git para sempre: cada regeracao da biblioteca soma ~14 MB. Gerar uma vez, com catalogo e nomes ja certos.
- Catalogo e GLB saem juntos do `anim_import_fbx`; `tests/mcp/animLibrary.test.ts` reprova se a lista de clipes divergir.
- `hipsMin` do catalogo separa em pe (~1), sentado ou agachado (0,5 a 0,8) e no chao (<0,4). E o que evita pegar o `Talking` sentado, ja que o Mixamo tem varios clipes com o mesmo nome.
- O MCP rodando fora do Studio so acha `engine:` com `CORTEX_RESOURCES` apontando para a raiz que tem `kits/`.

## In the code:
- `resolveSourceGlb` (so leitura) e `resolveGlb` (recusa `engine:`) em `mcp/tools/anim.ts`.
- `slimClip`, `catalogClip`, `clipType` em `mcp/anim/libraryCatalog.ts`.
- Os FBX de origem e os scripts de download ficam fora do repositório, com o dono; para regerar, `anim_import_fbx` sobre a pasta deles com uma subpasta por tipo.
