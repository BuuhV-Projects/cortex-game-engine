# ADR-0794 - Vento na vegetação como efeito conhecido da engine

**Data:** 2026-11-30
**Status:** aceito

## Contexto

A vegetação (`vegetation`, `InstancedMesh` por sub-malha) precisa balançar ao vento no navegador e no export nativo,
inclusive na sombra. No navegador, um `positionNode` TSL resolve (o three copia o nó para o passe de sombra). No nativo,
qualquer `*Node` faz o renderer próprio recusar o objeto (`RendererClassifier`, `node:positionNode`) e o gate do passe
de sombra em C++ recusa por `kPositionNode` — e a recusa devolve a cascata inteira ao three.

Alternativas:

1. `positionNode` livre e compilar TSL para o nativo: o nativo não compila TSL; seria outra campanha.
2. WGSL do jogo via `registerNativeMaterial`: não cobre a sombra e obriga reescrever o shading.
3. **Efeito conhecido da engine:** uma fórmula fixa de vento, marcada no material (`userData.cortexWind`), reproduzida
   em três lugares — TSL no navegador, WGSL no passe principal nativo (ramo instanciado do núcleo) e WGSL na variante
   instanciada da sombra em C++.

## Decisão

**Alternativa 3**, no molde da casca de contorno (`OUTLINE_THICKNESS_KEY`): o classificador aceita `cortexWind` (e
continua recusando `positionNode` comum), o núcleo WGSL ganha a feature `wind` (deslocamento no espaço local antes da
instância, peso pela altura do vértice, fase pela translação da instância, tempo do `shaderTime`), e a sombra nativa
ganha um flag no espelho e variantes de pipeline com o mesmo deslocamento, com os parâmetros nos floats de preenchimento
do uniforme de 256 B do caster. Amplitude por nó. As globais (direção, frequência, rajada) não ganharam bloco de
quadro: vão no bloco do objeto (passe principal) e no uniforme do caster (sombra), porque um bloco novo no grupo 1 ou
um bloco de vista maior mudaria o WGSL e as chamadas de quem não usa vento (detalhes na SPEC-0795).

## Consequências

- Sem a opção, o material do nó é o mesmo objeto do GLB e o WGSL é byte a byte o de antes (teste por hash).
- A fórmula vive em três lugares; um teste compara o deslocamento TSL × WGSL em pontos fixos.
- Outros efeitos de vértice no futuro seguem o mesmo molde (efeito conhecido), não `positionNode` livre.
