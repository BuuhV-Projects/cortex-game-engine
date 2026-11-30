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

## Correção: faixas no chão plano (30/11)

No export do INFERNO a estrada longe ganhava faixas escuras horizontais só com o AO ligado (o navegador usa o GTAO do
three e não tinha o defeito). Duas causas no WGSL do host:

- **Normal reconstruída por diferença de um lado só.** Em ângulo rasante a profundidade quantizada entorta a normal
  linha a linha. Agora, em cada eixo, vale o vizinho de **menor** diferença de profundidade (o mesmo critério de quem
  reconstrói normal pela profundidade sem G-buffer).
- **Viés fixo** (2,5% do raio). O erro da profundidade cresce com a distância, e longe o próprio chão passava do viés.
  Agora o viés é `AO_BIAS · raio + AO_DEPTH_BIAS · |z|`, com `AO_DEPTH_BIAS = 0,002` (2 mm por metro).
- **Faixa perto da câmera e listras em 1080p** (SPEC-0802): a normal tinha um limiar fixo que falhava a menos de
  ~4,6 m, o pixel de meia resolução lia a profundidade no canto de 4 texels, e amostras fora da tela contavam como
  ocultas. Agora a normal não tem limiar, o centro e os vizinhos são lidos por texel inteiro e a amostra fora da tela
  é ignorada.

## Teste

Grafo sem `ao` idêntico; com `ao`, o nó entra antes da neblina. `cortex_host_tests`: núcleo de amostragem, blur
bilateral (peso cai com a diferença de profundidade), céu sem AO, viés pela distância e normal pelo vizinho de menor
diferença.

## Medição

Custo do pass de AO por origem no `gpu-work`, base e horda 40.

**Pendente** (junto da medição da SPEC-0790, no export do INFERNO). Validação na GPU sem o jogo: ver SPEC-0790, Teste.
