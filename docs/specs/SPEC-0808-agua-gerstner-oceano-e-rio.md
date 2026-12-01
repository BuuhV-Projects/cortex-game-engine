# SPEC-0808 - `RealisticWater`: oceano e rio Gerstner (opt-in, navegador e export nativo)

**Data:** 2026-12-01
**Status:** aceito

Decisão e alternativas: ADR-0807. Referência: WaterThreeJS (MIT), `src/Ocean.js` e `src/shaders/common.js`.

## Contexto

Módulo novo `RealisticWater`, ao lado do `Water` (simples/cartoon) e do `CartoonWaterMaterial`, que seguem com a
mesma API e o mesmo comportamento (decisão do dono; ADR-0807). Esta SPEC é a primeira versão; a paridade completa com
o WaterThreeJS (cópia de cor/profundidade no host em C++, refração, SSR, vista de baixo) é a diretriz do ADR-0807, em
fases com SPEC própria.

O jogo quer água reconhecível como a da referência no oceano em volta da ilha e no riacho que segue um traçado, com
o mesmo resultado no Studio e no export nativo. A água atual (`Water` simples/cartoon) não tem transmissão nem
correnteza, e o nó `mesh` só tem `standard` opaco.

## Decisão

### Fonte única (`src/render/native/models/waterSurfaceWgsl.ts`)

Funções WGSL, todas com prefixo `water`:

- `waterHash(p)`, `waterNoised(x)` (valor + gradiente analítico), `waterFbm(p)` (3 oitavas);
- `waterGerstner(p, t, wind, waves, shape) -> vec3` (deslocamento) e `waterGerstnerNormal(...) -> vec4` (normal
  analítica em `xyz`, determinante do Jacobiano em `w`). Onda `i`: direção `vento + (hash(i, 1,7)·2 − 1)·spread`,
  fase `hash(i, 9,1)·2π`, `ω = √(g·k)·speed`, `Q = choppy / (k·A·N)`; frequência e amplitude multiplicam por
  `freqMul`/`ampMul` a cada onda;
- `waterDetail(p, drift) -> vec3` (inclinação de 4 oitavas de ruído em `xy`, textura de espuma em `z`);
- `waterShade(...) -> vec4` (cor em `rgb`, alfa em `a`, para blend normal).

Linhas de parâmetro (`vec4`, a mesma ordem no TSL e no bloco do modelo nativo, 12 linhas = 48 floats):

| Linha | Conteúdo |
| --- | --- |
| 0 `body` | cor rasa rgb, profundidade `depth` (m) |
| 1 `deep` | cor funda rgb, `clarity` |
| 2 `foam` | cor da espuma rgb, quantidade de espuma |
| 3 `wind` | direção XZ do vento, velocidade da correnteza (m/s), escala do detalhe |
| 4 `look` | força do detalhe, rugosidade do brilho, SSS, flocos na correnteza (só com `flow`) |
| 5 `waves` | nº de ondas, frequência da maior, amplitude da maior, `choppy` |
| 6 `shape` | `spread` (rad), `freqMul`, `ampMul`, velocidade das ondas |
| 7 `sun` | direção do sol (global) |
| 8 `sunColor` | cor × intensidade do sol (global) |
| 9 `sky` | cor do zênite (global) |
| 10 `horizon` | cor do horizonte (global) |
| 11 `shoreBounds` | máscara de margem: `minX, minZ, tamX, tamZ` |

### Sombreamento (`waterShade`)

1. Normal = normal Gerstner + inclinação do detalhe (cascata grossa e média, a média some com a distância,
   `exp(−d·0,012)`), virada para a câmera.
2. Correnteza: com `flow` (rio), duas amostras do detalhe deslocadas por `dir·velocidade·fase·ciclo` (ciclo de 2 s,
   fases defasadas em ½, peso `1 − |2·fase − 1|`); cada amostra muda o deslocamento do ruído a cada ciclo, no instante em
   que o peso dela é zero (sem isso o rio repete a cada 2 s). Sem `flow` (oceano), deslocamento contínuo na direção do
   vento.
3. Espessura `= depth · (1 − margem)`; `T = exp(−(0,45; 0,09; 0,04)/clarity · espessura)`; `t̄` = o menor canal de `T`
   (o vermelho: o blend escurece o fundo por um escalar, e o canal mais absorvido o tinge com a cor da água).
   Corpo `= mix(raso, fundo, 1 − exp(−0,16·espessura)) · (0,5 + 0,5·elevação do sol)`.
4. Reflexo: céu `mix(horizonte, zênite, √|R.y|)`; Fresnel `0,02 + 0,98·(1 − N·V)^5`.
5. Brilho do sol: GGX com rugosidade `look.y` (+0,1 ao longe) e Fresnel no meio-vetor, `×3·elevação`; SSS nas cristas
   iluminadas por trás.
6. Pré-multiplicado: `rgb = corpo·(1 − t̄)·(1 − F) + céu·F + brilho + SSS`, `α = 1 − t̄·(1 − F)`.
7. Espuma: energia `= quebra (Jacobiano < 0,2) + crista (altura > 1,4 m)·0,7 + margem (> 0,5, modulada pelo ruído)`, vezes a quantidade;
   no rio soma os flocos da correnteza (`flowFoam`); dissolve por ruído; mistura para a cor da espuma e leva `α` a 1.
8. Saída `vec4(rgb / α, α)`. A névoa da cena entra por cima (TSL: `fog` do material; nativo: a do `view`).

### Navegador (`WaterSurfaceMaterial`, `src/scene/WaterSurfaceMaterial.ts`)

`MeshBasicNodeMaterial` transparente, `FrontSide`, com `positionNode` = posição de repouso no mundo + Gerstner, levada
de volta ao espaço local por `modelWorldMatrixInverse`; normal, Jacobiano, altura e posição de mundo vão por varying;
`colorNode`/`opacityNode` saem do `waterShade`. Tempo = `shaderTime` (o relógio do jogo, o mesmo do `view.time`
nativo). O material é marcado `userData.nativeMaterial = 'cortexWaterSurface'` e a malha `userData.cortexWater`
(fora da fusão estática e do chão do personagem).

`createWaterSurfaceMaterial(options)` devolve `{ material, rows, setShoreline(mask) }`. Opções (todas opcionais):
`color` (raso, `0x66c6c4`), `deepColor` (`0x053248`), `depth` (m, padrão 6), `clarity` (1), `foamColor`, `foam` (0–1,
padrão 1), `waveHeight` (amplitude da maior onda, m, padrão 0 = sem ondas), `waveLength` (m, 60), `waveCount` (0–32,
16), `choppy` (0,5), `waveSpeed` (1), `windDirection` (`[1, 0,55]`), `flowSpeed` (m/s, 0,6), `detailScale` (0,3),
`detailStrength` (0,14), `roughness` (0,08), `flow` (`true` = lê o atributo `waterFlow`), `flowFoam` (0–1). Com `flow`,
os padrões mudam para `detailStrength` 0,32 e `flowFoam` 0,3: sem reflexo da cena, a ondulação e os flocos levados pela
correnteza é que mostram o movimento.

`setWaterLighting({ sunDirection, sunColor, skyColor, horizonColor })` muda os uniforms globais (todas as águas).

### Oceano (`RealisticWater`, `src/scene/RealisticWater.ts`)

- `new RealisticWater(scene, options)`: as opções da superfície mais `size` (1600), `segments` (200), `y` (0),
  `camera`, `follow` (true) e `shoreWidth` (4 m). Padrões do oceano: `waveHeight` 0,7, `waveLength` 120, `depth` 30.
- `PlaneGeometry` deitado; `update()` leva o plano à câmera em passos de `size/segments` (vértices presos ao mundo).
- `refreshShoreline()` calcula a máscara de margem (`createShorelineMask`) e a liga ao material: espessura menor e
  espuma no contorno da ilha. `dispose()` libera geometria e material.
- A malha tem `userData.cortexWater` (fora da fusão e do chão do personagem), como o `Water`.
- **Pendente:** nó próprio `realisticWater` no `level.json`. Nesta versão o jogo cria o oceano em código (decisão do
  dono: o rio, que já é dado da cena, é o que o jogo precisa agora). Pré-requisito: dividir o `SceneBuilder.ts` (1.572
  linhas), que a regra de 500 linhas obriga a refatorar na mesma mudança, num PR próprio (ADR-0807).

### Rio (`material: { type: 'realisticWater' }` num nó)

Campos: os de `createWaterSurfaceMaterial` em JSON (cores em `color`/`deepColor`/`foamColor`), mais
`flow: [[x, z], …]` (traçado, no espaço local da malha, da nascente para a foz).

- `applyMaterial` troca o material de todas as malhas do nó por um `WaterSurfaceMaterial` e marca `cortexWater`;
  `{ type: 'standard' }` (ou `clearMaterial`) devolve o original e tira a marca.
- Com `flow`, a malha ganha uma cópia própria da geometria (uma vez; a do `.glb` pode ser compartilhada pelo cache
  entre clones), e cada vértice recebe `waterFlow = (dirX, dirZ, a)`: `dir` = tangente do segmento mais perto (a média dos
  dois na junta), `a` = distância com sinal ao traçado dividida pela maior distância entre os vértices cuja projeção cai
  a até 4 m (a meia largura local); `a` vai de −1 a 1. A margem do rio é `a²`. O traçado e o atributo são do espaço
  local da malha; o vértice leva a direção ao mundo pela matriz do objeto (nó do rio com rotação ou escala funciona).
- A água não projeta sombra: `applyMaterial` põe `castShadow = false` em cada malha (guarda o valor anterior em
  `userData.cortexWaterCastShadow`) e o devolve quando a malha deixa de ser água (outro preset, `standard` ou
  `clearMaterial`). Motivo: o material desloca o vértice (`positionNode`) e o passe de sombra em C++ do host não desenha
  caster com `positionNode`; um só caster assim devolve o passe inteiro ao three em JS a cada quadro. No INFERNO (rio de
  270 triângulos, nó com `castShadow` como todo nó da cena), isso levou o export de 75 para 12 fps (154 → 445 draws,
  5,5 → 21,3 M triângulos, `[shadowPass] DEVOLVEU ao three … motivo=position-node`). A malha continua recebendo sombra.

### Export nativo (`cortexWaterSurface`, `src/render/native/models/waterSurface.ts`)

Modelo registrado por `registerNativeMaterial`. Variante: `fog`, `alpha` e `flow` (geometria com `waterFlow`); outras
features do material recusam (o three desenha). Atributos: `position` (+ `waterFlow`). Bloco de 48 floats lido dos
uniforms do material (troca ao vivo). Uma textura: a máscara de margem (1×1 preta sem máscara). O `vs` refaz o
Gerstner no mundo (`object.model`) e o `fs` chama o mesmo `waterShade`.

## Teste

- `tests/render/native/waterSurface.test.ts`: o material é classificado `wgsl:cortexWaterSurface`; variante com e sem
  `flow`; o WGSL do modelo contém as funções da fonte única; `writeParams` escreve as linhas na ordem da tabela e segue
  os uniforms; recusa feature desconhecida.
- `tests/scene/waterFlow.test.ts`: num traçado reto e num em L, direção e `a` (−1 nas bordas esquerdas, +1 nas
  direitas, 0 no eixo).
- `tests/scene/realisticWater.test.ts`: o `RealisticWater` usa o material novo, segue a câmera em passos de célula,
  marca `cortexWater` e liga a máscara; o `Water` simples e cartoon continuam com o material de antes;
  `applyMaterial({ type: 'realisticWater' })` troca, marca e `standard` desfaz; a água não projeta sombra e o
  `castShadow` de antes volta ao sair dela; o `RealisticWater` também não projeta; o schema aceita o traçado.
- Exemplo visual: `examples/gerstner-water` (oceano em volta de uma ilha e um rio em curva com o traçado).

## Consequências

- Opt-in: sem `RealisticWater` nem `type: 'realisticWater'`, nenhuma cena muda; `Water` e `CartoonWaterMaterial` ficam iguais.
- O que fica para a v2 está no ADR-0807 (SSR, refração com deslocamento, profundidade real, vista de baixo).

## Medição (export nativo de `examples/gerstner-water`, 2026-12-01)

1920×1080, `CORTEX_PRESENT_MODE=immediate`, sem teto de fps, rodadas intercaladas com e sem água (`?water=0`), mediana
dos quadros depois dos 10 s de carga. Censo do renderer nativo: 3 objetos, 3 cobertos, 0 recusas (oceano e rio pelo
`cortexWaterSurface`).

| Vista | Com água (frame p50) | Sem água (frame p50) | Custo da água |
| --- | --- | --- | --- |
| Oceano (tela quase toda de água), rodada 1 | 3,40 ms | 1,80 ms | 1,6 ms |
| Oceano, rodada 2 | 3,40 ms | 1,90 ms | 1,5 ms |
| Rio (rio + mar ao fundo) | 3,10 ms | 2,10 ms | 1,0 ms |

Movimento no export: entre duas fotos da janela com 2 s de intervalo mudam 22% dos pixels do mar e 8,7% dos da água do
rio.
