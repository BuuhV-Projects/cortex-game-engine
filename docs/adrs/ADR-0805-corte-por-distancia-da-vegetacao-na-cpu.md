# ADR-0805 - Corte por distância da vegetação compactando as instâncias na CPU

**Data:** 2026-11-30
**Status:** aceito

## Contexto

O nó `vegetation` (SPEC-0077) desenha todas as instâncias de cada nó: o corte é por frustum, pela esfera do nó inteiro
(SPEC-0299). Não há LOD, impostor nem corte por instância. Numa mata densa isso trava a densidade: no INFERNO, a área 1
da ilha (garganta, SPEC-0021 do jogo) pede de 140 a 150 árvores e mais de 1.700 tufos de forração numa área de ~25 mil
m², e a vista da ponte enxergaria quase todos ao mesmo tempo, sem LOD (abeto de 7 mil triângulos, samambaia de 1.250).
Com o teto de triângulos que o host nativo aguenta, a área ficava com 46 árvores e chão nu.

O que importa é tirar do desenho o que está longe: forração a 15–30 m, arbustos a 35–45 m, árvores a 55–100 m (números
do Codex para a área). A neblina e a altura das copas escondem a borda.

## Decisão

Corte por distância **por instância**, opcional, feito na CPU: a cada vez que a câmera anda meio metro, a `Vegetation`
põe as instâncias dentro da distância no começo do `instanceMatrix` e desenha só essas (`InstancedMesh.count`). Perto da
borda a instância encolhe (escala × fator de 0 a 1 numa faixa de `fade` metros) para sumir sem estalo.

- Ligado por nó: campo `cull: { distance, fade }` do nó `vegetation`, ou `Vegetation.setDistanceCull()`.
- Atualizado pelo `VegetationCullSystem`, que o jogo adiciona com a câmera (opt-in explícito; sem o sistema, a
  vegetação com `cull` desenha tudo, como antes).
- As instâncias (`instanceData`) não mudam: colisão dos troncos, editor e estrada continuam vendo todas.

## Alternativas

- **Corte no shader (TSL no navegador, WGSL no host):** cada vértice testaria a distância e colapsaria. Não precisa
  reescrever buffers, mas o vértice continua sendo processado (o custo de vértice da mata densa fica), exige o mesmo
  efeito nos dois caminhos com paridade, e o host nativo trata `InstancedMesh` no renderer próprio. Mais código e menos
  ganho para o problema de agora.
- **LOD por instância:** troca de malha por distância. Exige baixar ou gerar duas ou três malhas por espécie e um nó por
  nível. Fica como passo seguinte se a borda de corte aparecer demais.
- **Impostor (billboard):** silhueta de mata ao fundo. Só vale se, depois do corte, faltar massa acima de 100 m.
- **Dividir em mais nós por célula:** já é possível (SPEC-0299), mas cada nó é um draw por sub-malha e não resolve a
  vista que enxerga muitas células.

## Consequências

- Densidade de mata vira questão de quantas instâncias ficam dentro da distância, não do total do mapa.
- Custo de CPU: um laço sobre as instâncias do nó a cada 0,5 m andados (só nos nós com `cull`), mais a reescrita das
  matrizes das visíveis e o upload delas. Com milhares de tufos por nó, medir no host nativo (Hermes sem JIT).
- A sombra segue o mesmo corte (o `count` vale para as duas passadas): árvore cortada não projeta sombra.
- A esfera de frustum continua a do conjunto inteiro (a escrita das matrizes só cresce a esfera), então o nó não some
  quando a câmera se aproxima de uma célula vazia de visíveis.
- Detalhes em SPEC-0806.
