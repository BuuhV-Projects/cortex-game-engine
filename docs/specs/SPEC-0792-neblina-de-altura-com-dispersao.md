# SPEC-0792 - Neblina de altura com dispersão do sol e da lua

**Data:** 2026-11-30
**Status:** em andamento (implementado no navegador e no host nativo, opcional; medição no export do INFERNO pendente)
**Decisão:** ADR-0789

## Decisão

- **Opção:** `new PostFX(..., { heightFog: { color, density, baseHeight, falloff, scatterColor?, scatter?, maxOpacity?, source? } })`,
  desligada sem o campo; `setHeightFog(partial)` ao vivo (o sistema de horário muda cor e densidade). `source` é a luz
  direcional da dispersão; sem ela vale a `source` dos raios (`sunShafts`), e sem nenhuma a neblina fica só na `color`.
- **Cálculo (igual nos dois alvos):** reconstrói a posição de mundo pela profundidade; integra a densidade
  exponencial na altura (`density · e^{-falloff·(y − baseHeight)}`) ao longo do raio câmera → ponto (fórmula analítica
  da neblina exponencial de altura); opacidade `1 − e^{−integral}` limitada por `maxOpacity`. A cor mistura `color` com
  `scatterColor` por um lóbulo Henyey-Greenstein na direção do sol/lua (`scatter` = g), dando o "volume" contra a luz.
  O céu (profundidade = far) recebe a neblina pela distância `far` com a mesma conta, para o horizonte casar.
- **Nativo:** no composite do host, antes dos raios e do bloom, sem pass extra (ramo uniforme zerado quando desligada).
- **Navegador:** módulo TSL em `src/core/postfx/` aplicando a mesma fórmula sobre o depth do `scenePass`.
- Convive com a `scene.fog` linear (que continua por material); o jogo escolhe uma ou soma as duas.

## Teste

Função pura da fórmula (JS) com casos: densidade 0 → opacidade 0; ponto abaixo da base → mais denso; raio horizontal
na base → igual à exponencial simples; lóbulo maior olhando para o sol. O WGSL do host é testado no
`cortex_host_tests` com os mesmos casos (paridade de fórmula).

## Medição

Custo zero de pass (dentro do composite); conferir o `gpu-work` do composite com e sem.

**Pendente** (junto da medição da SPEC-0790, no export do INFERNO). Validação na GPU sem o jogo: ver SPEC-0790, Teste.
