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
- `up: f32`, o componente Y da normal da malha no mundo, interpolado do vértice (1 = deitada).

E a energia da espuma passa a ser:

```wgsl
let steepE = slope.x * smoothstep(slope.y, slope.z, 1.0 - up);
let energy = clamp((breakE + crestE * 0.7 + shoreE + flowE) * foamRow.w + steepE, 0.0, 1.2);
```

Com `slope.x` = 0, `steepE` = 0 e a conta é a de antes. O termo não passa por `foam`: a água pode ter espuma só onde
cai.

### Navegador

Com `slopeFoam > 0`, o `up` é o Y da normal da geometria levada ao mundo, no vértice (`vertexStage`). Sem a opção, é a
constante 1.

### Nativo (`cortexWaterSurface`)

Variante `slope` quando o material tem `slopeFoam > 0` **e** a malha tem o atributo `normal`. Só nela o `VIn` lê a
normal (semântica `normal`) e o `VOut` leva o `up` (`@location(5)`). Nas outras variantes o `fs` passa `up` = 1.

## Consequências

- Sem a opção, o pipeline nativo, o WGSL e a imagem são os mesmos (o termo soma 0, a variante não muda).
- O bloco de parâmetros cresce uma linha (16 bytes) em toda água.
- Testes: `tests/render/native/waterSurface.test.ts` (variante `slope`, linha `slope`, WGSL com o termo) e
  `tests/scene/waterSlopeFoam.test.ts` (a conta do termo em CPU e o padrão desligado).
