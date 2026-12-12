# ADR-0819 - Transform do conteúdo do `UiCanvas` (o bitmap girado e escalado na GPU)

**Data:** 2026-12-11
**Status:** aceito

## Contexto

O radar do Port Hollow é um `UiCanvas` de 200 px redesenhado no canvas 2D a cada passo do jogador: recorta a arte do
mapa (um canvas grande, pintado uma vez), gira com a câmera, escala pelo alcance e pinta por cima a rota, as marcas e a
seta. No export nativo o canvas 2D rasteriza em JS e o bitmap sobe para a GPU a cada mudança (ADR-0312, SPEC-0317).
Medido no export de 2026-12-09 (31 min de jogo, `perf-trace.jsonl`): a UI sobe de 3,5 ms para 9,9 ms por quadro quando o
radar redesenha todo quadro, ~12 ms por redesenho com o limite de 15 Hz do jogo, e o jogo cai de 56 para 22 fps no
campo. A arte do mapa não muda; o que muda por quadro é só o recorte, o giro e a escala.

## Decisão

O `UiCanvas` ganha `contentTransform`: uma afim 2D no formato do CSS `matrix(a, b, c, d, e, f)` que leva o pixel do
bitmap ao pixel do conteúdo do widget. O bitmap sobe uma vez (só quando o canvas muda, como hoje); por quadro o jogo
troca seis números e o backend desenha o quad com a UV transformada, cortado pelo retângulo do widget e pelo
`cornerRadius`. `null` (o padrão) é o comportamento de sempre (bitmap esticado no widget). `mipmaps` liga a cadeia de
mips da textura, para bitmap grande visto bem reduzido.

### Alternativas

- **Limitar o redesenho no jogo (Hz menor).** Já existe (15 Hz); baixar mais deixa o radar travando e o custo por
  redesenho continua ~12 ms, só mais espaçado (engasgo em vez de custo médio).
- **Widget novo (`UiImage` com textura e UV).** Duplicaria o caminho do canvas (versão, upload, descarte adiado,
  DOM) só para trocar a origem dos pixels; o canvas já é a fonte natural de arte pintada pelo jogo.
- **Rotação do widget inteiro (`rotation` no `UiWidget`).** Gira o quad, não o conteúdo dentro do recorte: o radar
  precisa do bitmap girado e cortado por um círculo parado. Rotação de widget também afetaria layout e hit-test.
- **Renderizar o radar como cena 3D própria (câmera ortográfica, render target).** Resolve, mas é uma segunda
  passada de render e um caminho de composição novo para um caso que a UI de quads já desenha.

## Consequências

- O custo por quadro de um canvas com transform é o de um quad da UI: nenhum upload, nenhuma rasterização.
- O bitmap inteiro fica na VRAM (arte de mapa grande: alguns MB por canvas); `mipmaps` soma ~1/3.
- O `cornerRadius` passa a cortar o canvas também no backend renderer (o DOM já cortava pelo `border-radius`).
- No DOM o widget com transform vira uma `div` cortada com o canvas dentro, girado por `transform: matrix(...)`: o
  browser compõe na GPU. Um mesmo `HTMLCanvasElement` não pode estar em dois widgets do DOM ao mesmo tempo (já valia).
- Especificação: SPEC-0820.
