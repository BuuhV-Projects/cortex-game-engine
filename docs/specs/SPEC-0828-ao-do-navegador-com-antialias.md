# SPEC-0828 - AO do navegador funciona com antialias

**Data:** 2026-12-25
**Status:** aceito
**Relacionado:** SPEC-0791 (AO)

## Contexto

Com `antialias` (o padrão do `Game`), a profundidade do `pass()` é `texture_depth_multisampled_2d`. O `GTAONode` do three,
sem normais, chama `getNormalFromDepth`, que mede a textura com `textureDimensions(t, 0)`. Essa forma não existe para
textura multisampled: o shader não compila e o AO some no Studio, com erro só no console. No export funciona, porque lá o
AO é o do host.

## Decisão

- A engine passa ao `GTAONode` um nó de normais próprio (`aoNormalNode.ts`), que só lê a profundidade por
  `depthNode.sample(uv)`. É a leitura que o resto do `GTAONode` já usa e que funciona com ou sem antialias.
- A normal sai do vizinho de **menor diferença** em cada eixo, voltada para a câmera: a conta do `fsAo` do host
  (SPEC-0791/0802), incluindo o meio texel que fixa a leitura em meia resolução.
- Vale com e sem antialias: um caminho só.
- **Suavização** (`aoBlurNode.ts`): 5×5 em meia resolução, com peso pela profundidade, como o `fsBlur` do host. O ruído
  do `GTAONode` se repete a cada 5 pixels e aparecia como pontinhos em volta dos objetos.

Alternativas descartadas: desligar o antialias do `pass()` (serrilha a cena inteira no Studio) e copiar a profundidade
para uma textura simples (um passe a mais, e o `getNormalFromDepth` espera o tipo de profundidade).

## Teste

Vitest: o `GTAONode` recebe o nó de normais. A compilação do shader só se confirma no navegador: jogo Caminho de Casa,
com antialias, sem erro no console e com sombra de contato visível.
