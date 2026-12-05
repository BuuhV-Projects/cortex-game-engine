# SPEC-0818 - Espuma pela inclinação (`slopeFoam`)

**Data:** 2026-12-05
**Status:** implementado
**Decisão:** ADR-0817

## Contexto

Cachoeiras e corredeiras feitas com o `realisticWater` precisavam de um nó próprio com espuma, e a espuma acabava
numa aresta reta onde a lâmina mudava de nó (ver ADR-0817).

## Decisão

### Opção

`WaterSurfaceOptions.slopeFoam?: number` (0 a 1; padrão 0) e o mesmo campo em `material: { type: 'realisticWater' }`
do nó (`WaterMaterialConfig`, esquema da cena).

### Parâmetros

Linha nova `slope` no bloco do material (depois de `screen`): `(slopeFoam, desde, até, 0)`, com `desde` e `até` em
`1 − cos(ângulo)` da normal da malha com o eixo Y:

- `desde` = 1 − cos 20° (≈ 0,060): abaixo disso não há espuma pela inclinação;
- `até` = 1 − cos 50° (≈ 0,357): a partir daqui a espuma pela inclinação é `slopeFoam` inteiro.

### Sombreamento (`waterShade`, fonte única)

O `waterShade` (e o `waterShadeScreen`, que sai dele) ganha dois parâmetros antes de `shoreFade`:

- `slope: vec4<f32>`, a linha acima;
- `geoN: vec3<f32>`, a normal da malha no mundo, interpolada do vértice ((0, 1, 0) = deitada).

A inclinação muda a quantidade **e a textura** da espuma:

```wgsl
let down = select(normalize(-geoN.xz + vec2<f32>(0.00001, 0.0)), flow.xy / max(flowLen, 0.0001), flowLen > 0.001);
let tilt = max(dot(geoN.xz, down), 0.0);
let alongUp = select(geoN.y, sqrt(max(1.0 - tilt * tilt, 0.0)), flowLen > 0.001);
let steep = smoothstep(slope.y, slope.z, 1.0 - alongUp);
var foamTex = detail.z;
if (slope.x > 0.0 && steep > 0.0) {
  let wx = geoN.x * geoN.x;
  let wz = geoN.z * geoN.z;
  let fall = (waterFallFoam(vec2<f32>(pos.z, pos.y), t, wind.w) * wx + waterFallFoam(vec2<f32>(pos.x, pos.y), t, wind.w) * wz)
    / max(wx + wz, 0.00001);
  foamTex = mix(detail.z, fall, steep);
}
let steepE = slope.x * steep;
let energy = clamp((breakE + crestE * 0.7 + shoreE + flowE) * foamRow.w + steepE, 0.0, 1.2);
```

Com traçado, a inclinação que conta é só a **ao longo da correnteza** (`alongUp`): a lâmina que afunda de lado na
margem não é queda, e com a inclinação total ela ganhava riscos de espuma na beira.

`waterFallFoam` (fonte única, `WATER_FALL_FOAM_WGSL`) é **a mesma espuma da água** (as 3 oitavas do `waterDetail`, na
escala do detalhe `detailScale`), só que amostrada no plano da face e rolando para baixo com o tempo: na água que cai a
espuma é a de sempre, em maior quantidade, e não esticada. O ruído é amostrado nos dois planos verticais do mundo ((z, y)
e (x, y)) e misturado pelo lado para onde a face aponta (`geoN.x²`, `geoN.z²`): a coordenada é contínua e não depende do
traçado. Tentativas que não deram certo, vistas no export: espuma no plano XZ (manchas esticadas e, com `slopeFoam` 1,
placa branca), fios "através da face" pela normal de cada face (xadrez) e pelo traçado (faixas horizontais onde a face
da queda não segue o traçado).

Com `slope.x` = 0, `steepE` = 0, a textura não muda e a conta é a de antes. O termo não passa por `foam`: a água pode
ter espuma só onde cai.

### Borda da lâmina

A água nasce aos poucos na margem (a espessura cai com `shore`), mas a espuma não: na queda ela ficava opaca até o
último vértice e mostrava a linha onde a malha acaba (visto pelo dono na foz). A espuma da água que cai é multiplicada
por `mix(1, smoothstep(0; 0,3; thickness) · (1 − smoothstep(0,45; 1; shore)), steep)`: some a partir de ~1/3 da largura
de cada lado e onde o chão chega a menos de 0,3 m atrás da lâmina. A segunda parte é a que importa na queda: o barranco
corta a lâmina bem antes da borda da malha, e só a distância à borda deixava a linha seca onde a terra encosta (visto
pelo dono). Com refração (`refraction` > 0) a `thickness` é a real, até o chão (SPEC-0812); sem ela, a da margem. Com
`steep` = 0 o fator é 1.

### Normal suavizada

A malha do nó `mesh` sai com uma normal por face. Num quadrado da cachoeira cuja borda afunda no barranco, os dois
triângulos inclinam diferente, e a espuma ligava num e não no outro: uma diagonal reta de cima a baixo, que parecia
uma malha por cima da outra (visto pelo dono). Com `slopeFoam > 0`, o `prepareWaterMesh` troca a normal da cópia da
geometria pela média (pesada pela área) das faces que tocam cada posição (`smoothWaterNormals`, `waterNormals.ts`).

### Navegador

Com `slopeFoam > 0`, a `geoN` é a normal da geometria levada ao mundo, no vértice (`vertexStage`). Sem a opção, é a
constante (0, 1, 0).

### Nativo (`cortexWaterSurface`)

Variante `slope` quando o material tem `slopeFoam > 0` **e** a malha tem o atributo `normal`. Só nela o `VIn` lê a
normal (semântica `normal`) e o `VOut` leva a `geoN` (`@location(5)`). Nas outras variantes o `fs` passa (0, 1, 0).

## Consequências

- Sem a opção, o pipeline nativo, o WGSL e a imagem são os mesmos (o termo soma 0, a variante não muda).
- O bloco de parâmetros cresce uma linha (16 bytes) em toda água.
- Testes: `tests/render/native/waterSlopeFoam.test.ts` (padrão desligado, variante `slope` com a normal, malha sem
  normal sem a variante, termo e textura no WGSL e o campo do nó) e `tests/scene/waterScreen.test.ts` (a chamada da
  variante de tela com os parâmetros novos).
