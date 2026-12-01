# SPEC-0810 - Sombra nativa: exclusão do caster com deslocamento sem suporte e sombra da água Gerstner

**Data:** 2026-12-01
**Status:** aceito
**Decisão:** ADR-0809

## Contexto

Um caster com `positionNode` devolvia o passe de sombra nativo inteiro ao `three` em JS (ADR-0809). Esta SPEC descreve
como o gate passa a excluir o caster e como a água Gerstner (SPEC-0808) é desenhada no passe em C++.

## Decisão

### Gate (`native/src/scene/shadow_pass_gate.*`)

- `excludedFromShadowPass(mirror, index, consultas)` exclui o caster quando ele é:
  - skinado (ADR-0691);
  - `kNodePositionNode`;
  - `kNodeWind` sem parâmetros no `WindStore`;
  - `kNodeWater` sem parâmetros no `WaterStore`;
  - `kNodeWater` em nó instanciado ou com recorte alfa.
- O excluído não entra na `drawList`, conta em `excludedCasters` e não é julgado por nenhum outro motivo.
- `kPositionNode` continua no enum (o JS indexa pela posição), mas o gate não recusa mais por ele: a contagem fica 0.
- `evaluateShadowPassGate` ganha a consulta `WaterPresence`, no fim da assinatura e com padrão `nullptr`. Sem ela,
  todo nó de água é excluído.

### Espelho (`scene_mirror_flags.h`, `mirrorLayout.ts`)

- `kNodeWater = 1 << 15` (`FLAG_WATER = 32768` no JS) marca o nó cujo material tem
  `userData.nativeMaterial === 'cortexWaterSurface'`, num material só. Ela entra no lugar de `FLAG_POSITION_NODE`,
  como o vento.
- `MirrorSlots.waterFlagNodes`: os nós marcados no `build`/append, que o `ShadowWaterSync` percorre.

### Store e ponte (`render/water_store.h`, `shims/shadow_water_shim.*`)

- `WaterParams { waves[4], shape[4], dirX, dirZ }`: as linhas `waves`, `shape` e `wind.xy` do material (SPEC-0808).
  O tempo do quadro é global (`setTime`).
- `__cortexShadowWater`:
  - `set(no, wavesX, wavesY, wavesZ, wavesW, shapeX, shapeY, shapeZ, shapeW, dirX, dirZ)` → `boolean`;
  - `erase(no)`;
  - `time(t)`.
- O store é limpo no `build` do espelho e podado no `removeNode`, como o vento.

### JS (`src/render/ShadowWaterSync.ts`)

Roda antes de cada passe nativo, ao lado do `ShadowWindSync`, no CSM e no mapa do sol:

- manda `time(shaderTime)`;
- manda `set` dos nós de `waterFlagNodes` quando o espelho é novo ou quando uma das 10 entradas mudou;
- manda `erase` quando o material deixa de ser água.

Sem nó de água no espelho, retorna antes de qualquer chamada.

### Desenho (`shadow_pass.cpp`, `shadow_pass_shaders.h`, `shadow_pass_uniforms.*`)

- `ShadowDrawItem.water` aponta para o `WaterParams` do store, e o caster vai para a variante de água:
  - malha comum, depth-only;
  - `cullMode` pelo lado do material, como os outros.
- O pipeline e a ordenação usam o deslocamento (`nenhum | vento | água`) em vez do `bool` do vento.
- Uniforme da água, nos 256 bytes de sempre:
  - `uvTransform` coluna 0 = `waves`;
  - coluna 1 = `shape`;
  - coluna 2 = `(dirX, dirZ, tempo, 0)`;
  - `model`, `view` e `projection` em float nas duas rotas. No CSM: `view` = identidade e `projection` = viewProj.
- O shader faz `rest = M·p`, depois `world = rest + waterGerstner(rest.xz, tempo, (dirX, dirZ, 0, 0), waves, shape)`,
  e por fim `clip = P·(V·world)`.
- O `waterHash` e o `waterGerstner` são cópias literais da fonte única.

## Teste

- `native/tests/shadow_pass_gate_test.cpp` (harness): um caster `positionNode` no meio de outros dois não recusa; ele
  sai da `drawList` e conta 1 em `excludedCasters`.
- `native/tests/shadow_wind_test.cpp`: vento sem parâmetros é excluído.
- `native/tests/shadow_water_test.cpp`:
  - `testShadowGateAguaComParametrosDesenhaSemParametrosSai`: água com parâmetros entra na lista; sem parâmetros ou
    instanciada, é excluída;
  - `testShadowUniformAguaNasColunasEMatrizesEmFloat`: o uniforme da água leva as linhas e o tempo nas colunas certas
    e as matrizes em float, também na rota do CSM;
  - `testWaterStoreGuardaEsqueceELapide`: o store guarda, esquece e poda.
- `tests/render/shadowWater.test.ts`:
  - o header contém o `waterHash` e o `waterGerstner` da fonte única;
  - a flag `FLAG_WATER` sai para a malha da água;
  - o `ShadowWaterSync` manda `set` uma vez e de novo só quando muda, manda `erase` ao sair da água e não chama nada
    sem água.

## Medição

Clone do INFERNO na passarela (5,8; −45,3), export nativo a 1600×900, rio de 270 triângulos com `realisticWater`
(2026-12-01):

| Engine | Rio projeta sombra? | fps | draws | tris | `sceneRender` |
| --- | --- | --- | --- | --- | --- |
| main 1.22.0 | sim, pelo `three` em JS | 12 | 445 | 21,3 M | ~72 ms |
| PR #149 | não | 75 | 154 | 5,5 M | ~6 ms |
| esta SPEC | sim, em C++ | 75 | 154 | 5,5 M | ~6,5 ms (`csmNative` ~1,2 ms) |

Com `CORTEX_SHADOW_PASS_LOG=1`, cada cascata desenha 1 item a mais que no PR #149 (108/120/114 contra 107/119/113),
todos com `status=0`: o rio está no passe em C++, não excluído. O log do jogo mostra `[shadowPass] ASSUMIU cascatas=3`.

**Decisão do item 3:** a água continua sem projetar sombra por padrão (PR #149). O custo em C++ é desprezível, mas a
superfície da água não faz sombra opaca. O suporte serve a quem ligar `castShadow` numa malha de água.

A exclusão do `positionNode` sem suporte é provada no harness (`shadow_pass_gate_test.cpp`): o caster do meio sai, os
outros dois seguem e o gate aceita. O INFERNO não tem outro caster com `positionNode` para medir.

## Consequências

Ver ADR-0809. A água continua sem projetar sombra por padrão (SPEC-0808, PR #149).
