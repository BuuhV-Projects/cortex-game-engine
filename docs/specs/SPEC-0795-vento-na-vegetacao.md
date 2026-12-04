# SPEC-0795 - Vento na vegetação

**Data:** 2026-11-30
**Status:** aceito (navegador, passe principal nativo e sombra nativa implementados; medição pendente)
**Decisão:** ADR-0794

## Decisão

- **Opção por objeto, desligada por padrão:** `Vegetation.setWind(w | null)`, com `w = { strength, flex? }`. A entrada
  é validada como um schema faria (`sanitizeWind`): força negativa ou não finita vira 0 e `flex` ≤ 0 volta ao padrão 2
  (`flex` 0 daria `pow(0, 0)` no shader). Sem vento, o material de cada sub-malha é o mesmo objeto do GLB, o WGSL do
  núcleo é byte a byte o de antes e nenhuma chamada nova vai ao host.
  - **Mudança de desenho (revisão):** o nó `vegetation` do `level.json` **não** ganhou `wind`. O `SceneBuilder` (acima
    de 500 linhas) não leria o campo, e um campo que passa na validação e não faz nada é pior que a ausência (a IA pelo
    MCP `cortex` o geraria). O jogo liga o vento por código, pelo `group.userData.cortexVegetation`. Pôr `wind` no
    schema e no builder fica no backlog, para a mudança que dividir o `SceneBuilder.ts`.
- **Globais:** `setWindGlobals({ direction: [x, z], frequency, gust })` em `src/render/native/WindGlobals.ts` (irmão
  do `ShaderClock`): direção normalizada (espaço da malha), frequência em rad/s (padrão 1,3), rajada em `[0, 1]`
  (padrão 0,35). Tempo = `shaderTime`. `windVersion()` sobe a cada mudança de global ou de parâmetro de nó.
- **Fórmula única** (`src/render/native/windFormula.ts`), escrita uma vez sobre operações abstratas e instanciada em
  três backends (número, nó TSL, texto WGSL) — as três cópias são a mesma conta por construção:
  `deslocamento = (dir.x, 0, dir.z) · strength · peso(y) · (sin(t·f + fase) + gust · sin(2,3·t·f + 1,7·fase))`,
  `peso(y) = max(y·yScale + yOffset, 0)^flex` e `fase = fract(índice da instância · 0,618…) · 2π`.
  - **Substituído pelo ADR-0813 / SPEC-0814:** a fase pelo índice pulava quando o corte reordenava as instâncias (o
    balanço acelerava com o jogador andando). Agora a fase sai da posição do vértice já instanciada.
  - **Mudança de desenho (vs. o rascunho):** o deslocamento soma-se à posição **já instanciada** (espaço da malha) e
    não antes da instância: é onde o `positionNode` do `three` 0.184 roda (`setupPosition` aplica a instância antes
    dele), a direção do vento não gira com o `rotY` de cada árvore e a força não escala com a instância. A fase sai do
    **índice da instância**, não da translação: o TSL não enxerga a matriz da instância sem duplicar o buffer dela, e o
    índice é o mesmo nas três cópias e em todas as sub-malhas de uma instância.
  - `y` é o da geometria crua; `yScale = local[5] / H` e `yOffset = local[13] / H` levam o `y` de cada sub-malha à
    altura 0..1 do modelo (`H` = topo do `modelBounds`), então tronco e copa separados dobram juntos (o pé fica, o
    topo anda `strength`). Ignora inclinação da sub-malha no `local` (modelos em pé).
- **Navegador** (`src/scene/VegetationWind.ts`): clona o material de cada sub-malha com o `positionNode` TSL da fórmula
  e marca `userData.cortexWind = { strength, flex, yScale, yOffset }`; trocar a força só muda uniforms (sem
  recompilar); `null` devolve o original e libera o clone. O `three` leva o nó para a sombra.
- **Folga de culling:** cada instância entra na esfera com o raio `+ strength · (1 + MAX_WIND_GUST)`
  (`writeInstanceMatrices(…, margin)`); a escrita por faixa não acumula a folga.
- **Nativo, passe principal:** o `RendererClassifier` aceita `cortexWind` (ignora só o `positionNode` dele; qualquer
  outro `*Node` e o `positionNode` comum seguem recusando) e recusa `wind:notInstanced`. `wind` é feature do NÚCLEO
  (`CORE_FEATURES`): `coreWgsl(..., { instanced, wind })` acrescenta `wind`/`windGlobals` ao `ObjectBlock` e soma
  `nativeWind(vin)` em `nativeLocal`. Os parâmetros vão no **bloco do objeto**, depois das matrizes (floats 28..35 do
  slot de 256 B: força, flex, yScale, yOffset, dir.x, dir.z, frequência, rajada; ligado com 144 B em vez de 112 B) e
  são regravados só quando `windVersion()` muda. Não usa o bloco de vista nem um bloco de quadro: o de vista tem só 2
  floats livres e mudar o tamanho dele ou o grupo 1 mudaria o WGSL e as chamadas de quem não usa vento.

## Nativo, sombra (C++)

- Flag `kNodeWind` (bit 14 do `NodeFlag`, `FLAG_WIND` no JS): material instanciado com `cortexWind` no `build` ganha
  `FLAG_WIND` no lugar de `FLAG_POSITION_NODE`.
- Store por nó (`render::WindStore`, molde do `alpha_clip_store`, sem GPU): força, flex, yScale, yOffset; e as globais
  do quadro (direção, frequência, rajada, tempo). Ponte `__cortexShadowWind` (`set`, `erase`, `globals`), alimentada
  por `src/render/ShadowWindSync.ts` antes de cada passe nativo — só quando existe material com vento (sem vento,
  nenhuma chamada). O sync lê o material ATUAL de cada `InstancedMesh` espelhado, então `setWind` depois de a cena
  entrar no espelho também chega à sombra.
- Gate: nó com `kNodeWind` sem parâmetros no store recusa como `position-node` (nunca desenha a sombra parada de uma
  árvore que balança); com parâmetros, aceita.
- A flag é **estática** (sai do `build`). Um nó que nasceu com vento e o perdeu depois (`setWind(null)`, uma opção
  gráfica) não é apagado do store: o sync manda o "sem vento" (força 0, `yScale` 0, `yOffset` 1 e `flex` 1, para a base
  da curva ser 1 e o shader nunca ver `pow(0, ·)`). Apagar faria o gate recusar o nó, e uma recusa só devolve o passe de
  sombra INTEIRO ao `three`. Para saber quem tem a flag, o espelho JS guarda os nós marcados (`windFlagNodes`, mesmo
  critério do `flagsDoNo`), e o sync também roda quando só há nó marcado sem vento.
- Nó com vento que sai do espelho é esquecido pelo sync na mesma passada (o host já o apagou no `removeNode`): sem vento
  vivo, o sync volta a não chamar a ponte. As globais são lidas direto dos uniforms, sem alocar por passe.
- Uniforme do caster (256 B, `ShadowCasterUniforms`): nas variantes com vento os floats sem uso viram o vento — a
  linha 2 das colunas do `uvTransform` (o recorte só usa `.xy` do produto) e o 4º float de cada coluna levam
  `dir.x·força`, `dir.z·força`, `yScale`, `yOffset`, `flex`, `t·f`; o 1º float de preenchimento leva a rajada. As
  variantes sem vento escrevem exatamente o de antes.
- Variantes de pipeline instanciadas com vento (± recorte alfa), com o texto WGSL da fórmula colado
  (`SHADOW_WIND_INPUTS`); um teste confere que o texto colado é o que a fórmula gera.
- Limite conhecido: a contagem de materiais com vento só desce no `setWind(null)`/`dispose` da `Vegetation`; uma
  vegetação com vento descartada sem `dispose` mantém o sync mandando as globais por quadro (sem nó, sem desenho).
- O espelho troca de geração (cena nova): o host limpa o store e o sync recomeça do zero.

## Teste

- `tests/scene/VegetationWind.test.ts`: sem `wind`, mesmo material e sem `positionNode`; com `wind`, clone marcado e
  original intocado; altura normalizada do placeholder (pé 0, topo 1); atualizar mantém o clone; `null` volta;
  folga da esfera; troca de modelo mantém o vento; `setWind` valida a entrada; o nó `vegetation` não tem `wind`.
- `tests/render/native/nativeWind.test.ts`: classificador; hash do núcleo sem a feature (inclusive `wind: false` e
  vento sem instância) igual ao de antes; campos e chamada com a feature; expressão WGSL × referência numérica em
  pontos fixos; bloco de 112 B sem vento e 144 B com, parâmetros gravados só na mudança.
- Sombra: `tests/render/shadowWind.test.ts` (flag, sync sem chamadas quando não há vento, "sem vento" no lugar do
  `erase` para nó marcado, inclusive antes do 1º passe, nó removido esquecido, texto WGSL colado no C++) e
  `cortex_host_tests` (`shadow_wind_test.cpp`: gate, uniformes do caster com o vento no preenchimento e sem ele igual).

## Medição

Export do INFERNO com a vegetação ligada ao vento: fps p50/p95 com e sem (pendente: depende do jogo chamar `setWind`).
