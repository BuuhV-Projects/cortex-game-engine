# SPEC-0790 - Canal de profundidade e cadeia de pós no host (e bloom sob demanda)

**Data:** 2026-11-30
**Status:** em andamento (implementado no navegador e no host nativo, opcional; medição no export do INFERNO pendente)
**Decisão:** ADR-0789

## Contexto

O composite do host (`supersample.cpp`, `blitToSwapchain`) recebe só a cor HDR da cena (`__cortexSceneHdr`). AO,
neblina de altura e raios de sol (SPEC-0791/0792/0793) precisam da profundidade e de parâmetros por quadro (matrizes,
câmera, sol na tela). O bloom HDR em C++ já existe, mas roda a pirâmide mesmo com força 0 (modo "só ACES").

## Decisão

- **RT HDR com profundidade sob demanda:** a criação da RenderTarget HDR sai do `Renderer.ts` (484 linhas) para um
  módulo próprio. Ela só ganha `depthTexture` (Depth32Float, amostrável) quando algum efeito que precisa de
  profundidade está ligado.
- **Canal:** `__cortexSceneHdr(cor, profundidade?, params?: Float32Array)`. `params` (84 floats, blocos vec4) carrega:
  `invProjection`, `cameraWorld`, `near`, `far`, o fator do astro na tela, a direção do sol/lua no mundo e a UV dele na
  tela, os blocos de cada efeito (AO, neblina, raios) e, no fim, a `projection` (o AO projeta as amostras de volta na
  tela). A posição da câmera sai da coluna 3 de `cameraWorld`. Layout fixo em `src/core/postfx/postParams.ts`
  (`POST_PARAMS`) e no `post_params.h` puro (molde do `underwater_params`), testado no `cortex_host_tests`. Sem
  profundidade nem params, o host faz exatamente o de hoje (o composite usa o mesmo WGSL, provado por hash).
- **Cadeia no host:** `post_chain.{h,cpp}` orquestra os passes de pós antes do composite, tirando essa lógica do
  `supersample.cpp`. Ordem: cena → AO → neblina → raios → bloom → exposição + ACES → vinheta → água → UI. Cada pass
  novo com `PassOrigin` própria no `pass_timing`.
- **Bloom sob demanda, só com a cadeia ligada (opt-in estrito):** com força 0 **e** profundidade + params presentes,
  a pirâmide não roda (o composite soma a 1×1 vazia × 0, mesma imagem). Sem a cadeia ela roda como antes, mesmo com
  força 0: o tone-only do `outdoorLighting` (SPEC-0645) e o Port Hollow mantêm a origem `b` no `gpu-work` e o mesmo
  comportamento com NaN na cena (NaN × 0 contamina o bloom, como antes).
- **Alvos liberados:** os alvos em meia resolução do AO e dos raios saem quando o efeito sai da config (não quando só o
  astro sai da tela) e quando o pós HDR é desligado (`__cortexBloom(null)`); voltam no quadro em que o efeito religar.
- **Exposição por quadro:** `PostFX.setExposure(v)` (navegador: `toneMappingExposure`; nativo: reenvia a config do
  `__cortexBloom` com a exposição nova, só quando o valor muda). A exposição **não** vai nos `params`: assim ela vale
  também sem efeito de profundidade (sem `params`), e o host tem uma fonte só para ela.
- **Composite com a cadeia derivado do de antes:** `post_shaders.cpp` monta a variante com a cadeia a partir do
  `kHdrBlitShader` intocado, trocando uma única linha (a soma cena + bloom passa por `postScene`). ACES, vinheta, água
  e UI ficam iguais nos dois; o pipeline/layout do composite HDR saiu do `supersample.cpp` para `hdr_composite.cpp`.
- **Navegador:** o `PostFX` mantém a fachada; cada efeito novo num módulo em `src/core/postfx/`, com o `PostFX.ts`
  abaixo de 500 linhas. O depth vem do `scenePass.getTextureNode('depth')`.

## Teste

- Vitest: sem efeito de profundidade, a RT HDR não tem `depthTexture` e o host recebe a mesma chamada de antes; com
  efeito, recebe profundidade e `params` no layout esperado. Grafo do `PostFX` sem opção idêntico: a sequência de
  chamadas TSL gravada com o `PostFX.ts` da base 535f361f é valor fixo no teste (com e sem água).
- `cortex_host_tests`: leitura do layout de `post_params`, plano da cadeia (quais passes rodam com cada combinação),
  bloom pulado com força 0 só com a cadeia ligada e hash do WGSL do composite sem a cadeia.
- Validação na GPU (harness fora do repo, 30/11/2026, wgpu-native/D3D12, RX 6600): `runPostChain` +
  `prepareHdrComposite` reais sobre RT RGBA16Float com Depth32Float explícito. Zero erro de validação do wgpu (naga
  compila os quatro módulos, pipelines e bind groups válidos); cadeia com blocos zerados = mesmo byte do composite sem
  ela; neblina e raios mudam o pixel; AO numa parede plana com projeção perspectiva não escurece; desligar e religar
  recria os alvos sem erro. O `cortex_host_tests` continua puro (TDR-0004), por isso o harness não entrou no repo.

## Medição

Export do INFERNO (base e horda 40): fps p50, quadro p50/p95 e `gpu-work` por origem, com e sem cada efeito.
**Pendente:** exige ligar os efeitos no jogo (repositório do INFERNO), fora desta mudança. Na mesma rodada, conferir
com o renderer nativo ativo que a cena segue desenhada na RT com Depth32Float (a RT com `depthTexture` é outro render
context no three, então os pipelines e as receitas do passe principal nascem com o formato novo).
