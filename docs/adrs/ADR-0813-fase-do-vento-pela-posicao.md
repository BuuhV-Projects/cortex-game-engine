# ADR-0813 - Fase do vento pela posição, não pelo índice da instância

**Data:** 2026-12-03
**Status:** aceito
**Substitui:** a fase pelo índice da instância da SPEC-0795 (ADR-0794 continua valendo)

## Contexto

Na SPEC-0795 a fase do balanço de cada planta é `fract(índice da instância · 0,618…) · 2π`. O índice foi escolhido
porque é o mesmo nas três cópias da fórmula (TSL, núcleo WGSL nativo e sombra nativa em C++) e o TSL não enxerga a
matriz da instância sem duplicar o buffer dela.

Só que o índice não é estável. O `VegetationCullSystem` compacta as instâncias visíveis no começo do buffer: quando
uma planta entra ou sai do raio, todas as seguintes mudam de índice. Com o jogador parado, o conjunto visível não muda
e o balanço é contínuo. Andando, ele muda quase todo quadro, as fases pulam e o balanço parece acelerar com a
velocidade do jogador. O dono do INFERNO: "quando o player anda, o efeito de balançar acelera junto com a velocidade
do player; se ele tá parado, balança normalmente".

## Decisão

A fase sai da **posição do vértice já instanciada** (espaço da malha), no plano XZ, com uma frequência espacial baixa:
`fase = fract(x · kx + z · kz) · 2π`, com `kx = 0,017` e `kz = 0,023` ciclos/m (onda de ~35 m).

Alternativas consideradas:
- **Translação da instância** (`instanceMatrix[3]`): uma fase por planta, a mais fiel. O núcleo nativo e a sombra
  têm a coluna, mas no TSL a instância já está aplicada quando o `positionNode` roda, e ler a matriz exigiria um
  segundo buffer com a cópia dela, que o corte teria de manter em dia. Descartada pelo custo e pelo risco de os dois
  buffers divergirem.
- **Atributo de fase por instância** (`InstancedBufferAttribute`): estável, mas o `VegetationCullSystem` teria de
  compactá-lo junto, e a sombra nativa em C++ teria de recebê-lo. Mais código em três lugares para o mesmo efeito.
- **Posição do vértice** (escolhida): os três caminhos já têm essa posição, porque é nela que o vento é somado. É a
  técnica comum de vento em vegetação. Não depende da ordem das instâncias nem do corte.

## Consequências

- O balanço deixa de depender do movimento do jogador: o corte pode reordenar o buffer à vontade.
- Plantas vizinhas balançam quase juntas, e a rajada atravessa a mata como uma onda (fase fixa no mundo). Isso muda a
  aparência do vento ligado, sem mudar nada de quem não liga vento.
- Dentro de uma copa larga a fase varia um pouco (~0,1 ciclo em 4 m): a copa se mexe de leve como um corpo flexível,
  em vez de inclinar rígida.
- A sombra nativa é texto colado em `shadow_pass_shaders.h`: o host precisa ser recompilado, e um teste confere a
  cópia como antes.
