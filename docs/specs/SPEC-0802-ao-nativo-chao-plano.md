# SPEC-0802 - AO do host: chão plano sem faixa nem listras

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0791 (oclusão de ambiente), ADR-0789

## Contexto

Depois da correção da SPEC-0791, o export do INFERNO ainda mostrava, só com o AO ligado (A/B no export: some com
`?fx=` sem o AO, continua sem a amostragem da sombra):

- uma faixa mais escura no chão perto da câmera, com a borda de cima reta, que andava com o jogador;
- em 1920×1080, listras horizontais periódicas em qualquer chão plano (estrada, mar).

O navegador usa o GTAO do three e não tinha nenhum dos dois. Três causas no `fsAo` do host (`kAoWgsl`,
`post_shaders.cpp`), achadas com capturas do buffer de AO, uma captura de dia e cinco portes do WGSL em CPU:

1. **Limiar fixo na normal reconstruída.** A normal vem do produto vetorial das diferenças de posição entre texels
   vizinhos, e só era aceita com `dot(nc, nc) > AO_EPS²` (`AO_EPS = 1e-4`). `|nc|` é a área de um texel sobre a
   superfície: no chão vale `z³ · texel² / h`, e fica abaixo de 1e-4 m² para profundidade menor que ~4,6 m em 900
   linhas (5,2 m em 1080). Ali a normal caía na reserva `(0, 0, 1)`, virada para a câmera, e umas 3 das 8 amostras
   entravam no chão. A borda é uma profundidade constante: reta no plano, andando com a câmera, mudando com a resolução.
2. **Pixel de meia resolução no canto de 4 texels.** O AO roda em meia resolução e a profundidade em resolução cheia.
   O centro do pixel do AO cai exatamente na fronteira de 4 texels, e `vec2i(uv · tamanho)` decidia o texel pelo
   arredondamento da GPU. Em grupos de linhas o centro e o vizinho de cima ou de baixo liam o MESMO texel, a diferença
   de profundidade dava zero, o seletor de menor diferença escolhia esse lado e a normal degenerava na linha inteira.
   Em 1080 linhas isso se repete a cada ~25 linhas (11 de 11 listras de uma captura batem com a conta em float32).
3. **Amostra fora da tela.** Perto da câmera parte das amostras projeta abaixo da borda; o `sceneDepth` prende o UV e
   devolvia a profundidade da última linha, e a amostra contava como oculta.

Descartado no caminho: limitar a inclinação do núcleo (amostras a pelo menos 24° do plano) não mudou nada, porque com
a normal de reserva qualquer amostra para baixo na tela entra no chão. A geometria da estrada (plana nos primeiros 8 m
do spawn), a arma do jogador e a sombra também foram descartadas como causa.

## Decisão

No `fsAo` e no `fsBlur` do host:

- A normal é aceita sempre que o produto vetorial não é nulo (`dot(nc, nc) > 0.0`).
- O centro e os quatro vizinhos são lidos por **texel inteiro** (`textureLoad`), e cada posição é reconstruída com a UV
  do centro do texel lido (`viewAtTexel`). O texel do pixel de meia resolução é fixo: `vec2i(uv · tamanho − 0,5)`
  (`halfResTexel`), o de cima à esquerda dos 4. Na borda da tela a diferença usa o vizinho que existe (`nearestDiff`).
  O blur bilateral lê a profundidade do centro e de cada vizinho pelo mesmo `halfResTexel`.
- A amostra cujo UV projetado sai de [0, 1] é ignorada (não soma oclusão; o denominador não muda).
- O `sceneDepth` do trecho comum (neblina, raios e a comparação das amostras do AO) não muda.

Efeito esperado além do conserto: objetos perto da câmera (arma e braços em primeira pessoa) passam a ter a normal real
e recebem oclusão de contato nas reentrâncias; antes ficavam sem AO por caírem na normal de reserva.

## Teste

`cortex_host_tests` (`post_ao_test.cpp`), no texto do WGSL: a normal sem limiar fixo, a leitura do centro e dos
vizinhos por texel inteiro (nenhum `viewAt(in.uv`), o texel fixo do pixel de meia resolução e o descarte da amostra
fora da tela.

## Validação

Export do INFERNO, A/B com e sem AO na mesma vista (`F:/ai-scripts/inferno/ab-nativo.ps1`):

- 1600×900, meio-dia: a diferença com/sem AO deixa de ter o degrau na linha ~720 (antes 7,1 → 12,6 níveis de uma linha
  para a outra; depois, crescimento gradual).
- 1920×1080, meio-dia: as linhas horizontais na estrada somem da diferença.

Pendente: pé de parede e mar vistos de perto, e o halo da arma no chão pelo `range` (hipótese secundária do
levantamento, a medir depois desta correção).
