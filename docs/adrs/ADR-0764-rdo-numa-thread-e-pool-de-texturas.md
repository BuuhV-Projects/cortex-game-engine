# ADR 0764 - RDO numa thread e várias texturas ao mesmo tempo, em vez do RDO multithread

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** SPEC-0763, ADR-0751, ADR-0119

## Contexto

O cook passa a encodar toda textura pelo basisu nativo (SPEC-0763), e o RDO do UASTC é a parte cara do encode. O CLI
paraleliza o RDO por padrão: divide a imagem em faixas, uma por thread. Isso muda a saída, porque cada faixa tem o
próprio dicionário do RDO, e a saída passa a depender do número de núcleos da máquina. O WASM roda o RDO numa thread
só.

## Decisão

- O RDO do nativo roda numa thread (`-uastc_rdo_m`), e a saída é idêntica à do WASM.
- A velocidade vem de encodar várias texturas ao mesmo tempo, com um pool no `cookAssets`.

Alternativas:

- **RDO multithread do CLI, em série.** Rejeitada. Uma 2048² sai em ~4 s em vez de ~9 s, mas:
  - o KTX2 muda (o arquivo e o BC7 decodificado);
  - a saída depende da máquina;
  - todo o cache da SPEC-0755 e dos GLB teria que ser refeito, com a versão do cook subindo;
  - em lote, o pool com RDO numa thread já usa todos os núcleos (16 texturas: 19 s com 12 tarefas).
- **RDO multithread e pool juntos.** Rejeitada pelos mesmos motivos de saída e cache. O pool já ocupa os núcleos, e a
  disputa por eles não melhora o tempo do lote.
- **Só trocar para o nativo, sem pool.** Rejeitada como solução final: o ganho seria de 2,6×, contra ~9,5× com o pool.
- **Paralelizar o WASM em worker threads.** Rejeitada: cada worker carrega o próprio módulo, com memória de WASM32
  própria. O nativo já existe na máquina que exporta.

## Consequências

- O mesmo pak sai com o nativo ou com o WASM, em qualquer máquina, e o cache de hoje continua valendo. Ficam duas
  exceções no cache antigo, sem efeito na tela (SPEC-0763 §2): a textura linear marcada sRGB pelo WASM e a de acima do
  teto, que saía do RDO multithread.
- O RDO numa thread deixa mais lenta a textura acima do teto, sozinha: 2,3× no caso de 2048² medido. Com várias tarefas
  ao mesmo tempo, ela divide os núcleos com as outras. O timeout do nativo (5 min) cobre o atlas de 8192×4096, conferido
  no cook a frio do Port Hollow.
- O cook sem cache usa os núcleos até 8 tarefas, com um pico de memória maior (`CORTEX_COOK_JOBS=N` muda).
- A ordem dos avisos do cook pode variar entre exports. O manifesto sai ordenado.
- Mudar os parâmetros do RDO continua exigindo mudar os dois encoders juntos (ADR-0751). A paridade passa a ter
  teste com os encoders de verdade.
