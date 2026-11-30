# SPEC-0790 - Canal de profundidade e cadeia de pós no host (e bloom sob demanda)

**Data:** 2026-11-30
**Status:** proposto
**Decisão:** ADR-0789

## Contexto

O composite do host (`supersample.cpp`, `blitToSwapchain`) recebe só a cor HDR da cena (`__cortexSceneHdr`). AO,
neblina de altura e raios de sol (SPEC-0791/0792/0793) precisam da profundidade e de parâmetros por quadro (matrizes,
câmera, sol na tela). O bloom HDR em C++ já existe, mas roda a pirâmide mesmo com força 0 (modo "só ACES").

## Decisão

- **RT HDR com profundidade sob demanda:** a criação da RenderTarget HDR sai do `Renderer.ts` (484 linhas) para um
  módulo próprio. Ela só ganha `depthTexture` (Depth32Float, amostrável) quando algum efeito que precisa de
  profundidade está ligado.
- **Canal:** `__cortexSceneHdr(cor, profundidade?, params?: Float32Array)`. `params` carrega: `invProjection`,
  `invView` (ou `cameraWorld`), `near`, `far`, posição da câmera, direção do sol/lua no mundo e na tela (uv +
  visível), exposição e os blocos de cada efeito. Layout fixo documentado num `post_params.h` puro (molde do
  `underwater_params`), testado no `cortex_host_tests`. Sem profundidade nem params, o host faz exatamente o de hoje.
- **Cadeia no host:** `post_chain.{h,cpp}` orquestra os passes de pós antes do composite, tirando essa lógica do
  `supersample.cpp`. Ordem: cena → AO → neblina → raios → bloom → exposição + ACES → vinheta → água → UI. Cada pass
  novo com `PassOrigin` própria no `pass_timing`.
- **Bloom sob demanda:** a pirâmide só roda com `strength > 0`; com força 0 o composite fica byte a byte igual sem ela.
- **Exposição por quadro:** `PostFX.setExposure(v)` (navegador: `toneMappingExposure`; nativo: vai nos `params`).
- **Navegador:** o `PostFX` mantém a fachada; cada efeito novo num módulo em `src/core/postfx/`, com o `PostFX.ts`
  abaixo de 500 linhas. O depth vem do `scenePass.getTextureNode('depth')`.

## Teste

- Vitest: sem efeito de profundidade, a RT HDR não tem `depthTexture` e o host recebe a mesma chamada de antes; com
  efeito, recebe profundidade e `params` no layout esperado. Grafo do `PostFX` sem opção idêntico (ordem dos nós por
  `invocationCallOrder`, como `UnderwaterPass.test.ts`).
- `cortex_host_tests`: leitura do layout de `post_params`, plano da cadeia (quais passes rodam com cada combinação) e
  bloom pulado com força 0.

## Medição

Export do INFERNO (base e horda 40): fps p50, quadro p50/p95 e `gpu-work` por origem, com e sem cada efeito.
