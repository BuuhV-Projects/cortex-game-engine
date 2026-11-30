# ADR-0789 - Pós atmosférico (AO, neblina de altura, raios de sol) no composite do host

**Data:** 2026-11-30
**Status:** aceito

## Contexto

Um jogo (INFERNO: EXIT RUN) pede, no navegador e no export nativo, oclusão de ambiente, neblina com volume e raios de
sol/lua, além do bloom. No export com `nativeRenderer: true`, o renderer próprio não tem passe de pós: o quadro sai numa
RenderTarget HDR (RGBA16F + depth) e todo o pós acontece no composite do host (`native/src/webgpu/supersample.cpp`,
`blitToSwapchain`), com o bloom HDR em C++ (`bloom.cpp`, ADR-0147/0149) já pronto. O host recebe só a COR da cena
(`__cortexSceneHdr`); não há profundidade nem parâmetros por quadro. No navegador, o `PostFX` monta um `RenderPipeline`
TSL e o three 0.184 traz `GTAONode`, `GodraysNode`, `radialBlur` e `exponentialHeightFogFactor`.

Alternativas por efeito:

1. **Onde roda o pós no nativo:** (a) no forward, por material (variante WGSL por modelo); (b) em passes de tela cheia
   no composite do host, a partir da profundidade da cena.
2. **Neblina:** (a) froxel volumétrico (grade 3D + raymarch da luz); (b) neblina de altura analítica com dispersão
   direcional do sol (in-scattering), pela profundidade.
3. **AO:** (a) GTAO completo com normais (MRT); (b) SSAO/GTAO-lite só pela profundidade, em meia resolução, com blur
   bilateral.
4. **Raios de sol:** (a) `GodraysNode` (raymarch no shadow map); (b) desfoque radial em tela a partir da máscara do céu
   em volta do sol/lua (GPU Gems 3).

## Decisão

- **1b:** os efeitos de tela cheia rodam no composite do host, numa cadeia própria (`post_chain`), alimentada por um
  **canal de profundidade e parâmetros por quadro** (`__cortexSceneHdr(cor, profundidade, params)`). Um lugar só serve
  terreno, vegetação, modelos e instâncias, sem tocar no WGSL de nenhum material. A profundidade só é criada e enviada
  com algum efeito que precise dela ligado.
- **2b:** neblina de altura analítica (exponencial na altura, integrada no raio da câmera) com um lóbulo de dispersão
  na direção do sol/lua. É o "volume" que cabe no orçamento do PS3 alvo; froxel fica descartado pelo custo.
- **3b:** SSAO pela profundidade em meia resolução + blur bilateral, no host. No navegador, o `GTAONode` do three
  (paridade aproximada, aceita) com `resolutionScale` 0,5 e sem MRT.
- **4b:** raios por desfoque radial a partir de uma máscara (céu × disco do astro), com o centro do astro projetado em
  JS e a intensidade apagando quando ele sai da tela. Não depende do shadow map (o `GodraysNode` conflitaria com o CSM).
- **Bloom:** reaproveita o bloom HDR do host; a pirâmide só roda com força > 0.
- Ordem na fase HDR: cena → × AO → neblina → + raios → + bloom → exposição + ACES → vinheta → água → UI.
- **Desligado por padrão.** Sem opção, o grafo do navegador e os passes do host são os de antes (provado por teste).

## Consequências

- Uma via nova JS → host (profundidade + `Float32Array` de parâmetros por quadro), testada no `cortex_host_tests`.
- Cada efeito tem pass e `PassOrigin` próprios na medição de GPU.
- A neblina linear por material (`scene.fog`) continua como está; a de altura é outra camada, opcional.
- Sem MRT de normais: AO pela profundidade é menos preciso em bordas finas (folhagem).
