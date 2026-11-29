# SPEC 0764 - Ferramentas de animação por poses-chave no MCP `cortex`

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0763, ADR-0705, SPEC-0737

## Contexto

O ADR-0763 decide que a animação por IA é o Claude autorando poses-chave pelo MCP. Esta spec define as três
ferramentas, o formato das poses e como elas viram um clipe do GLB.

## Decisão

As três são de escopo `project`, rodam em Node no servidor MCP (sem o Studio aberto) e recusam caminho fora do
projeto. Código em `mcp/anim/` e `mcp/tools/anim.ts`.

### 1. `anim_skeleton { glb, all? }`

Lê o GLB e devolve:

- os nós animáveis: as juntas dos skins; sem skin (prop), todos os nós com nome; `all: true` lista todos sempre;
- para cada nó: nome (o que o three usa, `sanitizeNodeName`), pai, posição na pose de descanso em metros no espaço do
  modelo, e para onde apontam os eixos locais X, Y e Z do nó no espaço do modelo;
- os clipes que o GLB já tem, com duração e número de canais.

Espaço do modelo: o do glTF, X esquerda do modelo, Y cima, Z frente do modelo.

### 2. `anim_write_clip { glb, name, duration, keys, loop?, ease?, fps?, overwrite? }`

Assa as poses num clipe e o grava no GLB pela cirurgia do ADR-0705 (malha, skin e os outros clipes ficam como estão).

`keys` é uma lista de poses, cada uma `{ t, bones: { <nó>: { rot?, pos?, scale? } } }`:

| campo | unidade | significado |
| --- | --- | --- |
| `t` | s | instante da pose, de 0 a `duration` |
| `rot` | graus, `[x, y, z]` | giro somado à pose de descanso, em torno dos eixos **do modelo** (Euler XYZ). `[0,0,0]` é o descanso |
| `pos` | m, `[x, y, z]` | deslocamento somado à posição de descanso, nos eixos do modelo |
| `scale` | fator, `[x, y, z]` | multiplica a escala de descanso, nos eixos locais do nó |

Regras:

- Cada propriedade de cada nó é uma faixa própria, feita só das poses que a citam. Nó não citado em nenhuma pose não
  ganha canal (fica como o runtime o deixar).
- Antes da primeira chave e depois da última, a faixa segura o valor da ponta.
- `loop: true` fecha o ciclo: o valor em `duration` é o de `t = 0` e a spline dá a volta, sem tranco na emenda.
- `ease`: `smooth` (padrão; spline de Catmull-Rom nos componentes, passa pelas chaves sem parar nelas) ou `linear`.
  Para segurar uma pose, repita a chave.
- O clipe é amostrado a `fps` (padrão 30, de 1 a 60) e gravado com interpolação `LINEAR`.
- Conta do giro: com `W` o giro de mundo do nó no descanso e `D` o giro pedido, o local gravado é
  `descanso · W⁻¹ · D · W`. O deslocamento é levado ao espaço do pai pela inversa da matriz de mundo dele: vale
  com o `Armature` em 0,01 do Mixamo e com escala desigual nos ancestrais. Ancestral com escala zero: erro.
- Nome de nó repetido no GLB (a malha com o nome do osso, comum em kits de terceiros): vale a junta, se for uma só;
  senão, erro. Para isso o canal assado (`BakedChannel`) leva o índice do nó, que vence o nome no `replaceAnimations`;
  quem grava só pelo nome continua recusando nó homônimo (ADR-0705).
- Já existe um clipe com esse nome e `overwrite` não é `true`: erro, sem gravar. Nó que não existe: erro com os nomes
  que existem.
- Limites: `duration` até 60 s, até 240 poses.
- A gravação é num arquivo temporário ao lado, renomeado por cima do GLB; se falhar, o temporário é apagado.

### 3. `anim_preview { glb, clip, frames?, views?, size?, file? }`

Renderiza o clipe no Blender headless e devolve uma folha de quadros (PNG): uma linha por vista (`front`, `side`,
`back`, `top`; padrão `front` e `side`) e uma coluna por instante (`frames`, padrão 6, de 2 a 12, espalhados do
início ao fim). Câmera ortográfica fixa, enquadrada na caixa do modelo com folga, para o deslocamento aparecer.

- O Blender recebe uma cópia temporária do GLB só com o clipe pedido (o JSON com uma animação; o BIN é o mesmo), para
  não depender de como o importador nomeia as ações.
- Grava em `file` (padrão `.cortex/anim/<clipe>-<carimbo>.png`; o destino é sobrescrito, então precisa terminar em
  `.png` e ficar dentro do projeto; fora de `.cortex/` um arquivo que já existe não é trocado, porque pode ser textura
  do jogo; as recusas vêm antes de chamar o Blender) e devolve o caminho, os instantes de cada coluna e a
  imagem.
- Requer Blender (o mesmo localizador do `inspect_assets`).

### Fluxo esperado

`anim_skeleton` (conhecer os nós e os eixos) → `anim_write_clip` → `anim_preview` → corrigir e regravar com
`overwrite: true` até a folha mostrar o movimento pedido. O clipe pronto é usado como qualquer outro: `animation` do
nó, mapa `animations` do player, `SceneAnimator.play`.

## Consequências

- O MCP passa de 19 para 22 ferramentas.
- `measureGlb.ts` exporta a conta de matriz do nó e `renderThumbnails.ts` exporta o `runBlender`, para reuso.
- Sem IK, sem contato com o chão e sem guardar a fonte das poses (ADR-0763).

Testes: `tests/mcp/animKeyposes.test.ts` (giro nos eixos do modelo, spline, ciclo, escala do pai) e
`tests/mcp/animTools.test.ts` (ler o esqueleto, gravar e reler o clipe, recusas, a cópia de um clipe só).
