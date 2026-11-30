# SPEC-0798 - `anim_preview` com nós escondidos e vista do olho

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0766 e SPEC-0768 (folha de quadros no Blender)

## Contexto

Ajustando a Glock em primeira pessoa no INFERNO (SPEC-0013 do jogo), a folha do `anim_preview` não mostrava o que o
jogo mostrava, por dois motivos:

- **A arma errada na mão.** O `player.glb` traz as duas armas presas à mão direita, e o jogo liga uma de cada vez. A
  folha desenhava as duas juntas, e a MP7 cobria a Glock. Para ver a Glock foi preciso um script fora da engine que
  zerava a escala do nó `weapon_rifle`.
- **Sem a vista do jogador.** A folha é ortográfica, de frente, de lado, de trás e de cima. O problema real (a pistola
  vista por trás, na linha do olho, coberta pelas mãos) só aparecia com a câmera no olho, e para ver isso era preciso
  rodar o jogo e tirar fotos, de 1 a 2 minutos por tentativa.

## Decisão

Duas opções novas no `anim_preview`, desligadas sem o campo:

- **`hide: string[]`**: nós do GLB que não aparecem na folha. Nome exato, ou prefixo terminado em `*` (`head_*`). Na
  cópia que vai para o Blender esses nós e os descendentes perdem `mesh` e `skin`. Zerar a escala não basta: malha com
  skin ignora a transformação do próprio nó (a cabeça do player continuava na vista do olho). Um nome que não casa com
  nenhum nó é erro, com os nomes que existem. Puro em `mcp/anim/renderClip.ts` (`hideNodes`), testado.
- **Vista `eye`** em `views`: câmera em perspectiva (70° de abertura) no ponto médio dos ossos dos olhos do quadro
  (nome com `eye`, menos os que têm `lash`, `occlusion`, `tear`, `brow`, `lid`, `target` ou `look`: cílios, película,
  sobrancelha, pálpebra e alvo de olhar deslocariam a média), ou na cabeça quando não há olhos, olhando para a frente do
  modelo (+Z do glTF). Ela acompanha o olho a cada quadro, como a câmera de primeira pessoa. `eyeOffset: [direita,
  cima, trás]` em metros desloca a câmera nos eixos do modelo, para repetir o deslocamento de primeira pessoa do jogo
  (ex.: a Glock do INFERNO, `[-0.15, 0.06, 0.2]`). Combine com `hide: ['head_*']` para tirar a cabeça da frente da
  câmera, como o jogo faz. A resposta diz que a vista `eye` não tem medida (é perspectiva).

## Teste

`tests/mcp/animPreviewEye.test.ts`: `hideNodes` tira a malha do nó, dos que casam com o prefixo e dos descendentes, e recusa nome que não
existe; o script da folha traz a câmera do olho só quando a vista `eye` é pedida, com o deslocamento passado.

## Validação

Folha da Glock do INFERNO (30/11) com `hide: ['weapon_rifle', 'head_*']` e `views: ['side', 'eye']`: sem `eyeOffset`, a
vista do olho mostra as mãos enormes cobrindo a pistola, o mesmo problema das fotos em jogo; com o deslocamento do jogo
(`[-0.15, 0.06, 0.2]`) a pistola aparece entre as mãos, embaixo. Numa chamada só, sem rodar o jogo.

**Limite:** a folha mostra o clipe cru. O que o jogo faz por cima em código (correção de mira na coluna, IK da mão de
apoio, câmera que segue o yaw do jogador) não entra; o giro do tronco do clipe aparece como está.
