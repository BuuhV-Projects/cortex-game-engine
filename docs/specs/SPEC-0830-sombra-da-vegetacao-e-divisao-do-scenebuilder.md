# SPEC-0830 - Vegetação respeita `castShadow`/`receiveShadow`, e o SceneBuilder dividido

**Data:** 2026-12-26
**Status:** aceito
**Depende de:** SPEC-0077 (vegetação instanciada), SPEC-0668 (500 linhas por arquivo)

## Contexto

`castShadow` e `receiveShadow` valem em `model`, `primitive` e `mesh`. No nó `vegetation` eram ignorados em silêncio: o
`makeVegetation` carregava o `.glb` com `castShadow: true`, e o schema nem tinha os campos. Quem marcava a mata do fundo como "sem
sombra" continuava com ela: cena escura e passe de sombra pago à toa. Medido num jogo 2.5D (1080p, host nativo): calar quatro
vegetações do fundo baixou o passe de sombra de 3,8 para 2,8 ms.

`SceneBuilder.ts` tinha 1.572 linhas. Mexer nele obriga a dividi-lo.

## Decisão

### Sombra

- O nó `vegetation` ganha `castShadow` e `receiveShadow`, com o significado dos outros nós. Vale para o `.glb` e para o placeholder.
- Omitidos, nada muda: a vegetação projeta e recebe sombra, como sempre.
- A sombra autorada no Inspector (`data.shadow`) continua vencendo o nó.

### Divisão do SceneBuilder

Só mudança de lugar, sem mudança de lógica:

| Arquivo | Responsabilidade |
|---|---|
| `SceneBuilder.ts` | `buildScene`: a ordem da montagem e o `SceneHandle` |
| `sceneOverlay.ts` | leitores `overlay*` do que o editor gravou |
| `sceneEnvironment.ts` | fundo, névoa, luz e céu |
| `sceneNodes.ts` | cria o objeto de cada nó (`addSceneNode`, `makeVegetation`…) |
| `sceneAttach.ts` | encaixe por socket |
| `sceneEntities.ts` | entidades e física dos nós |

`SceneBuilder.ts` reexporta o que era público: nenhum import muda para o jogo nem para o editor.

## Consequências

- Uma cena que já trazia `castShadow: false` em vegetação passa a perder essa sombra. É o que ela pedia, mas a luz muda: compare
  antes e depois, e tire o campo do nó onde a sombra fazia falta.
- Trocar o modelo no editor (`Vegetation.setSource`) volta à sombra do modelo novo até recarregar a cena.
