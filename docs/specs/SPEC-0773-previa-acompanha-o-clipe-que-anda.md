# SPEC 0773 - A prévia acompanha o clipe que anda

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** SPEC-0766, SPEC-0768, SPEC-0772

## Contexto

O `anim_preview` enquadrava a pose de descanso e deixava a câmera parada (SPEC-0768). Com os clipes de captura de
movimento trazidos pela SPEC-0772, isso deixou de servir: em `Entering Car` e `Death From The Front` o personagem anda
alguns metros e some do quadro depois da segunda coluna. Quem confere a animação pela folha (o Claude) fica sem ver o
resto do clipe.

## Decisão

- **Âncora:** o ponto médio das juntas do esqueleto (a média das cabeças dos ossos) em cada coluna, comparado com o
  mesmo ponto no descanso. É mais estável que a caixa do modelo: um braço erguido quase não o move.
- **Horizontal:** o deslocamento horizontal da âncora é medido em relação à **primeira coluna**. Se o maior deles
  passa de 15% do lado do quadro, a câmera de cada coluna é deslocada pelo deslocamento daquela coluna: o personagem
  fica onde estava na primeira. Abaixo disso a câmera não se move, e as medidas de cada vista continuam exatas como
  antes. Medir contra a primeira coluna, e não contra o descanso, evita ligar o acompanhamento em pose que só está
  deslocada do descanso e não anda (uma guarda de luta).
- **Vertical:** a câmera não sobe nem desce com o personagem. O quanto a âncora sobe acima do descanso (pulo) é somado
  ao lado do quadro, com o centro meio caminho acima: o pulo aparece inteiro. O que desce (cair, deitar) já cabe.
- **Resposta:** quando a câmera acompanha, o texto diz isso e traz o deslocamento de cada coluna em metros, no espaço
  do modelo (X e Z). As medidas de cada vista valem para a primeira coluna; nas outras, somam-se ao deslocamento.
- GLB sem esqueleto e a pose de descanso (sem `clip`) ficam como estavam.

## Consequências

- Com a câmera acompanhando, a folha não mostra o quanto o personagem andou: isso vem só no texto.
- O limiar de 15% é fixo. Clipe que balança perto dele pode ligar ou não o acompanhamento; a resposta sempre diz qual
  dos dois aconteceu.
- A âncora é do primeiro esqueleto do GLB.
