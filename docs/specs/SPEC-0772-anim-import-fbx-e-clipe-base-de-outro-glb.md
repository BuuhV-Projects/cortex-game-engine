# SPEC 0772 - `anim_import_fbx` e clipe base de outro GLB (retarget)

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0771, SPEC-0770, ADR-0769

## Contexto

O ADR-0771 decide que a biblioteca de clipes é um GLB e que o retarget é feito em Node ao gravar. Esta spec define a
ferramenta que monta a biblioteca, o campo novo do `anim_write_clip` e a conta do retarget.

## Decisão

### 1. `anim_import_fbx`

| campo | o que é |
| --- | --- |
| `dir` | pasta com `.fbx`, dentro do projeto; as subpastas entram |
| `out` | `.glb` de saída, dentro do projeto |
| `overwrite` | troca a saída que já existe |

- Cada FBX vira um clipe com o nome do arquivo (sem a extensão). Dois arquivos com o mesmo nome em subpastas
  diferentes: erro, com os dois caminhos.
- O Blender headless importa cada FBX e exporta um GLB temporário só com o esqueleto e a animação, amostrada quadro a
  quadro. O primeiro GLB é a base da biblioteca; os clipes dos outros entram pela cirurgia de animação
  (`replaceAnimations`), casando os nós pelo nome. Arquivo cujo esqueleto não casa é recusado com o nome dele.
- FBX que o Blender não converte (arquivo quebrado, sem esqueleto ou sem animação) é pulado: a biblioteca sai com os
  outros e a resposta lista os pulados com o motivo. Se nenhum arquivo virar clipe, a ferramenta falha.
- A resposta lista os clipes com a duração. O limite é de 400 arquivos por chamada.
- A saída é gravada ao lado e renomeada por cima, como nas outras ferramentas.

### 2. `baseGlb` no `anim_write_clip`

- `baseGlb`: caminho de outro `.glb` do projeto. Com ele, `base` é o nome de um clipe **desse** GLB, e o clipe é
  levado ao esqueleto do GLB de destino antes de virar o clipe base (SPEC-0770). `baseGlb` sem `base` é recusado.
- `baseInPlace`: tira o deslocamento horizontal do quadril (fica o sobe e desce). Para andar e correr que serão
  movidos pelo jogo.
- `keys` passa a poder vir vazio quando há `base`: o clipe novo é o base, sem ajuste.
- A resposta diz quantos ossos casaram e lista os ossos de destino que ficaram sem par.

### 3. A conta do retarget

Para cada instante da origem (30 amostras por segundo):

1. **Pares de ossos**: pelo nome, sem diferenciar maiúsculas, sem o prefixo `mixamorig` e sem pontuação. Só juntas
   do skin de destino (ou todos os nós com nome, se não há skin).
2. **Alinhamento** `A` de cada par: o menor giro que leva a direção do osso de destino no descanso à direção do osso
   de origem no descanso, no espaço do modelo. Só os ossos longos de braço e perna têm alinhamento próprio (nome que
   termina em `arm` ou `leg`: Arm, ForeArm, UpLeg, Leg), e as falanges dos dedos (SPEC-0800); os outros herdam o do pai, e a raiz não tem. Na coluna, no
   pescoço e no pé a direção muda de um rig para outro por onde a junta foi posta, e alinhar ali inclina o corpo. A direção de um osso é a do primeiro filho que tem par; osso sem filho
   com par herda o alinhamento do pai.
3. **Giro de mundo do destino**: `W_dst(t) = W_org(t) · W_org_descanso⁻¹ · A · W_dst_descanso`. No descanso da origem
   o osso de destino aponta como o de origem; daí em diante acompanha o giro dela.
4. **Giro local**: `local(t) = W_pai(t)⁻¹ · W_dst(t)`, com o mundo do pai já posado (osso sem par segue o pai com o
   giro de descanso).
5. **Quadril** (o osso com par mais perto da raiz): o deslocamento da origem em relação ao descanso, no espaço do
   modelo, multiplicado pela razão entre as alturas dos dois quadris, e levado ao espaço do pai de destino. Os outros
   ossos não recebem posição: as proporções do destino ficam.
6. **Osso auxiliar**: junta de destino sem par, na mesma posição de um irmão com par (os `ElbowHelper` e `KneeHelper`
   dos NPCs do Port Hollow), recebe metade do giro local desse irmão.

## Consequências

- O retarget não corrige contato: pé que desliza ou mão que atravessa o corpo por diferença de proporção ficam. O
  ajuste é por poses (`blend: add`) em cima.
- Os dedos só se movem se os dois esqueletos tiverem ossos de dedo com o mesmo nome.
- Clipe com deslocamento do quadril anda de verdade no GLB; sem `baseInPlace` o jogo precisa tratar o deslocamento.
- O `anim_import_fbx` depende do Blender; o retarget não.
