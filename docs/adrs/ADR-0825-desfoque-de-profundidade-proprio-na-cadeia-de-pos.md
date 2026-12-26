# ADR-0825 - Desfoque de profundidade próprio, em duas camadas, na cadeia de pós

**Data:** 2026-12-25
**Status:** aceito
**Relacionado:** ADR-0789 (cadeia de pós), SPEC-0826

## Contexto

O jogo Caminho de Casa (2.5D, personagem de 20 cm) precisa de foco raso: é o que dá a escala de miniatura das
referências (Unravel Two). A engine não tem desfoque de profundidade, no navegador nem no host.

## Alternativas

1. **`DepthOfFieldNode` do three no navegador + outro no host.** Sai pronto de um lado, mas a fórmula do foco é outra
   (`smoothstep` na distância), são 7 passes com 80 leituras por camada, e o ajuste feito no Studio não valeria no export.
2. **Gaussiano separável mascarado pela profundidade.** O mais barato, mas o fundo vaza sobre o objeto nítido e a frente
   não vaza para fora da silhueta: o contorno duro denuncia o truque justo no plano da frente, que é o que o jogo mais usa.
3. **Uma passada só, com fundo e frente juntos** (disco em espiral). Simples, mas a mistura final só tem um alfa: galho ou
   capim de 1 px, em foco, se dissolve no fundo.
4. **Disco em espiral em meia resolução, com fundo e frente em alvos separados.**

O Godot (`bokeh_dof`) também separa a mistura em meia resolução e usa disco com peso pelo círculo de confusão; a
diferença é que ele desfoca no lugar, com qualidade por número de passos.

## Decisão

Alternativa 4, com a **mesma conta no navegador (TSL) e no host (WGSL)**, dentro da cadeia do ADR-0789: depois do AO e da
neblina, antes dos raios e do bloom. O círculo de confusão segue a lente fina.

## Consequências

- O que se ajusta no Studio é o que sai no export.
- Cinco passes a mais, em meia resolução ou menos, quando ligado; nenhum quando desligado.
- São duas cópias do shader para manter iguais: a fórmula do foco tem os mesmos casos de teste dos dois lados.
- Transparente não escreve profundidade: vidro, água e partícula recebem o desfoque do que está atrás.
