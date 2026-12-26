# SPEC-0827 - A lista nativa é desenhada mesmo sem nenhum item do three

**Data:** 2026-12-25
**Status:** aceito

## Contexto

O `RenderServer` emite os objetos do renderer nativo pegando carona em `_renderObjects`/`_renderTransparents` do three, e
o que sobrar em `finishRender`. O three só chama as duas primeiras com lista não vazia. Numa cena em que o renderer
nativo aceita **todos** os objetos e o fundo é uma cor, nenhuma é chamada, e o `finishRender` desistia porque a cena, a
câmera e as luzes vinham da última chamada delas. Resultado no export: só o fundo e a interface, sem erro no log
(`taken` alto, `recipes=0`, `emissions=0`).

Apareceu na blocagem do jogo Caminho de Casa. Jogos com skybox, partícula ou material recusado sempre têm um item do
three e escapavam.

## Decisão

- `beginProjection` guarda a cena e a câmera da projeção; as luzes são as da `RenderList` dela.
- O `finishRender` usa esses valores, e não os da última chamada do three, que podiam ser de outro quadro.
- Nada muda com pelo menos um item do three: a emissão continua nos mesmos pontos.

## Teste

Vitest: projeção só com objetos nativos (opaco e transparente) e listas vazias do three; `finishRender` emite todos, com
a cena, a câmera e as luzes da projeção. Export do Caminho de Casa: a cena aparece com `nativeRenderer`.
