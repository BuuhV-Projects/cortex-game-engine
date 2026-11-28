# ADR 0760 - O terreno vira grade de alturas no Rapier e no raycast nativo

**Data:** 2026-11-28
**Status:** aceito
**Relacionado:** SPEC-0759, SPEC-0347, SPEC-0729

## Contexto

No export nativo do Port Hollow, o terreno (cidade e ladrilhos regionais) custa ~300 MB de RAM só nas duas
estruturas de colisão: o trimesh do Rapier (~213 MB) e a BVH do raycast nativo (~89 MB). A meta da frente de RAM é
cortar sem reduzir textura nem decimar malha, e o conteúdo novo do Ato 3 soma ~1,8 MB por ladrilho.

## Alternativas

1. **Trimesh simplificado** (decimar a malha de colisão). Corta a memória na proporção da decimação, mas o chão da
   física deixa de ser o chão desenhado: roda e pé flutuam ou afundam onde a malha foi simplificada, e o raycast
   passa a divergir do JS. A regra da frente proíbe decimar.
2. **Residência por distância** (só os ladrilhos perto do foco ficam na física). Corta a memória pelo raio, mas
   cria e destrói colisores no meio do jogo (pico de quadro ao montar a BVH de um ladrilho), o carro longe do foco
   (trânsito, avião pousando) cai pelo chão que saiu, e o custo volta inteiro no ponto onde mais ladrilhos se
   encontram.
3. **Grade de alturas (heightfield)** *(escolhida)*. O terreno já é uma grade regular: o parry tem o `HeightField`
   com a mesma diagonal do `gridIndex`, e o raycast nativo anda célula a célula sem árvore. A memória cai para um
   float por vértice, sem mudar o chão nem o resultado do raio.

## Decisão

O terreno entra no Rapier como `HeightField` (WASM e host, mesma ordem de linhas/colunas e escala) e no raycast
nativo como `HeightGrid` com travessia DDA, com os triângulos na ordem do `gridIndex` (SPEC-0759). O que não é grade
(estradas, nó de terreno com giro) segue trimesh/BVH.

## Consequências

- O `HeightField` do parry não tem o zigue-zague por célula no rapier3d-compat; isso não importa, porque a diagonal
  padrão já é a do `gridIndex`. Se o `gridIndex` mudar de diagonal, a grade tem que ganhar o `ZIGZAG_SUBDIVISION`
  em toda célula (só no host) ou trocar a ordem dos eixos.
- O nó de terreno com giro cai no trimesh (o heightfield exigiria girar o corpo e reordenar as alturas); hoje nenhum
  nó de terreno gira.
- O raio rasante longo sobre a grade testa uma célula por passo (mais lento que a BVH num raio que cruza o ladrilho
  inteiro); a poda pela altura da célula pula quase todas, e os raios de colisão do jogo são curtos.
