# SPEC-0839 - Pacote de assets acima de 2 GB

**Data:** 2026-12-30
**Status:** aceito
**Depende de:** ADR-0104 (formato do `.pak`)

## Contexto

O formato `CXP1` guarda posições em `u32`: vale até 4 GB. Mas nem quem grava nem quem lê chegava lá:

- `pak.mjs` juntava todos os arquivos num `Buffer` só e gravava de uma vez. O Node recusa escrita acima de 2^31-1 bytes
  (`ERR_OUT_OF_RANGE`), e o pico de memória era de três vezes o pacote.
- `pak.cpp` posicionava com `fseek` e `long`, que no Windows tem 32 bits com sinal: acima de 2 GB a leitura caía no lugar errado.

Um jogo real (Backstitch) chegou a 2,29 GB e deixou de exportar.

## Decisão

- **Gravar um arquivo por vez**, já embaralhado, direto no disco; o cabeçalho entra por último, no lugar reservado no começo. Os bytes do pacote são
  os mesmos de antes.
- **Recusar antes de gravar** o que passa de 4 GB, com o tamanho na mensagem: `u32` estourado geraria um pacote corrompido em silêncio.
- **Ler com posição de 64 bits** (`_fseeki64` no Windows, `fseeko` nos demais).
- O formato não muda: pacote antigo abre no host novo.

## Aceite

- Pacote pequeno sai igual, byte a byte, ao da versão anterior.
- Mais de 4 GB: erro claro, sem arquivo gravado.
- Export de 2,29 GB grava e o jogo abre lendo arquivos que estão depois da marca de 2 GB.
