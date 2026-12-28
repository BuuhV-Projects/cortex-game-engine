# SPEC-0835 - `maxRenderHeight` no cortex.json: teto de altura do alvo de render do host

**Data:** 2026-12-28
**Status:** implementado
**Relacionado:** ADR-0834 (a escolha), SPEC-0667 (`renderScale`)

## Contexto

O alvo de render do host é `janela × renderScale`. Num monitor 4K isso dá 7680×4320 com a escala padrão, e o jogo
afinado em 1080p fica injogável (ADR-0834).

## Decisão

- `cortex.json` aceita `"maxRenderHeight": <número>`, em pixels. Ausente, zero, negativo ou texto: não declarado.
- No boot, o host resolve a escala nesta ordem:
  1. `CORTEX_RENDER_SCALE` definida: vale ela, limitada a [1, 4]. O teto **não** se aplica.
  2. Senão, `renderScale` do `cortex.json`, ou 2,0.
  3. Com `maxRenderHeight` declarado e a altura da janela conhecida: `escala = min(escala, maxRenderHeight / altura)`.
     A razão desce ao múltiplo de 1/16 mais próximo (2160/1200 = 1,8 vira 1,75): o host mede o alvo em `float` e o
     three em `double`, e só frações exatas em binário dão o mesmo tamanho nos dois lados.
  4. Limites finais: [1, 4].
- A escala resultante vai para `HostGpu::renderScale` (tamanho do offscreen) e para `__cortexPixelRatio`
  (`devicePixelRatio` do JS), como antes.
- O export já copia campos desconhecidos do `cortex.json`: nada muda no `export-game.mjs`.

| Janela | `maxRenderHeight` | Escala pedida | Escala efetiva | Alvo |
|---|---|---|---|---|
| 1920×1080 | ausente | 2,0 | 2,0 | 3840×2160 |
| 3840×2160 | ausente | 2,0 | 2,0 | 7680×4320 |
| 1920×1080 | 2160 | 2,0 | 2,0 | 3840×2160 |
| 2560×1440 | 2160 | 2,0 | 1,5 | 3840×2160 |
| 3840×2160 | 2160 | 2,0 | 1,0 | 3840×2160 |
| 1920×1200 | 2160 | 2,0 | 1,75 | 3360×2100 |
| 5120×2880 | 2160 | 2,0 | 1,0 (piso) | 5120×2880 |
| 3840×2160 | 2160 | `CORTEX_RENDER_SCALE=2` | 2,0 | 7680×4320 |

Uso no jogo:

```json
{ "id": "meu-jogo", "name": "Meu Jogo", "maxRenderHeight": 2160 }
```

## Consequências

- Testes em `native/tests/game_config_test.cpp`: leitura do campo, e a tabela acima em `resolveRenderScale`; sem o
  campo, os resultados da SPEC-0667 não mudam.
- O teto vale para a altura da janela no boot; redimensionar a janela de desenvolvimento não recalcula.
