# SPEC-0797 - PostFX sem `bloom` não liga bloom no host nativo

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** ADR-0149 (pós no composite do host)

## Contexto

No navegador, `new PostFX(..., {})` sem o campo `bloom` não tem bloom. No host nativo, o construtor montava a config
do `__cortexBloom` com `options.bloom || {}`, então o campo ausente virava `{}` e a força caía no padrão 0,8 com limiar
0: bloom forte em toda a imagem, só no export. Achado no INFERNO (SPEC-0017 do jogo): a noite saía leitosa e branca
no export e certa no navegador, com ou sem os efeitos de profundidade.

## Decisão

- Sem `bloom` (ou `bloom: false`), a força enviada ao host é 0. `bloom: true` continua com os padrões (força 0,8) e o
  objeto com os valores dados.
- Com força 0, o host já pula a pirâmide quando a cadeia de profundidade está ligada (SPEC-0790); sem a cadeia o
  composite soma o bloom × 0, mesma imagem.
- Ninguém que passava `bloom` muda. teste4 e teste5 passam `bloom` explícito; o Port Hollow não usa `PostFX`.

## Teste

`tests/core/PostFXNativeBloom.test.ts`: sem `bloom` → força 0; `bloom: true` → 0,8; objeto → a força dada.
