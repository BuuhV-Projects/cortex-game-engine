# SPEC-0806 - Vegetação: corte por distância por instância, com encolhimento na borda

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** ADR-0805; SPEC-0077 (vegetação), SPEC-0299 (culling por nó), SPEC-0675 (escrita sem cópia)

## Contexto

Ver ADR-0805: sem LOD nem corte por instância, a densidade de uma mata fica presa ao total de instâncias do nó.

## Decisão

### API

- `VegetationCull { distance: number; fade?: number }`: `distance` em metros (horizontal, XZ, da câmera à instância);
  `fade` é a faixa antes da borda em que a instância encolhe de 1 a 0 (padrão 0 = corte seco).
- `Vegetation.setDistanceCull(cull | null)`: liga, troca ou desliga (`null` volta a desenhar todas). Distância ≤ 0 ou
  não finita desliga. `fade` negativo ou não finito vira 0; maior que a distância fica na distância.
- `Vegetation.updateDistanceCull(x, y, z)`: posição da câmera. Só refaz se a câmera andou mais de
  `VEGETATION_CULL_STEP` (0,5 m) desde a última vez ou se as instâncias mudaram.
- `updateVegetationCulls(position)`: chama a de cima em todas as vegetações com corte ligado (registro interno, sai no
  `dispose` e ao desligar).
- `VegetationCullSystem(camera | () => camera)`: sistema ECS que chama `updateVegetationCulls` com a posição de mundo
  da câmera a cada tick. Com função, segue a câmera que desenha o quadro (editor, inspeção). O jogo o adiciona; sem ele
  nada é cortado.
- Nó `vegetation` ganha `cull?: { distance, fade? }`. O `buildScene` não muda (o `SceneBuilder.ts` passa de 1.500
  linhas e não é tocado): `applyVegetationCulls(raiz)` lê o `cull` da definição que ele já guarda em
  `userData.cortexNodeDef` e liga o corte; o `VegetationCullSystem(câmera, raiz)` faz isso sozinho quando a cena muda.

### Comportamento

- Antes da primeira posição de câmera, a vegetação com corte desenha tudo (como sem corte).
- Com posição: as instâncias com distância < `distance` (e não escondidas pela estrada, SPEC-0631) vão, na ordem
  original, para o começo de um buffer de trabalho, com escala × `f`, `f = min(1, (distance − d) / fade)`; `f ≤ 0` sai.
  As matrizes delas são escritas nas sub-malhas e `count` = visíveis. O `instanceData` não muda.
- `setInstances`, `adoptInstances`, `syncInstances`, `setHidden`, `setWind`, `setSource` e as edições do editor
  reescrevem tudo (como antes) e, com corte ligado e posição conhecida, recompactam em seguida.
- `writeInstances` (escrita por faixa, SPEC-0675) com corte ligado não reescreve nada: marca o corte como sujo e a
  compactação é refeita uma vez no próximo `updateDistanceCull`, mesmo com a câmera parada. Escrever N células custa
  O(faixa) cada, mais uma compactação O(N) no tick seguinte.
- Aquecimento (tela de carregamento, `revealForWarmup`): `revealCulledVegetation()` desliga o corte de todas as
  vegetações registradas durante o quadro de aquecimento e o religa depois, na mesma posição. Sem isso, a sub-malha
  cortada (`count = 0` longe da câmera) era pulada e os pipelines e texturas da mata só nasciam quando o jogador
  chegava perto.
- `near` (opcional, padrão 0, limitado a 0..`distance`): raio interno; a instância a menos de `near` m não é
  desenhada. Dois nós da mesma espécie — completo com `distance: D`, low-poly com `near: D` — trocam secos na distância
  D (LOD). Árvore usa `fade: 0`: encolher árvore na borda parecia a mata crescendo enquanto o jogador se aproxima.
- O raycast das sub-malhas devolve em `instanceId` o índice em `data`, não a posição no buffer compactado: o clique,
  a seleção e o Delete do editor agem na instância certa com o corte ligado.
- A esfera de frustum é a do conjunto inteiro (calculada na escrita completa); a compactação só a cresce.
- `version` não muda ao compactar (as instâncias são as mesmas): os troncos do personagem não relêem.

## Teste

`tests/scene/VegetationCull.test.ts`: sem corte nada muda; com corte só as próximas são desenhadas e na ordem original;
o encolhimento na faixa; a câmera parada (< 0,5 m) não refaz; `setInstances` com corte recompacta; `null` volta a todas;
esfera do conjunto inteiro; instância escondida pela estrada não volta; registro e `dispose`; o sistema chama a
atualização com a posição da câmera; o nó `cull` liga o corte por `applyVegetationCulls` e pelo sistema com a raiz.

## Validação

INFERNO, área 1 (garganta) com a densidade do Codex: navegador e export nativo em 1920×1080, fps e draws na vista da
ponte, com e sem o sistema.
