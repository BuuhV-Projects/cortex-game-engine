# SPEC-0812 - Água que reflete a cena e refrata o fundo (opt-in)

**Data:** 2026-12-01
**Status:** aceito

Decisão da técnica: ADR-0811. Base: SPEC-0808 (a água Gerstner) e SPEC-0810 (sombra nativa da água).

## Contexto

A `RealisticWater` reflete um gradiente de duas cores e mistura o fundo por alfa. O rio do INFERNO precisa refletir
troncos, copas e o céu real, mostrar o leito distorcido e dissolver a borda onde a água fica rasa.

## Decisão

### Opções

Em `WaterSurfaceOptions` e no `material: { type: 'realisticWater' }` do nó (`WaterMaterialConfig` e schema da cena):

| Campo | Faixa | Padrão | Efeito |
|---|---|---|---|
| `reflection` | 0–1 | `0` | Peso do reflexo da cena sobre o gradiente do céu. |
| `refraction` | ≥ 0 | `0` | Força da distorção do fundo (fração da altura da tela por metro de água, dividida pela distância). Com > 0, a espessura vem da profundidade real. |
| `shoreFade` | ≥ 0 (m) | `0` | Transição da margem (§Margem): espessura em que a superfície nasce. Vale nas duas variantes, sem PostFX. |

Qualquer um > 0 liga a **variante de tela** do material. Com os dois em 0 ou ausentes, o material é o de antes: mesmo
WGSL, sem cópia, sem binding a mais.

A variante é escolhida **quando o material nasce**. Depois disso, `rows.screen.value` muda força e margem ao vivo, mas
não liga nem desliga a variante. Pelo nó (`material` no `level.json`, Inspector), cada mudança de config recria o
material, então ali isso não aparece. Em código, `createWaterSurfaceMaterial` com 0 e depois `rows.screen.value.x = 0.8`
não reflete nada: crie o material já com a opção. `shoreFade` não depende da variante e muda ao vivo.

### Cópia da cena (`src/render/SceneCopy.ts`)

- Duas texturas da engine: `color` (`FramebufferTexture`, com o tipo do alvo) e `depth` (`DepthTexture` em `FloatType`,
  Depth32Float; herda o MSAA do alvo, como a do three).
- O tipo WGSL com que o three declara a profundidade varia: `texture_depth_2d`, com MSAA
  `texture_depth_multisampled_2d`, e no host, que roda em modo de compatibilidade, `texture_2d<f32>` (a leitura pega o
  canal `x`). O parâmetro do `wgslFn` é escolhido no build do nó (`depthTypeFor`) pela mesma regra; se não bater, o
  naga recusa o shader. O modelo nativo declara o próprio binding (`texture_depth_2d`).
- `capture(renderer)`: no máximo uma vez por render (`renderer.info.frame`). Só copia com um alvo de render cuja
  profundidade é `FloatType`, e então copia cor e profundidade. Sem esse alvo, não copia nada. Grava a validade em
  `depthValid` (1 ou 0), que vai para o shader em `screen.z`.
- `prepare(renderer)`: dimensiona e aloca as duas texturas no tamanho do alvo corrente. O export chama no `beginFrame`,
  antes de o material gravar o bind group: a cópia, no meio do passe, não pode recriar a textura.
  - A cor é alocada por `renderer._textures.updateTexture(color, { renderTarget })`, não pelo `initTexture`. O backend
    WebGPU do three tira o formato de uma `FramebufferTexture` do `renderTarget` passado (o `copyFramebufferToTexture`
    passa o alvo). Sem esse alvo, usa o formato do canvas (`bgra8unorm`). Pelo `initTexture`, a cópia nascia em
    `bgra8unorm` contra a RT HDR `rgba16float`, e toda cópia do export falhava com "Source and destination formats do
    not match" (main 1.24.0). Como a versão não mudava depois, a textura nunca era recriada.
- `sceneCopy.requested`: vira `true` (`request()`) quando nasce o primeiro material com a variante de tela, e não volta.
  O PostFX lê isso para pedir profundidade copiável. Sem o pedido, faz a chamada de antes:
  - no navegador, o `depthTexture` do `pass()` vai para `FloatType`: na criação do PostFX, se a água veio antes, ou no
    render seguinte, se a água nasceu depois. Nesse caso o three recria a textura, conferido na bancada, e a cópia
    passa a valer a partir do quadro seguinte;
  - no export, `renderSceneHDRFrame(..., withDepth)` passa a criar a RT com Depth32Float (SPEC-0790).

### Disparo da cópia

- **Navegador**: o material usa `sceneCopyTexture(…)`, um `TextureNode` com `updateBeforeType = RENDER` que chama
  `capture` quando o three vai desenhar a água.
- **Export**: a variante `screen` do modelo `cortexWaterSurface` marca a entrada com `sceneCopy`. No `_emitUntil`, o
  RenderServer despeja o trecho acumulado, chama `native.captureScene(renderer)` e segue. O próximo trecho lê o
  `currentPass` novo, que o three reabre com `load`.

### Shader (`waterScreenWgsl.ts`)

`waterShadeScreen` é o `WATER_SHADE_WGSL` com três trocas, cada uma com âncora conferida na carga do módulo. Recebe a
mais: `frag` (pixel do fragmento), `viewM`, `proj`, `sceneColor`, `sceneDepth` e `screen` = (reflection, refraction,
profundidade válida, 0).

1. **Reflexo**: `skyCol = mix(gradiente, ssr.rgb, ssr.a)`.
   - `waterSceneReflect` projeta o raio refletido (até 200 m) e o marcha em 48 passos **uniformes na tela**, com a
     profundidade do raio interpolada em perspectiva (1/w). Assim cada passo anda alguns pixels e um tronco fino não
     escapa entre dois passos, o que acontecia com o passo crescente no espaço do mundo.
   - Cada passo é comparado com a profundidade copiada. É acerto quando a cena está à frente do raio por menos que
     uma espessura que cresce com a distância (0,3 m + 3 % da distância).
   - Raio que termina sobre o céu (profundidade 1) pega a cor do céu copiado.
   - Fade na borda da tela. Raio para baixo, ou que sai da tela sem acerto e sem céu, usa o gradiente.
2. **Espessura**: com `refraction` > 0 e profundidade válida, `thickness = min(espessura da margem, comprimento do raio
   dentro da água)`. O comprimento vem da diferença de profundidade entre a lâmina e o fundo, levada ao raio de visão.
   É o que dissolve a borda.
3. **Composição**: com `refraction` > 0, a cor do fundo vem da cópia, deslocada pela normal no plano da tela. O que
   está à frente da lâmina não entra: volta para o pixel sem deslocamento. A composição é feita no shader:
   - `rgb += fundo · T · (1 − fresnel)`, com transmissão por canal;
   - `alpha = 1`.
   Sem profundidade válida (`screen.z` = 0), não há composição nem espessura real: vale o blend por alfa de antes.

### Margem (`shoreFade`)

Sem a transição, na margem a espessura vai a zero, `tAvg` vai a 1 e sobra `alpha = fres` com a cor do céu. Mesmo 2–4 %
de céu claro sobre chão escuro dão um degrau, que termina exatamente na aresta da malha. Com `shoreFade` > 0:

- `edge = smoothstep(0, shoreFade, thickness)`, com 1 quando `shoreFade` = 0 (a água de antes);
- `fres`, o brilho do sol (`glint`) e o SSS são multiplicados por `edge`. Na borda, `fres` = 0, então o alfa vai a 0
  sozinho e, com refração, o fundo passa inteiro. A espuma fica de fora, para não sumir na margem;
- vale no `waterShade` (padrão) e no `waterShadeScreen`. Com refração, `thickness` é a espessura real, então a fusão
  acompanha a linha d'água de verdade.

O valor vai no `w` da linha `screen` (o bloco não cresce).

### Export nativo

- Variante `screen` no `cortexWaterSurface`: duas texturas a mais no grupo 2 (cor filtrável e profundidade
  `sampleType: 'depth'`), e o `fs` chama `waterShadeScreen` com `in.clip.xy`, `view.view` e `view.projection`.
- O `NativeMaterialStore` ganha o tipo `d` (profundidade, sampler `non-filtering`) e confere todo quadro a textura da
  GPU de `DepthTexture`/`FramebufferTexture`, como já faz com textura de RT.
- O bloco de parâmetros ganha a linha `screen`. O padrão não a lê.

## Consequências

- Sem as opções, nada muda. Os testes conferem: no `WATER_SHADE_WGSL`, a margem é `select(1.0, …, shoreFade > 0.0)` e
  só multiplica fresnel, brilho e SSS; o módulo nativo padrão não tem textura de cena; e não há pedido de cópia nem de
  profundidade float.
- Com a opção, o custo fica no pixel da água, mais uma cópia de cor e uma de profundidade por quadro. Medição abaixo.
- Limites (ADR-0811): fora da tela vale o gradiente; exige PostFX; só câmera perspectiva e profundidade padrão; uma
  cópia por quadro.
- Fica para depois: céu e horizonte por material (hoje `setWaterLighting` é global).

## Teste

- `tests/scene/waterScreen.test.ts`: variante só com a opção; margem opt-in; trocas aplicadas; pedido de cópia.
- `tests/render/sceneCopy.test.ts`: uma cópia por render; profundidade só com alvo float; validade; `prepare`.
- `tests/render/RenderServer.test.ts`: o RenderServer despeja o trecho e captura antes da entrada marcada.
- Manual (sem cobertura automática, depende do three e do device): bancada `examples/gerstner-water?screen=1&view=low`.
  - No navegador com `antialias` (MSAA), a profundidade copiada sai multisampled, `depthValid` = 1, e não há erro no
    console.
  - No export nativo, a cópia sai com a RT HDR em Depth32Float, e o three em modo de compatibilidade passa no naga.
  - No INFERNO, pelo modelo nativo, sem erro no log.

## Medição

Export do INFERNO (`inferno-wt-riacho`), passarela em (5,8; 20; −45,3), olhando rio acima. Ver a tabela no PR.
