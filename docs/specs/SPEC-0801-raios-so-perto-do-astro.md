# SPEC-0801 - Raios de sol e lua: o céu claro só conta perto do astro

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0793 (raios de sol e lua), ADR-0789

## Contexto

A máscara dos raios (SPEC-0793) soma o disco do astro com a luminância HDR do céu acima do limiar (1,0) em
qualquer ponto da tela. O desfoque radial arrasta cada pixel claro na direção oposta ao astro. Num HDRI noturno com
luzes de cidade no horizonte, cada luz passa do limiar e vira um traço pontilhado que cruza a cena: com 32 amostras numa
distância longa, os passos aparecem.

No INFERNO (30/11, navegador, `?hora=22`) a lua estava na tela, perto da borda de cima à direita (NDC 0,97 / 0,67).
As luzes de cidade, a uns 0,86 dela em UV corrigida pelo aspecto, desenhavam duas faixas pontilhadas por cima da água.
Com `?fx=` sem os raios, ou só com o AO ou a neblina, a cena saía limpa.

## Decisão

- O termo do céu claro passa a valer só num halo em volta do astro: `max(lum − limiar, 0) · (1 − smoothstep(0,15;
  0,35; distância ao astro))`, na mesma UV corrigida pelo aspecto do disco. O disco não muda.
- O halo cobre o caso que o termo existe para pegar: o sol desenhado no HDRI perto da direção da luz, mesmo que não
  coincida com ela. Luz forte longe do astro (luzes de cidade, nuvem clara, reflexo) não faz mais raio.
- Nos dois caminhos, com as mesmas constantes: `kShaftHaloInner`/`kShaftHaloOuter` em `post_math.h` e no WGSL de
  `post_shaders.cpp` (host); `SHAFT_HALO_INNER`/`SHAFT_HALO_OUTER` em `sunShaftsNode.ts` (navegador).
- O efeito continua opcional (desligado sem `sunShafts`); sem a opção nada muda.

## Teste

- `cortex_host_tests` (`post_godrays_test.cpp`): o céu claro perto do astro entra na máscara, longe dele não; o WGSL
  traz as constantes do halo.
- `tests/core/postfx/sunShaftsParity.test.ts`: as constantes do disco, do limiar, do halo e da exposição do navegador
  são as de `post_math.h`.

## Validação

Navegador, INFERNO na mesma vista do bug: as faixas somem com os raios ligados.
