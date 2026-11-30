# SPEC-0799 - Nó `dynamic` fica fora da fusão estática

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0120 (fusão estática no host nativo) e SPEC-0316 (`userData.cortexDynamic`)

## Contexto

No host nativo o `buildScene` funde a geometria estática da cena em poucas malhas por material (SPEC-0120), e os
objetos fundidos saem da cena, com o nome junto. O jogo que procura um nó pelo id depois do build não acha mais, e
isso só acontece no export: no navegador a fusão fica desligada. No INFERNO (30/11) o export parava no boot com "nó
estrada-p7d2mw não está na cena", e as paredes do tiro (ponte, blocos, destroços) e as folhas do portão que abre
também seriam fundidas.

O marcador que a fusão respeita é o `userData.cortexDynamic` (SPEC-0316), mas ele só vale para objeto criado em
código. Um nó do `level.json` não tinha como pedir para ficar de fora, e a fusão roda dentro do `buildScene`, antes de
o jogo receber os objetos.

## Decisão

- Campo opcional **`dynamic: boolean`** em todos os nós (`baseFields`, `src/scene/sceneFieldSchemas.ts`). Com `true`,
  o objeto do nó e a subárvore dele ficam fora da fusão estática e continuam na cena, com o nome do id.
- A checagem fica na classificação da fusão (`hasExclusionFlag`, `src/scene/staticClassification.ts`): além das flags
  de `userData`, um objeto cujo `userData.cortexNodeDef.dynamic` é `true` (o `buildScene` já guarda a definição do nó
  ali) conta como dinâmico, nele ou num ancestral. O `SceneBuilder` não muda.
- Sem o campo, nada muda: a fusão funde como antes.
- O jogo pode marcar no próprio `level.json` ou nas definições que passa ao `buildScene` (gerador de cena, ou código
  que marca os ids que ele procura).

## Teste

`tests/scene/StaticMerge.test.ts`: um nó com `cortexNodeDef.dynamic` fica fora da fusão, com a subárvore, e o resto do
cenário do mesmo material continua fundindo.
