# SPEC-0803 - Raios de sol e lua: teto opcional da luminância na máscara

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0793 (raios de sol e lua), SPEC-0801 (halo), ADR-0789

## Contexto

A máscara dos raios soma o disco do astro (até 1,0) com a luminância HDR do céu acima do limiar, dentro do halo
(SPEC-0801). O termo da luminância não tem limite. Num céu HDRI de dia, o sol desenhado tem luminância na casa de
dezenas de milhares: no INFERNO (30/11, navegador, fim de tarde com um "pure sky" 4k do Poly Haven) o pico medido foi
de ~25 mil. O desfoque radial espalha esse valor pela tela e, olhando para o sol, um clarão branco cobre meia tela
mesmo com `intensity` 0,04. Sem os raios (`?fx=ao,neblina`) a mesma vista sai limpa.

Baixar a `intensity` até o sol caber não resolve: o disco (1,0) e o céu claro em volta somem da conta, e o que sobra
são cópias pontuais do sol ao longo do raio (uma por amostra do desfoque).

À noite o problema não aparece: a lua do HDRI passa pouco do limiar.

## Decisão

- `SunShaftsConfig.maxLuminance` (número, padrão 0): teto do termo da luminância na máscara. Com valor maior que 0,
  o termo vira `min(max(lum − limiar, 0), maxLuminance) · halo`. O disco não muda.
- **Padrão 0 = sem teto**: a máscara é a de antes, bit a bit. O recurso é opcional e quem não passa a opção não vê
  diferença (jogos com céu noturno ou sem HDRI de sol forte).
- Ajustável ao vivo por `setSunShafts({ maxLuminance })`, sem recompilar: é um uniform nos dois caminhos.
- Host: o valor viaja no quarto float do bloco `SHAFTS_COLOR` dos params do pós (índice 67, antes reservado), lido
  no WGSL como `pfx.shaftsColor.w`. O layout e o tamanho (84 floats) não mudam. `shaftMask` de `post_math.cpp` ganha
  o parâmetro (padrão 0).
- Navegador: uniform `maxLuminance` em `sunShaftsNode.ts`, com a mesma conta.
- Valor negativo ou não finito vira 0 (sem teto).

Valor de partida para um céu de dia: entre 2 e 8. Com 4, o sol do HDRI pesa na máscara como quatro discos, o
bastante para o raio aparecer entre as árvores sem lavar a tela.

## Teste

- `cortex_host_tests` (`post_godrays_test.cpp`): sem teto a máscara é a de antes; com teto, o termo da luminância
  para no teto e o disco continua somando; o WGSL lê `pfx.shaftsColor.w`.
- `tests/core/PostFXDepthChannel.test.ts`: o teto vai no índice 67; sem a opção, negativo ou não finito, o float
  fica 0.
- `tests/core/PostFXDepthGraph.test.ts`: o uniform acompanha `setSunShafts`; padrão 0.

## Validação

INFERNO às 17h, olhando para o sol, com `maxLuminance: 4` e `intensity: 0,04`: no navegador (1280×720) e no export
nativo (1920×1080) o clarão some e sobra um brilho suave em volta do sol. A noite (`maxLuminance` ausente) não muda.
