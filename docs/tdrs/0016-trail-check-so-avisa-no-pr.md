# 0016 - `trail check` só avisa no PR

**Data:** 2026-11-30
**Status:** aceito (substitui a parte do `trail check` do TDR-0009)

## Contexto

O TDR-0009 pôs o `trail check --base origin/main` no job `Trail` do PR, reprovando com exit 1 em conflito com um
learning. Na prática o check casa **palavras** do diff com as dos learnings ("primeira coluna", "malha", "quadro",
"com para quadro") e marca até arquivos que nada têm a ver com o learning ("not about this file"). Nos PRs #136 e #138
(30/11) todos os apontamentos eram falsos, e o job ficou vermelho mesmo com a revisão em 5/5 e os checks obrigatórios
verdes. No CI não há como registrar a justificativa: o learning pede "diga por que na mensagem de commit ou na
descrição do PR", mas o `trail check` não lê nenhuma das duas. O vermelho travava o auto-merge (o GitHub trata o PR
como instável) e exigia merge manual.

## Decisão

- O passo `trail check` do job `Trail` (`.github/workflows/pr.yml`) **não reprova**: roda, imprime as coincidências no
  log e, se houver, gera um `::warning::` que aparece no PR. O `trail build` segue reprovando (mapa que não gera é
  defeito real).
- A leitura dos apontamentos fica com quem abre o PR e com a revisão (o `claude-review.yml` já roda o
  `trail check pr-head` e decide se um conflito é real). Conflito real se corrige ou se justifica na descrição do PR,
  como antes.
- O resto do TDR-0009 continua: mapa fora do git, `trail build` incremental no pre-commit.

## Consequências

- Um conflito real com um learning não barra mais o PR sozinho; depende da revisão e de quem abre o PR lerem o aviso.
- O job `Trail` volta a ficar verde quando o mapa gera, e o auto-merge não trava por coincidência de palavras.
