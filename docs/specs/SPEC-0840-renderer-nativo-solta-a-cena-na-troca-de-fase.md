# SPEC-0840 - O renderer nativo solta a cena na troca de fase

**Data:** 2026-12-30
**Status:** aceito
**Depende de:** SPEC-0152 (teardown de fase sem vazamento), SPEC-0289 (registro de geometria dos casters), SPEC-0495 (renderer nativo), ADR-0692 (geometria da sombra vem do renderer nativo)

## Contexto

Com `nativeRenderer: true`, cada troca de fase deixava cerca de 250 MB presos na placa de vídeo. Medido no Backstitch, com `game.reset({ releaseAssets: true })` entre as fases: 1,76 GB na
primeira fase e 3,57 GB depois de oito trocas. As texturas voltavam; os buffers não: no título, criados menos release subia de 998 para 14471 buffers.

Duas causas, as duas do lado JS.

**1. Cópias que só a sombra usa nunca eram esquecidas (a causa do grosso).** O `NativeGeometryStore` guarda num conjunto forte (`_shadowOnly`) as fontes de buffer que o passe de sombra subiu
e que nenhum desenho principal assumiu, para mantê-las em dia a cada quadro (ADR-0692). A fonte só saía dali pelo ouvinte de `dispose` da geometria, que o `CasterGeometryRegistry` instala. Na
troca de fase o registro morre primeiro (`dispose` do nó CSM, dentro do `Scene.disposeAll`) e tira os ouvintes; a geometria é descartada depois (o resto do `disposeAll`, e o despejo do cache
com `releaseAssets`), sem ninguém ouvindo. Cada fonte presa segura o array na RAM e, pelo cache por fonte, o `GPUBuffer`: nem o `dispose` nem o GC alcançam. Medido: o conjunto ia de 0 a
1792 fontes (108,6 MB) depois de uma visita ao riacho, 3024 (215 MB) depois da represa, 5177 (317 MB) depois da corredeira, da ordem das geometrias registradas para a sombra em cada fase
(1511, 1090 e 1963).

**2. Receitas das malhas aninhadas.** O `NativeRenderer` solta as receitas de um objeto no evento `removed`, que o `three` só dispara no objeto tirado do pai, não nos descendentes. Na troca
de fase o `Scene.disposeAll` tira os filhos diretos da cena, e toda malha aninhada (qualquer GLB) ficava com as receitas vivas no host, que seguram por contagem de referência os buffers de
geometria e os grupos de textura. O lugar da malha no buffer de objetos também não voltava.

## Decisão

- **`CasterGeometryRegistry.limpar` (e o `dispose`, que passa por ele) avisa o provedor**: `forget` de cada geometria registrada e de cada pendente, antes de largar os ouvintes.
- **O cache por fonte do store marca quem é do desenho principal** (`main`). O buffer esquecido continua no cache: se a geometria sobreviveu (cache residente, sem `releaseAssets`) e a
  sombra da fase seguinte a pede de novo, ela volta ao conjunto e segue acompanhada, sem subir outra vez. A que o desenho principal mantém em dia nunca entra.
- **`NativeRenderer.releaseSubtree(raiz)`**: percorre a subárvore, solta as receitas e o lugar de cada instância e esquece o objeto (inclusive o recusado). O `Scene.disposeAll` a chama em
  cada filho que vai embora, antes de dispor geometria e material. Os overlays preservados do editor não são tocados. Sem renderer nativo não faz nada.

## Fora

- `destroy` explícito dos buffers: uma fonte pode ser dividida por geometrias diferentes, e buffer destruído em uso derruba o host (ADR-0153). Sem quem o segure, o finalizador do GC (o
  `__cortexGC` do `reset`) devolve.
- Subárvore removida **durante** a fase (`remove` de um grupo com malhas dentro): as receitas dela ficam até a troca de fase, como antes. Soltá-las no `remove` refaria grupos e receitas a
  cada volta de um objeto de pool, e isso pede medição própria.
- O alocador do wgpu/D3D12 cresce em blocos de 256 MB e não devolve (SPEC-0152). O degrau que sobra na medição é dele, não de recurso preso.

## Aceite

- Testes: o `dispose` do registro esvazia o conjunto do store (registrada e pendente); a fonte esquecida e pedida de novo volta a ser acompanhada sem novo upload; malha aninhada
  desenhada, `disposeAll` da cena, todas as receitas soltas e o lugar reaproveitado.
- Backstitch, oito trocas de fase (corredeira, riacho, represa, corredeira, riacho, represa, riacho, corredeira), medido no título entre as fases:

  | troca | VRAM antes | VRAM depois | buffers vivos antes | buffers vivos depois |
  |---|---|---|---|---|
  | 1 | 2021 MB | 2022 MB | 998 | 1378 |
  | 2 | 2023 MB | 2024 MB | 3063 | 2557 |
  | 3 | 2281 MB | 2026 MB | 3104 | 2020 |
  | 4 | 2540 MB | 2282 MB | 6600 | 2494 |
  | 5 | 2796 MB | 2282 MB | 9042 | 3405 |
  | 6 | 3311 MB | 2284 MB | 10299 | 3151 |
  | 7 | 3567 MB | 2284 MB | 10690 | 737 |
  | 8 | 3567 MB | 2286 MB | 14471 | 2518 |

  "Antes" já tinha o `releaseSubtree`, mas não o aviso ao provedor. "Vivos" é criados menos release no `perf-log.txt`, e oscila com o momento em que o GC rodou. O único degrau que resta
  (256 MB na quarta troca, a fase maior) é um bloco do alocador; as quatro trocas seguintes não sobem.
- As duas correções são necessárias. Só com o aviso ao provedor (sem o `releaseSubtree`), os wrappers JS são coletados (vivos entre 83 e 4028) mas a VRAM segue subindo, 2022 → 3307 MB nas
  mesmas oito trocas: as receitas no host seguram os buffers por contagem de referência.
