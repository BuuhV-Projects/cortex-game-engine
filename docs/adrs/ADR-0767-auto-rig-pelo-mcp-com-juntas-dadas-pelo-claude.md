# ADR 0767 - Auto-rig pelo MCP: o Claude dá as juntas, o Blender monta o esqueleto e os pesos

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** SPEC-0768, ADR-0765, ADR-0723

## Contexto

As ferramentas de animação por poses-chave (ADR-0765) animam os nós que o GLB já tem. Um NPC, um animal ou uma malha
que precisa ondular (cauda, bandeira, corda) que chega sem esqueleto não tem o que animar: a malha é um nó só. O
pedido é a ferramenta de animar criar o rig nesses casos. Peça rígida (porta, tampa, roda) continua sem rig: anima
pelo nó.

O auto-rig que a engine tem (ADR-0723) é do painel do Studio e é de humanoide: marcadores postos à mão viram os 26
ossos do Mixamo, com faixas de cotovelo e joelho. Não cobre quadrúpede, peixe nem malha que ondula, e depende do
Studio aberto e da config do personagem no projeto.

## Alternativas

1. **Estender o auto-rig por marcadores a outras espécies.** Um layout de ossos por espécie (quadrúpede, ave, peixe),
   cada um com as suas frações e os seus marcadores. Bom resultado no que tem layout, nada no que não tem, e cada
   espécie nova é código.
2. **Modelo de auto-rig por ML** (família RigNet/UniRig). Prevê esqueleto e pesos de uma malha qualquer, mas traz GPU,
   Python e pesos de pesquisa para a máquina do dev, o mesmo custo que o ADR-0765 recusou.
3. **Esqueleto por modelo fixo escalado à caixa da malha.** Simples, e é o que deixava as juntas dos NPCs do Port
   Hollow fora do corpo (o motivo do ADR-0723).
4. **O Claude dá as juntas** *(escolhida)*: ele vê a malha em vistas ortográficas com a medida de cada vista, diz o
   nome, o pai e a posição de cada junta em metros, e o Blender headless monta o esqueleto e calcula os pesos. Depois
   ele vê o esqueleto desenhado por cima da malha e corrige.

## Decisão

A alternativa 4, como a ferramenta `anim_rig` do MCP `cortex`, mais duas opções no `anim_preview`: sem clipe (pose de
descanso, com a medida de cada vista) e com o esqueleto desenhado por cima (SPEC-0768).

Os pesos são o bone heat do Blender, o mesmo do ADR-0723, com a mesma limpeza: até 4 influências por vértice,
normalizadas. Vértice que o heat deixa sem peso (malha em ilhas, não manifold) recebe peso dos dois ossos mais
próximos, pela distância.

A saída é um GLB novo ao lado do original (`<nome>-rigged.glb`): o rig passa a malha inteira pelo Blender, então o
original fica intocado.

## Consequências

- Vale para qualquer forma: o esqueleto é o que o Claude descrever. A qualidade das juntas depende de ele olhar a
  prévia e corrigir; não há a precisão dos marcadores postos à mão.
- Sem as faixas de cotovelo e joelho nem os auxiliares de meia-rotação do ADR-0723: dobra fechada de membro deforma
  pior que no rig do painel. O personagem principal continua pelo painel do Studio.
- O GLB sai reexportado pelo Blender: materiais e texturas comuns voltam, mas o que o importador do Blender não lê
  (textura KTX2, extensões próprias) se perde. Riga-se o GLB de origem, antes do cook.
- O esqueleto de humanoide com os nomes do Mixamo (`Hips`, `Spine`, `LeftArm`…) continua servindo ao retarget e às
  convenções da engine; a ferramenta recomenda esses nomes, sem exigir.
