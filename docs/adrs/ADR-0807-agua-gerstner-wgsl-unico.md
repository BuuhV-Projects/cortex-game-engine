# ADR-0807 - Água realista (`RealisticWater`) com um WGSL só para o navegador e o export nativo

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
- **Módulo próprio, `RealisticWater`** (decisão do dono, 01/12/2026: "vamos criar compatibilidade com a água atual,
  então vai ser um módulo novo de água que podemos chamar de RealisticWater"). O oceano é a classe `RealisticWater`, e
  o rio é `material: { type: 'realisticWater' }` num nó. O `Water` (simples e cartoon) e o `CartoonWaterMaterial`
  ficam com a mesma API e o mesmo comportamento. Quem quer a água nova escolhe o módulo novo; sem ele, nada muda.

### Diretriz: paridade visual com o WaterThreeJS, em C++ no host quando faltar

Decisão do dono (01/12/2026): "se não der pra levar ao render nativo do jeito que tá a gente vai construir no nativo os
recursos em c++ e mesmo que dê mais custo de performance, também vai ser construído no nativo em c++". O critério do
`RealisticWater` deixa de ser "o que cabe no renderer nativo atual" e passa a ser **paridade visual com o
WaterThreeJS**. O que o renderer próprio não oferece vira recurso novo do host em C++, mesmo que custe desempenho.

A primeira versão (este registro) entrega o que já cabe sem passe novo, e não é o teto da água. As fases seguintes são
recursos do host, cada uma com SPEC própria que referencia este ADR:

1. **Cópia de cor e profundidade da cena antes dos transparentes** (C++, `native/`): a base das fases seguintes. No
   navegador, o equivalente é o `viewportSharedTexture`/`viewportDepthTexture` do TSL, com o mesmo WGSL.
2. **Refração com deslocamento de UV e espessura pela profundidade real**: a margem e o raso passam a valer em qualquer
   geometria, sem a máscara da CPU, e a absorção vira por canal no fundo, sem o escalar do blend.
3. **SSR** (marcha de 32 passos na cor e profundidade copiadas), com o céu analítico de reserva.
4. **Vista de baixo** (janela de Snell, `DoubleSide`), sombras de nuvem, espuma de contato e consulta de altura na CPU.

**Pendência fora das fases de render:** nó próprio `realisticWater` no `level.json` para o oceano. Nesta versão o
oceano é só código (`new RealisticWater(scene, { … })`), por decisão do dono (01/12/2026): o jogo precisa agora do rio,
que já é dado da cena (`material: { type: 'realisticWater', flow }`), e o oceano do INFERNO só entra depois da ilha.
Pré-requisito do nó: dividir o `SceneBuilder.ts` (1.572 linhas; a regra de 500 linhas obriga a refatorá-lo na mesma
mudança), num PR próprio.

O custo de cada fase é medido no export (validar-performance) e registrado na SPEC dela. Ele não decide se a fase
entra.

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
- Ao ligar o passe de cor e profundidade no host (fase 1 da diretriz), as mesmas funções ganham as entradas de cena; a
  API do `RealisticWater` e do material não muda.
- O `Water`/`CartoonWaterMaterial` não recebem nada disto: a compatibilidade é por separação de módulo.
