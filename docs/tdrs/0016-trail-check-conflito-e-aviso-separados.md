# 0016 - `trail check` no PR com conflito e aviso separados

**Data:** 2026-11-30
**Status:** aceito (complementa o TDR-0009)

## Contexto

O TDR-0009 pôs o `trail check --base origin/main` no job `Trail` do PR, reprovando com exit 1. A saída do trail tem
dois tipos de item:

- **Conflito** (`✗ caminho:linha`): o diff traz de volta algo que um learning descartou. Só ele faz o check falhar.
- **Aviso** (`● caminho:linha`, "worth a look, can't fail the check: not about this file"): coincidência que vale olhar,
  mas que não é sobre aquele arquivo.

No CI os dois saíam misturados num bloco de texto só, e o PR mostrava apenas o job vermelho. Nos PRs #136 e #138
(30/11) a lista vinha cheia de avisos, e era difícil achar o que de fato reprovava.

## Decisão

- O passo roda pelo `.github/scripts/trail-check.mjs`. Ele repete a saída do trail e lê os itens:
  - cada **conflito** vira anotação `::error` no arquivo e na linha;
  - cada **aviso** vira anotação `::warning` no arquivo e na linha.
- O job sai com o código do próprio trail. Conflito reprova, como no TDR-0009; aviso não reprova.
- O parser é puro (`parseTrailCheck`, `annotations`) e testado em `tests/scripts/trailCheck.test.ts`, com um trecho real
  da saída do trail 0.28.1.

Alternativa descartada: o `trail check` só avisar e nunca reprovar. Isso esconderia o conflito real, que é o motivo
do check existir.

## Consequências

- No PR, conflito e aviso aparecem separados, cada um no arquivo e na linha, na aba de arquivos e no resumo do job.
- Conflito por coincidência de palavras continua reprovando. Ele se resolve corrigindo o código ou, se o diff estiver
  certo, justificando na descrição do PR e fazendo o merge com o check vermelho, que não é obrigatório.
- Se o trail mudar o formato da saída (os marcadores `✗`/`●`), o parser deixa de anotar, mas o código de saída do
  trail continua decidindo o job.
