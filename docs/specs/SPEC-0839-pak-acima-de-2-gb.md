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

- **Ler e gravar em pedaços de 64 MB**, já embaralhados, direto no disco: nem o pacote nem um arquivo sozinho esbarra no limite de 2 GB do Node.
  O cabeçalho sai primeiro, porque as posições vêm só dos tamanhos. Os bytes do pacote são os mesmos de antes.
- **Gravar em `<saída>.partial` e renomear no fim:** se falhar no meio (disco cheio, arquivo que mudou), o pacote anterior fica como estava.
- **Recusar antes de gravar** o que passa de 4 GB, com o tamanho na mensagem: `u32` estourado geraria um pacote corrompido em silêncio.
- **Ler com posição de 64 bits** (`_fseeki64` no Windows, `fseeko` nos demais).
- **Pacote truncado:** o host responde que o arquivo não está lá, em vez de entregar um asset com lixo no fim.
- `pak.cpp` fica sem NAPI (a conversão em `ArrayBuffer` foi para `files.cpp`), para a leitura ter teste próprio.
- O formato não muda: pacote antigo abre no host novo.

## Aceite

- Pacote pequeno sai igual, byte a byte, ao da versão anterior.
- Mais de 4 GB: erro claro, sem arquivo gravado.
- Export de 2,29 GB grava e o jogo abre lendo arquivos que estão depois da marca de 2 GB.
  A leitura tem teste em C++ (`native/tests/pak_test.cpp`, num arquivo esparso de 2,2 GB); a gravação desse tamanho é conferida à mão.
- Falha no meio da gravação não deixa pacote truncado.
