# SPEC-0815 - Névoa no pé do céu (horizonte sem faixa reta)

**Data:** 2026-12-03
**Status:** aceito
**Decisão:** ADR-0789 (efeitos de profundidade no pós, no composite do host)

## Contexto

A `scene.fog` linear é aplicada por material: toda geometria além de `fogFar` sai na cor exata da névoa. O fundo (céu
HDRI ou cor) não tem material de cena, então não recebe essa névoa. Visto do alto (cume do morro NW do INFERNO, 60 m,
névoa de 13 a 72 m), o mar e o chão distante viram uma faixa lisa da cor da névoa, o céu começa logo acima com a cor
do HDRI, e a costura entre os dois é uma linha reta no horizonte. A neblina de altura (SPEC-0792) piora o contraste
visto do alto: o raio que desce até o mar atravessa a neblina densa da base, e o que sobe para o céu quase não pega
nada. A medição no cume do INFERNO mostrou o mar bege (neblina de altura com dispersão do sol) contra o céu limpo. Pintar
o céu só com a cor da névoa linear criava outra faixa, escura.

## Decisão

- **Opção:** `new PostFX(..., { horizonFog: { color, height? } })`, desligada sem o campo. É o quarto efeito de
  profundidade do ADR-0789: `DepthEffects.horizonFog`, `setHorizonFog(partial)` ao vivo.
  - `color`: cor linear da faixa. O jogo passa a cor da `scene.fog`.
  - `height`: ângulo em graus acima do horizonte onde a névoa some. Padrão 8°, limitado a 0..90. 0 desliga sem
    recompilar.
- **Cálculo (igual nos dois alvos), só nos pixels de céu** (profundidade no plano far, `depth ≥ 1`):
  - `s` é o seno da elevação do raio câmera → pixel (componente `y` da direção normalizada no mundo).
  - `amount = 1 − smoothstep(0, sin(height), s)`. Vale 1 no horizonte e abaixo dele, e 0 a partir de `height`.
  - **Cor do chão no horizonte:** `color` passa pela neblina de altura (quando ligada) num ponto virtual ao nível da
    base dela (`baseHeight`), a `far` metros da câmera na direção horizontal do pixel. É a cor que a geometria
    (mar, chão) já tem perto do horizonte depois das duas névoas, então a faixa encosta nela sem costura. Sem neblina
    de altura, a cor do chão é a própria `color`.
  - `céu = mix(céu, corDoChão, amount)`. A geometria não muda: ela já tem as névoas dela.
- **Ordem:** AO → neblina de altura → névoa do horizonte → raios. O céu recebe a neblina de altura dele antes, e a faixa
  vem por cima, com a mesma cor que o chão enevoado tem no horizonte.
- **Contrato com o host:** bloco `HORIZON_FOG` (vec4: cor rgb, seno da altura) no fim dos `params`. `POST_PARAMS.COUNT`
  passa de 84 para 88 floats (352 B), casando com `PostParamsUniform` (`post_params.h`) e o `struct Post` do WGSL.
  Desligado, o bloco vai zerado e o ramo do composite não roda (`pfx.horizonFog.w > 0`).
- **Navegador:** função TSL em `src/core/postfx/horizonFogNode.ts`, no `BrowserDepthEffects`. O `far` da câmera é um
  uniform escrito a cada quadro, como o host, que o lê dos params.
- **Nativo:** função `horizonFog` no WGSL do composite (`post_shaders.cpp`), sem pass extra.
- A fórmula de referência fica em JS puro (`horizonFogMath.ts`) e é espelhada em `post_math.cpp` para o
  `cortex_host_tests`.

### Alternativas descartadas

- **Névoa no material do fundo** (o `scene.background` do three e o céu do renderer nativo): são dois desenhos de céu
  diferentes para tocar, e o fundo em cor sólida ficaria de fora.
- **Anel de malha em volta do mapa, na cor da névoa:** resolve só no jogo, mas a borda superior do anel volta a ser
  uma linha, e malha transparente gigante disputa ordenação com a água.

## Consequências

- Sem a opção, nada muda: o bloco vai zerado, o composite pula o ramo e o grafo TSL não ganha nó. O tamanho do buffer
  de params cresce 16 B para todo mundo que usa a cadeia de pós.
- O efeito vê só o céu. Uma montanha que entra no céu mantém o recorte dela contra a faixa, como na névoa real.
- Câmera abaixo do nível do horizonte (olhando para cima) não muda nada, porque o ângulo é sempre o do raio.

## Teste

- JS: fórmula pura com os casos de horizonte (`s = 0` → 1), abaixo do horizonte → 1, acima de `height` → 0, meio da
  faixa entre 0 e 1, e `height` 0 → desligado. `packPostParams` grava o bloco só com o efeito, e sem ele os 88 floats
  ficam iguais aos de antes nos 84 primeiros.
- Host (`cortex_host_tests`): `offsetof` do bloco novo, tamanho de 352 B e a mesma fórmula em `post_math.cpp`.
- Visual: fotos do export do INFERNO no cume do morro NW, na Base Norte e na área 1, com e sem o efeito.
