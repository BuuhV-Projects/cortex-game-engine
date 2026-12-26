# SPEC-0826 - Desfoque de profundidade (depth of field)

**Data:** 2026-12-25
**Status:** aceito
**Decisão:** ADR-0825

## Decisão

- **Opção:** `new PostFX(..., { depthOfField: { focusDistance, focusRange?, blur?, maxBlur? } })`, desligada sem o campo;
  `setDepthOfField(partial)` ao vivo. `blur: 0` desliga sem recompilar.

  | Campo | O que é | Padrão |
  |---|---|---|
  | `focusDistance` | distância da câmera ao plano nítido (m) | 10 |
  | `focusRange` | espessura da faixa toda nítida, em volta do foco (m) | 0 |
  | `blur` | raio do desfoque no infinito, em fração da altura da tela | 0,01 |
  | `maxBlur` | teto do raio, que segura a frente colada na câmera | 0,02 |

- **Círculo de confusão** (lente fina), com `d` = distância no eixo da câmera e `f` = foco:
  `raio = sinal(d − f) · min(blur · max(|d − f| − focusRange/2, 0) / d, maxBlur)`. Negativo = frente. O fundo tende a
  `blur`; a frente cresce rápido. Em fração da altura: não muda com a resolução.
- **Passes** (RGBA16F, em meia resolução com teto de **540 linhas**: o host desenha a cena com até o dobro da tela, e o
  desfoque não precisa de detalhe):
  1. preparo: cena com AO e neblina, e no alfa o menor raio, com sinal, dos 4 texels: a frente vence, e entre nítido e
     fundo vence o nítido (senão a cor misturada da silhueta vazava como halo);
  2. blocos de 32 px, em dois passos (8×8 e 4×4): o maior raio da frente em cada um. Diz até onde a busca da frente vale, e onde ela nem roda;
  3. fundo: disco em espiral do tamanho do raio do pixel; só entra amostra cujo próprio disco alcança o pixel, então o
     que está em foco não vaza. Em pixel da frente, junta o que há atrás para preencher a borda;
  4. frente: todo pixel procura, até o maior raio dos blocos vizinhos, por amostras mais à frente que ele e que o alcancem. A cobertura é somada
     por área, e a frente vaza para fora da silhueta. Pixel que já é da frente soma, por baixo, a fração do próprio
     disco que é objeto.
- **Mistura**, em resolução cheia: o quanto o pixel é fundo sai da profundidade dele (capim fino em foco continua
  nítido); a frente entra por cima, com alfa pré-multiplicado. O vizinho imediato de um pixel da frente também conta como
  frente: a suavização de bordas já misturou a cor dele, e ela apareceria como uma linha na silhueta.
- **Ordem:** cena → AO → neblina → **desfoque** → raios → bloom → exposição e tone mapping.
- **Contrato com o host:** bloco `DOF` no fim dos `params` (4 floats; o total vai de 88 para 92).
- **Nativo:** `post_dof.{h,cpp}`, `PassOrigin::Dof`. Alvos liberados quando o efeito sai da config.

## Limites

- Transparente recebe o desfoque do que está atrás dele.
- O bloom parte da cena nítida.

## Teste

Fórmula do raio com os mesmos casos no vitest e no `cortex_host_tests`. Grafo e chamada ao host sem a opção iguais aos de
antes. Layout do bloco. Plano da cadeia. Visual: clareira do Caminho de Casa.

## Medição

Export do Caminho de Casa, 25/12/2026, janela 1920×1080 com cena supersampled 2×, RX 6600, 75 Hz, rodadas intercaladas
(`gpu-work`, mediana por quadro, origem `d`):

| Versão | Desfoque | GPU total |
|---|---|---|
| sem o efeito | 0 | 2,9 ms |
| metade da cena (1080 linhas) | 5,4 ms | 7,7 ms |
| teto de 540 linhas | 3,2 ms | 5,7 ms |
| + pixel em foco não percorre o disco | 2,9 ms | 5,5 ms |
| + blocos em dois passos | **1,8 ms** | **4,6 ms** |

Os 75 fps se mantêm. A GPU fica folgada nesta cena de caixas, então os tempos saem num clock baixo: servem para comparar
as versões entre si, não como custo absoluto.
