# SPEC-0791 - Oclusão de ambiente (AO)

**Data:** 2026-11-30
**Status:** em andamento (implementado no navegador e no host nativo, opcional; medição no export do INFERNO pendente)
**Decisão:** ADR-0789

## Decisão

- **Opção:** `new PostFX(..., { ao: { intensity, radius, samples? } })`, desligada sem o campo. `setAO(partial)` ao vivo;
  `intensity` 0 desliga o efeito sem recompilar.
- **Nativo:** `post_ao.{h,cpp}` + WGSL: SSAO/GTAO-lite pela profundidade em meia resolução (normal reconstruída da
  profundidade, amostras num hemisfério em espaço de vista, raio em metros), blur bilateral pela profundidade e
  multiplicação na cor HDR antes da neblina. Não escurece o céu (profundidade = far).
- **Navegador:** `GTAONode` do three (`ao(depth, null, camera)`), `resolutionScale` 0,5, multiplicado na cor HDR na
  mesma posição da cadeia. Paridade aproximada com o host, aceita (ADR-0789).
- Parâmetros: raio (m), intensidade (0–1), amostras (padrão 8 no host).

## Teste

Grafo sem `ao` idêntico; com `ao`, o nó entra antes da neblina. `cortex_host_tests`: núcleo de amostragem, blur
bilateral (peso cai com a diferença de profundidade) e céu sem AO.

## Medição

Custo do pass de AO por origem no `gpu-work`, base e horda 40.

**Pendente** (junto da medição da SPEC-0790, no export do INFERNO). Validação na GPU sem o jogo: ver SPEC-0790, Teste.
