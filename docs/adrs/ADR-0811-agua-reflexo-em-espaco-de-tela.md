# ADR-0811 - Reflexo e refração da água em espaço de tela, sobre uma cópia da cena

**Data:** 2026-12-01
**Status:** aceito

## Contexto

A `RealisticWater` (ADR-0807, SPEC-0808) reflete só um gradiente de duas cores (`skyCol = mix(horizon, sky,
sqrt(|R.y|))`) e mistura o fundo por alfa. No riacho do INFERNO, visto de uma passarela 7 m acima, a água lê como uma
faixa plana. A referência do dono tem reflexo quebrado das árvores escuras, céu claro em riscos, leito visível e borda
que se dissolve. Ele pediu "refletir a cena na engine", no navegador e no export nativo, sem cair no three em JS e sem
perder os 75 fps da vista (154–176 draws, ~6 M tris).

Alternativas reais:

1. **Reflexo planar**: um passe extra com a câmera espelhada pelo plano da água. É exato para água plana, mas desenha
   a cena de novo (dobra os draws, que é o gargalo aqui) e não serve a superfícies com ondas nem a vários planos.
2. **Captura estática do entorno** (cubemap ou sonda): barata por quadro, mas não reflete o que se move e precisa de
   bake e de posição de captura. Também não dá refração.
3. **Espaço de tela (SSR + refração)** sobre uma cópia de cor e profundidade da cena tirada uma vez por quadro, logo
   antes da primeira água. O custo é por pixel de água (uma marcha de 48 passos e alguns `textureLoad`), sem draw
   extra. Não reflete o que está fora da tela: ali vale o gradiente de hoje.

## Decisão

Opção 3. Um WGSL só serve às duas rotas, como o `waterShade` (fonte única em `waterSurfaceWgsl.ts`):

- **Cópia da cena (`SceneCopy`)**: uma `FramebufferTexture` (cor) e uma `DepthTexture` (Depth32Float), copiadas pelo
  `renderer.copyFramebufferToTexture` do próprio three. Ele fecha o passe, copia e reabre com `load`. Isso acontece uma
  vez por quadro, antes da primeira água que pediu a cópia. Os opacos já estão desenhados nesse ponto, e os
  transparentes da frente ainda não.
  - **Navegador**: um nó TSL de textura dispara a cópia no `updateBefore`, quando o three vai desenhar a água.
  - **Export**: a entrada nativa da água pede a cópia (`sceneCopy`), e o RenderServer fecha o trecho do lote, chama a
    cópia e segue no passe novo. O lote já lê o `currentPass` a cada trecho.
- **Variante, não código novo**: `waterShadeScreen` sai do `WATER_SHADE_WGSL` por troca de três trechos com âncoras
  conferidas (gradiente → reflexo, espessura → profundidade real, composição → refração). A variante padrão só ganha
  a transição da margem (`shoreFade`, SPEC-0812 §Margem), que com 0 multiplica por exatamente 1: sem as opções, a
  imagem não muda.
- **Opt-in**: `reflection` e `refraction` (0 = desligado, o padrão). Sem nenhuma água com a opção, nada muda: nem cópia,
  nem formato de profundidade, nem binding.
- **Profundidade copiável**: o `depth24plus` não pode ser copiado no WebGPU. Com a opção ligada, o alvo da cena passa a
  Depth32Float: o `pass()` do PostFX no navegador e a RT HDR do host no export, que já sabe criar um (SPEC-0790).

## Consequências

- O custo fica no pixel da água, sem draw extra. A cópia é uma `copyTextureToTexture` de cor e uma de profundidade
  por quadro, mais a troca de passe.
- O que está fora da tela não é refletido; nesses pontos vale o gradiente. Raio que sai pela borda some com fade.
- Exige o alvo da cena com profundidade copiável, ou seja, PostFX ligado. Sem PostFX não há alvo, e a água desenha
  como sem a opção (a cópia é pulada e o shader sabe disso pela linha `screen.z`).
- Câmera perspectiva e profundidade padrão (perto = 0). A profundidade invertida não é suportada.
- Uma cópia por quadro: uma segunda câmera que desenhe água no mesmo quadro (minimapa) usa a cópia da primeira.
- A refração substitui o blend por alfa por uma composição feita no shader (alfa 1), com transmissão por canal em vez
  do canal mais absorvido.
