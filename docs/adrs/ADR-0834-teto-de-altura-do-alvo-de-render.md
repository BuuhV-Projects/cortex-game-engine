# ADR-0834 - Teto de altura do alvo de render do host, declarado pelo jogo

**Data:** 2026-12-28
**Status:** aceito
**Relacionado:** SPEC-0835 (comportamento), ADR-0103 e SPEC-0667 (SSAA e `renderScale`), SPEC-0515 (resolução padrão), ADR-0832 (o outro elo do mesmo defeito)

## Contexto

O host desenha num alvo de `janela × renderScale` e reduz para a swapchain. Em tela cheia a janela tem a resolução do
monitor (SPEC-0515), e a escala padrão é 2,0. O custo, então, cresce com o monitor de quem joga: em 1080p o alvo é
3840×2160; em 4K é 7680×4320, quatro vezes os pixels.

Medido em 28/12/2026 no Backstitch, fase `subsolo`, RX 6600: ~75 fps com o alvo de 3840×2160 e 15 a 30 fps com o de
7680×4320 (por escala 4 em janela 1080p, ou por janela 3840×2160 com escala 2). Num PC com RX 580 e monitor 4K o jogo
ficou injogável. A SPEC-0515 já tinha deixado "monitor que não seja 1080p" como pendência.

A escala é um fator, e o jogo é afinado num custo absoluto: o autor mede em 1080p com escala 2 e não tem como dizer
"não passe disso".

## Alternativas

1. **Teto de altura do alvo no `cortex.json`** (`maxRenderHeight`): a escala efetiva cai até o alvo caber no teto, com
   piso em 1,0.
2. **Mudar o padrão do host** para limitar o alvo sozinho. Resolve sem o jogo declarar nada, mas muda o desenho de
   todo jogo exportado em monitor acima de 1080p sem ninguém pedir.
3. **Tela cheia exclusiva em 1920×1080**, deixando o monitor ampliar. O custo fica fixo, mas a imagem perde a nitidez
   do monitor e a troca de modo de vídeo é lenta e frágil (alt-tab, segundo monitor).
4. **Escala abaixo de 1,0 com ampliação no present.** Dá custo fixo em qualquer monitor, mas o blit é bilinear: fica
   para quando houver ampliação melhor (já dito na SPEC-0667).
5. **Resolução dinâmica pelo tempo de GPU.** Cobre também a placa fraca em 1080p, mas recria alvos durante o jogo e
   pede histerese; é uma frente própria.

O Godot trata `scaling_3d/scale` como fator fixo do projeto (padrão 1,0) e não tem teto absoluto; o custo cresce com
a janela, e quem quer custo fixo usa o modo de esticar a viewport ou FSR. A Unreal expõe porcentagem de tela e
resolução dinâmica. Aqui a escala padrão é 2,0, então o salto em 4K é maior que nesses motores, e o teto é o menor
recurso que devolve ao autor o custo que ele mediu.

## Decisão

Alternativa 1. O `cortex.json` aceita `"maxRenderHeight": <pixels>`. No boot, depois de resolver a escala
(SPEC-0667), o host aplica `min(escala, maxRenderHeight / altura da janela)`, nunca abaixo de 1,0. Sem o campo, nada
muda. `CORTEX_RENDER_SCALE` continua mandando em tudo: é diagnóstico, e medir acima do teto precisa continuar
possível.

## Consequências

- Com `maxRenderHeight: 2160`, o jogo mantém SSAA 2,0 em 1080p, usa 1,5 em 1440p e 1,0 em 4K: o alvo é sempre
  3840×2160 nesses três monitores, e o custo de GPU é o que o autor mediu.
- Em 4K a imagem sai sem SSAA, mas na resolução nativa do monitor: a mesma quantidade de amostras por quadro que em
  1080p com escala 2.
- Acima de 2160 de altura (ultrawide 5K, 8K) a escala para em 1,0 e o custo volta a crescer: o piso existe porque o
  host ainda não amplia com qualidade (alternativa 4).
- O teto é resolvido no boot, com a altura da janela daquele momento. Redimensionar a janela do modo de
  desenvolvimento (`CORTEX_WINDOWED`) não recalcula a escala; em tela cheia o tamanho não muda.
- O `devicePixelRatio` do JS recebe a escala efetiva, então UI e alvos do three seguem casados com o offscreen.
