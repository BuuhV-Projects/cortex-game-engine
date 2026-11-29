# SPEC-0780 - Terreno e estrada com PBR, anti-ladrilho e perfil de acostamento (opt-in)

**Data:** 2026-11-29
**Status:** aceito

## Contexto

O INFERNO: EXIT RUN (realista, mínimo PS3) mostrou que o chão e a estrada parecem pintados: o splat do terreno só
troca a cor (sem normal nem rugosidade, também no WGSL nativo), as camadas não têm anisotropia, a mesma textura se
repete em grade, a estrada só tem `map` com rugosidade fixa 0,95 e U de 0 a 1 na largura (asfalto esticado), e a
moldagem do terreno tem um perfil só (platô e smoothstep, sem acostamento nem valeta). O diagnóstico completo está no
jogo, em `docs/prd/diagnostico-visual-estrada.md`.

O Port Hollow / DDD 00 usa gráfico de PS2 e não pode mudar. Por isso **tudo aqui é opcional e desligado por padrão**:
sem os campos novos, o material, o WGSL, a malha e a moldagem saem idênticos aos de antes (com teste provando).

## Decisão

### Terreno (`TerrainPaintData`, cena e `Terrain.setPaint`)

| Campo | Onde | Padrão (ausente) | Efeito |
|---|---|---|---|
| `normal?: string` | camada | sem normal | normal map (OpenGL, linear) da camada; o blend é a média dos xy ponderada pelo splat, depois normalizada |
| `arm?: string` | camada | sem ARM | ARM linear: G = rugosidade, B = metalicidade (R ignorado: sem `aoMap`) |
| `normalRough?: string` | camada | sem normalRough | textura linear única: R,G = normal XY (OpenGL, [0,1]→[-1,1]), Z reconstruído no shader (`sqrt(max(0, 1 - x² - y²))`), B = rugosidade. **Precedência:** a camada com `normalRough` ignora o próprio `normal` e `arm` (nem carrega) |
| `roughness?: number` | camada | 1 (como hoje) | rugosidade da camada sem textura, ou multiplicador do G do ARM / do B do normalRough |
| `anisotropy?: number` | pintura | sem anisotropia | anisotropia das texturas de camada deste terreno |
| `antiTile?: boolean` | pintura | desligado | segunda amostra de cada camada em escala 0,23× com deslocamento, misturada por ruído de baixa frequência (cor; normal, ARM e normalRough seguem a mesma mistura) |

- No Studio (TSL), os nós são criados um a um, só pelo que foi ligado: `normalNode` com `normal` ou `normalRough`;
  `roughnessNode` com `roughness`, `arm` ou `normalRough`; `metalnessNode` só com `arm`. O anti-ladrilho só entra no
  `colorNode` (e nas amostras de normal/ARM/normalRough) com `antiTile: true`. Sem nenhum campo, o grafo do
  `colorNode` é o de antes (teste por impressão digital do grafo).
- No export, o modelo nativo `terrainSplat` espelha os campos como features da variante (`splatNormal`, `splatArm`,
  `splatNormalRough`, `splatRough`, `splatAntiTile`); sem eles, o WGSL gerado é byte a byte o de antes (teste por
  hash, também do `standard` e do `lambert`, que ganharam ganchos).
- Camadas com normal e camadas com normalRough no mesmo terreno se misturam sem desvio no shader: o slot que a camada
  não usa fica neutro (normal reta, rugosidade 1), então a soma dos termos menos um neutro é o termo dela.
- **Orçamento de texturas do host nativo:** o WebGPU padrão dá 16 texturas por estágio e o grupo 1 já usa 6 (as
  cascatas de sombra), sobram 10 para o material: splat + 4 cores + DFG = 6, mais 4 por tipo ligado (normal, ARM ou
  normalRough). Um tipo cabe (10); dois não (14): **normal + ARM juntos (ou qualquer um deles com normalRough) fazem
  o modelo recusar** e o three desenha o terreno (contado no censo como `terrainSplat:textureBudget`). Para normal e
  rugosidade variável no nativo, use `normalRough`.
- Amostras por fragmento: splat 1 + 4 por textura de camada ligada (cor, normal, ARM, normalRough), e o anti-ladrilho
  dobra as de camada. Hoje 5; o máximo que o nativo desenha é 17 (cor + normalRough, ou cor + normal, com
  anti-ladrilho); no Studio, normal + ARM + anti-ladrilho chega a 25. Medir no jogo.
- Sombra projetada pelo terreno **não** precisa de campo novo: o overlay `data.shadow[id]` do Inspector (Projeta)
  já aplica `castShadow` em qualquer nó, terreno incluso.

### Estrada (campos do nó `road`, `src/road/roadFields.ts`, editáveis no Inspector)

| Campo | Padrão (ausente) | Efeito |
|---|---|---|
| `normalTexture?: string` | sem normal | normal map da pista (linear, mesmo UV e repetição da cor) |
| `normalScale?: number` | 1 | força do normal |
| `armTexture?: string` | sem ARM | G → `roughnessMap`, B → `metalnessMap` (sem `aoMap`) |
| `roughness?: number` | 0,95 | rugosidade (multiplica o G do ARM quando houver) |
| `uvAcross?: 'width' \| 'meters'` | `'width'` (U de 0 a 1) | `'meters'`: U = deslocamento lateral em metros / `tile`, a textura na mesma escala nos dois eixos |
| `profile?` | sem perfil | perfil transversal da moldagem, ver abaixo |

`profile: { shoulder?: { width, slope }, ditch?: { offset, width, depth } }` (metros; `slope` = queda por metro):

- `shoulder`: além da borda da pista, uma faixa de `width` m que cai `slope` por metro (substitui o platô mínimo de
  `SHOULDER_CELLS` desse lado).
- `ditch`: valeta de seção suave (cosseno) centrada a `offset` m da borda da pista, com `width` m e `depth` m de fundo.
- Depois do perfil, o talude volta ao terreno original como hoje. Sem `profile`, o delta da moldagem é idêntico ao
  atual.

As texturas normal e ARM da estrada usam um cache próprio (linear, `RepeatWrapping`, anisotropia 8), separado do cache
de cor (sRGB).

## Consequências

- Sem os campos, nada muda (testes de igualdade no material TSL, no WGSL nativo, na malha da fita e na moldagem).
- Com os campos, o custo de GPU sobe (amostras extras); o jogo mede antes e depois.
- O jogo que usar `uvAcross: 'meters'` precisa reajustar o `tile`.
- Fica para depois: faixa de borda (verge) com alpha/dither e AO de tela.
- Fica para depois: texture arrays no host nativo (cores, normais e ARM em `texture_2d_array`, 4 bindings no lugar de
  13), só quando houver demanda de mais de 4 camadas.
