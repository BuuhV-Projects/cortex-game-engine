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
  let side = vec2<f32>(-down.y, down.x);
  foamTex = mix(detail.z, waterFallFoam(vec2<f32>(dot(pos.xz, side), pos.y), t), steep);
}
let steepE = slope.x * steep;
let energy = clamp((breakE + crestE * 0.7 + shoreE + flowE) * foamRow.w + steepE, 0.0, 1.2);
```

Com traçado, a inclinação que conta é só a **ao longo da correnteza** (`alongUp`): a lâmina que afunda de lado na
margem não é queda, e com a inclinação total ela ganhava riscos de espuma na beira.

`waterFallFoam` (fonte única, `WATER_FALL_FOAM_WGSL`) é o ruído no plano da face: através da face na horizontal, a
altura na vertical, esticado na vertical e rolando para baixo com o tempo, em três camadas de escalas e velocidades
(fios que descem, não manchas). A direção "através da face" vem do traçado da água (`waterFlow`, contínuo de vértice a
vértice); sem traçado, da descida da própria face. Tirada da normal com traçado, ela mudava a cada face (a malha do nó
`mesh` tem uma normal por face) e a espuma saía em xadrez. Na água deitada a textura é a de sempre (o `detail.z`, a do mar e do rio). A primeira
versão, só com a quantidade, deixava a face em manchas esticadas (o ruído é amostrado no plano XZ, que numa face em pé
quase não muda) e, com `slopeFoam` 1, numa placa branca chapada.

Com `slope.x` = 0, `steepE` = 0, a textura não muda e a conta é a de antes. O termo não passa por `foam`: a água pode
ter espuma só onde cai.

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
