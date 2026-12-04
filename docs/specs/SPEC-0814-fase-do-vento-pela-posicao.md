# SPEC-0814 - Fase do vento pela posição

**Data:** 2026-12-03
**Status:** implementado
**Decisão:** ADR-0813

## Contexto

Com o jogador andando, o balanço da vegetação acelerava. A fase vinha do índice da instância, e o
`VegetationCullSystem` reordena as instâncias visíveis quando o conjunto muda (ADR-0813).

## Decisão

- **Fórmula única** (`src/render/native/windFormula.ts`): as entradas `index` dão lugar a `x` e `z`, a posição do
  vértice já instanciada (espaço da malha). A fase é `fract(x · WIND_PHASE_X + z · WIND_PHASE_Z) · 2π`, com
  `WIND_PHASE_X = 0,017` e `WIND_PHASE_Z = 0,023` ciclos/m. O resto da conta não muda.
- **Navegador (TSL, `VegetationWind.ts`):** `x` e `z` são `positionLocal.x` e `positionLocal.z`. No `positionNode` o
  `positionLocal` já tem a instância aplicada.
- **Núcleo nativo (`NativeModel.ts`):** `nativeWind` recebe a posição instanciada (`instanced`), a mesma que o núcleo
  já calculava para somar o deslocamento.
- **Sombra nativa (`shadow_pass_shaders.h`):** `vento(position, instanced)` com a posição instanciada. Deixa de ler o
  `instance_index`. O texto continua gerado de `SHADOW_WIND_INPUTS` e conferido por teste.
- Sem vento ligado, nada muda: o WGSL do núcleo sem a feature é o mesmo (hash), e as variantes de sombra sem vento
  também.

## Consequências

- O balanço é contínuo andando ou parado, porque a fase de cada vértice depende só de onde ele está.
- A aparência do vento ligado muda (fase em onda pelo mundo, em vez de sorteada por planta). Jogos que ligam vento
  veem a mudança. Quem não liga não vê nada.
- Precisa recompilar o host nativo para a sombra.
