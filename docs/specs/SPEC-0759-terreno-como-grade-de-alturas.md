# SPEC 0759 - O terreno entra na física e no raycast nativo como grade de alturas

**Data:** 2026-11-28
**Status:** implementado
**Relacionado:** ADR-0760, SPEC-0347, SPEC-0729, SPEC-0631, SPEC-0661

## Contexto

O `Terrain` é uma grade regular (`(res+1)²` vértices, X e Z fixos, só o Y muda). Mesmo assim ele entra nas duas
físicas como malha de triângulos:

- no Rapier, `addTrimeshFromObject` copia os vértices em mundo e o índice, e o trimesh do parry guarda vértices,
  triângulos e a sua BVH. No export nativo isso dá ~213 MB no heap do Rust para ~1,78 M triângulos de terreno
  (~1 MB por ladrilho de 260 m);
- no raycast nativo (SPEC-0347), a `TriangleBvh` copia 9 floats por triângulo e os nós da árvore (~52 B por
  triângulo, ~89 MB).

Uma grade de alturas guarda só um float por vértice.

## Decisão

### 1. A diagonal da célula

O `gridIndex` (SPEC-0729) divide a célula `(i, j)` em `a, c, b` e `b, c, d`, com `a = (i, j)`, `b = (i+1, j)`,
`c = (i, j+1)` e `d = (i+1, j+1)` (`i` em X, `j` em Z): a diagonal liga `b` a `c`, de `(x1, z0)` a `(x0, z1)`.

O `HeightField` do parry 0.17 (o do rapier 0.22 do host e o do `@dimforge/rapier3d-compat` 0.19) põe a linha da
matriz em Z e a coluna em X, e sem o `ZIGZAG_SUBDIVISION` divide a célula em `(p00, p10, p01)` e `(p10, p11, p01)`:
a diagonal liga `p10 = (x0, z1)` a `p01 = (x1, z0)`. É a mesma do `gridIndex` em toda célula, então nenhuma célula
leva o `ZIGZAG_SUBDIVISION` (que trocaria a diagonal dela).

### 2. A grade do Rapier (`src/physics/terrainHeightfield.ts`)

`terrainHeightfield(mesh)` devolve a grade de um nó de `Terrain` (`userData.cortexTerrain` com `resolution`,
`width` e `depth`) ou `null` quando ela não reproduz o trimesh:

- a `matrixWorld` não pode ter giro (os termos fora da diagonal são zero) e a escala tem que ser positiva;
- o atributo `position` tem `(res+1)²` vértices, sem morph.

A grade tem `rows = cols = res` células, `heights` em column-major com `(res+1)²` alturas
(`heights[j + i·(res+1)] = position.y` do vértice `j·(res+1) + i`, a altura efetiva com o corte das estradas),
`scale = (width·sx, sy, depth·sz)` e a translação da `matrixWorld`. O X do parry é `(−0,5 + i/res)·scale.x` em
float, o mesmo do `Terrain` a menos do arredondamento (< 0,1 mm num ladrilho de 260 m).

`RapierPhysics.addHeightfield(grid)` cria o corpo fixo na translação com o `ColliderDesc.heightfield(rows, cols,
heights, scale)`. `RapierPhysics.addTerrainFromObject(obj)` percorre as malhas de `obj`: grade onde
`terrainHeightfield` aceita, trimesh (o de antes) onde não. O `setupVehicle` da engine (`src/scene/VehicleSetup.ts`)
passa os nós `cortexTerrain` por ele; as estradas (`cortexRoad`) seguem trimesh.

No host nativo, o shim (`native/js/src/shims/rapier-compat.js`) recebe o `ColliderDesc.heightfield` e chama o
`__rapierNative.colliderHeightfield(mundo, corpo, rows, cols, heights, sx, sy, sz)`, que vai ao
`rn_collider_heightfield` (`native/rapier-native/src/lib.rs`): `DMatrix::from_column_slice(rows+1, cols+1, …)` e
`ColliderBuilder::heightfield(matriz, escala)`, a mesma ordem do rapier3d-compat.

**Host ou Studio anterior a esta SPEC.** O jogo vendoriza a engine nova, mas o shim entra no bundle pelo `bundle.mjs`
do Studio que exporta e o `__rapierNative` vem do `cortex_host` compilado; os dois podem ser de antes. Nenhum dos
casos quebra o chão:

- shim antigo (sem `ColliderDesc.heightfield`): o `addTerrainFromObject` confere
  `typeof ColliderDesc.heightfield === 'function'` e, sem ela, leva o terreno inteiro pelo trimesh de antes;
- shim novo com host antigo (sem `__rapierNative.colliderHeightfield`): o `createCollider` do shim monta o trimesh
  da mesma grade (`heightfieldTrimesh`, em `native/js/src/shims/rapier-compat-heightfield.js`: linha em Z, coluna
  em X, centrada no corpo, diagonal `p10`–`p01`) e vai ao `colliderTrimesh`.

Nos dois, a memória é a do trimesh de antes; a economia só vem com o Studio e o host desta SPEC.

### 3. A grade do raycast nativo (`native/src/physics/raycast/height_grid.*`)

O `RaycastWorld` passa a guardar formas (`RaycastShape`: `raycastFirst` e `sphere`), e a `TriangleBvh` é uma delas.
A nova `HeightGrid` guarda o X de cada coluna, o Z de cada linha e as alturas (lidos do atributo `position` em
float, sem conta nova) e confere que o buffer é uma grade: X igual na coluna, Z igual na linha, ambos crescentes.
Não sendo, a ponte devolve `null` e o JS registra a geometria como antes (BVH).

O raio local é cortado pela caixa da grade e anda célula a célula (DDA pelas fronteiras reais de X e Z). Em cada
célula testa os dois triângulos na ordem do `gridIndex` (`a, c, b` e `b, c, d`) com o mesmo
`intersectTriangleSided` e a mesma normal (`faceNormal`) da BVH, então o acerto é o mesmo número. Para não perder o
acerto que o arredondamento põe do outro lado de uma fronteira, a célula testa também a vizinha quando o trecho do
raio passa a menos de `kGridEdgeSlack` (relativo à célula) da borda. A célula cujo trecho do raio fica todo acima ou
abaixo das quatro alturas é pulada. Para no primeiro acerto que não passa da saída da célula.

A ponte `__cortexRaycast.addGrid(posições, colunas, linhas)` monta a grade. No JS, o `Terrain` marca a geometria
com `userData.cortexHeightGrid = resolution`, e o `classify()` do `nativeRaycast.ts` registra essa geometria pela
`addGrid` (sem índice nem BVH); se o host não tiver a `addGrid` ou recusar, cai no `addGeometry`.

### 4. Conferência

- `?nativeRaycastCheck=1` compara cada raio com o caminho JS (three-mesh-bvh): divergência tem que dar 0;
- `tests/physics/terrainHeightfield.test.ts`: raios do Rapier WASM no heightfield contra o trimesh do mesmo terreno
  (morros, bordas, dois ladrilhos lado a lado sem fresta), giro e escala recusados;
- `tests/physics/nativeRaycastGrid.test.ts`: o `classify` manda o terreno para a `addGrid` e o resto para a
  `addGeometry`, e cai na `addGeometry` sem a `addGrid`;
- `tests/native/rapier-compat-heightfield.test.ts`: o shim do host leva o `ColliderDesc.heightfield` ao
  `colliderHeightfield` com linhas, colunas, alturas e escala, e ao `colliderTrimesh` no host sem ele;
- `tests/physics/terrainHeightfield.test.ts` também: sem o `ColliderDesc.heightfield` o terreno cai no trimesh, e o
  `heightfieldTrimesh` do shim acerta os mesmos raios que o heightfield do WASM;
- `native/tests/raycast_grid_test.cpp`: a `HeightGrid` contra a `TriangleBvh` da mesma grade, raio a raio (aleatórios,
  verticais nos vértices e nas arestas, rasantes e paralelos às linhas da grade), e a recusa de buffer que não é grade.
- `native/rapier-native/src/tests.rs` (`heightfield_follows_the_terrain_column_major_layout`, `cargo test`): o
  `rn_collider_heightfield` do crate do export segue a ordem do `terrainHeightfield` (`heights[j + i·(res+1)]`, a
  coluna anda em X e a linha em Z) com a grade centrada na translação do corpo. As alturas sobem 1 por coluna e 10 por
  linha, e os raios no vértice do meio e no meio das arestas internas conferem cada altura; trocar X por Z ou tirar a
  grade do centro reprova.

### 5. Verificação rodada (2026-11-28, commit 87a584ff)

- `cargo test --release` no `native/rapier-native`: 11 passaram, 1 ignorado (o bench), com o
  `heightfield_follows_the_terrain_column_major_layout`.
- `yarn test:native` (o `cortex_host_tests`, com o `raycast_grid_test.cpp`): 5783 checks, 0 falhas.
- `yarn vitest run`: 3304 testes passaram, 11 pulados, nenhuma falha. Os três arquivos da grade
  (`terrainHeightfield`, `nativeRaycastGrid`, `rapier-compat-heightfield`) somam 15 testes.
- O export do Port Hollow com esta engine roda o Ato 2 inteiro do autopiloto (300 s) sem queda: WS mediano 3802 MB
  contra 3856 MB da mesma main com a engine anterior (n=1; a medida do jogo entra no PR dele).

## Memória (estimativa, por análogo)

- Rapier: de ~120 B por triângulo (vértices, índice, BVH do trimesh) para 4 B por vértice (~2 B por triângulo):
  ~−208 MB nos ~1,78 M triângulos;
- raycast nativo: de ~52 B por triângulo para ~4 B por vértice: ~−89 MB;
- por ladrilho novo (Ato 3): de ~1,8 MB para ~0,03 MB nas duas.

Medir no export do jogo com o WS do Ato 2, antes e depois (`F:/ai-scripts/port-hollow/nativo-perf`).

## Fora do escopo

Estradas e calçadas (`cortexRoad`) seguem trimesh: não são grade. O `TerrainCollisionSystem` (cápsula pelo
`heightAt`) não muda.
