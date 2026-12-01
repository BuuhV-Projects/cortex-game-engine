# ADR-0807 - Água realista (Gerstner) com um WGSL só para o navegador e o export nativo

**Data:** 2026-12-01
**Status:** aceito
**SPEC:** SPEC-0808

## Contexto

O INFERNO: EXIT RUN quer a água do projeto WaterThreeJS (MIT, `F:/dev-jogos/WaterThreeJS`) em dois usos: o oceano em
volta da ilha (plano grande) e o riacho sob a passarela (malha livre que segue um traçado, hoje um nó `mesh` com
`standard` opaco, sem transparência nem movimento). A referência tem ondas Gerstner, normais de detalhe rolando,
reflexo (céu analítico + SSR), refração com absorção de Beer–Lambert (raso claro, fundo escuro), espuma por dobra,
crista e margem, SSS e brilho do sol GGX.

Restrições da engine:

- O navegador e o Studio desenham com o `WebGPURenderer` (WebGPU é obrigatório, `Renderer.ts`). O `ShaderMaterial`
  GLSL da referência não roda nele.
- No export, o renderer próprio em C++ é o padrão (PRD-0466). Ele só desenha os modelos fixos (`unlit`, `lambert`,
  `standard`, `terrainSplat`) e materiais WGSL registrados por `registerNativeMaterial` (SPEC-0565). O resto volta ao
  three em JS no Hermes, que é lento. Não há, no renderer próprio, cópia da cor nem da profundidade da cena antes dos
  transparentes.
- O Studio tem de mostrar o mesmo que o export.
- Recurso novo entra desligado por padrão: sem a opção, a cena é a mesma de antes.

## Alternativas

1. **Portar a referência como está** (GLSL + passe de refração + SSR). Não roda no WebGPU da engine e, no nativo,
   exige um passe novo no host (copiar cor e profundidade antes dos transparentes) e um modelo que leia essas texturas.
2. **Grafo TSL no navegador e WGSL escrito à mão no nativo** (o padrão do `terrainSplat`). Funciona, mas a mesma
   matemática fica em duas fontes, e a água tem muita matemática (Gerstner, ruído com derivada, espuma, GGX). Qualquer
   ajuste numa das fontes separa o Studio do export.
3. **Um WGSL só, usado nos dois alvos.** As funções da água são WGSL puro; no navegador entram no TSL por `wgslFn`, no
   nativo vão direto no modelo registrado. O TSL só liga entradas (posição, câmera, uniforms, atributo, máscara).
4. **Material `standard` transparente com textura de normal rolando.** Barato, mas sem Gerstner, sem espuma e sem a
   cor por profundidade; não é a água pedida.

## Decisão

Alternativa 3, com estas escolhas para a primeira versão:

- **Fonte única.** `src/render/native/models/waterSurfaceWgsl.ts` tem o WGSL (hash, ruído com derivada analítica,
  Gerstner, normal e Jacobiano, detalhe, sombreamento). O `WaterSurfaceMaterial` (TSL, `MeshBasicNodeMaterial`) chama
  essas funções por `wgslFn`; o modelo nativo `cortexWaterSurface` as concatena no seu módulo. Os parâmetros são as
  mesmas linhas `vec4` nos dois lados.
- **Transmissão sem ler a cena.** A água é transparente com blend normal, e a espessura da coluna vem da geometria, não
  do buffer de profundidade: no rio, do perfil transversal (fundo parabólico, `depth · (1 − a²)`, `a` = posição na
  seção de −1 a 1); no oceano, de `depth` reduzido pela máscara de margem que a engine já calcula na CPU
  (`WaterShoreline`). Beer–Lambert dá a cor do corpo (raso claro, fundo escuro) e o alfa, de forma que o fundo real
  (o terreno opaco já desenhado) aparece no raso. O fundo é escurecido por um escalar, não por canal.
- **Reflexo do céu analítico** (zênite/horizonte) com Fresnel de Schlick (`F0 = 0,02`) e **brilho do sol GGX**. Sol e
  céu são uniforms globais da água (`setWaterLighting`), não as luzes da cena: o jogo chama ao mudar a hora.
- **Correnteza no sentido do traçado.** O rio recebe, por vértice, o atributo `waterFlow` (direção XZ do traçado e
  posição na seção), calculado na CPU a partir da polilinha `flow` do material. As normais de detalhe andam por um
  *flow map* de duas fases (duas amostras defasadas, misturadas em triângulo), que não distorce com o tempo. O oceano
  usa a direção do vento sem fases.
- **Ondas Gerstner por vértice** (soma procedural, direção e fase por hash do índice, dispersão de água profunda), com
  normal analítica e Jacobiano para a espuma de quebra. O plano do oceano segue a câmera em passos de uma célula, para
  os vértices ficarem presos ao mundo.
- **Opt-in:** `Water` com `style: 'ocean'` e `material: { type: 'water' }` nos nós. Sem isso, nada muda.

Fica para depois (exige o passe no host ou não foi pedido agora): SSR, refração com deslocamento de UV, absorção por
canal do fundo, espessura pela profundidade real (margem automática em qualquer geometria), vista de baixo (janela de
Snell), sombras de nuvem, espuma de contato com corpos, consulta de altura na CPU (flutuação), cáusticas e
volumétricos.

## Consequências

- Studio e export desenham com o mesmo código; os testes conferem que o WGSL do modelo nativo contém as funções da
  fonte única.
- O material da água não roda com `forceWebGL` (o `wgslFn` é WGSL). A engine já exige WebGPU; o escape `forceWebGL`
  fica sem a água.
- Custo por pixel: duas cascatas de ruído (quatro oitavas) e, no rio, o dobro pelas duas fases. Por vértice: duas somas
  Gerstner (deslocamento e normal); o rio não tem ondas por padrão.
- Sem a profundidade real, a margem do oceano depende da máscara (o contorno no nível médio). Objetos que se movem não
  mudam a máscara.
- Um rio precisa do traçado (`flow`) para ter correnteza; sem ele, a água anda na direção do vento.
- Ao ligar o passe de cor e profundidade no host (v2), as mesmas funções ganham as entradas de cena; a API dos nós não
  muda.
