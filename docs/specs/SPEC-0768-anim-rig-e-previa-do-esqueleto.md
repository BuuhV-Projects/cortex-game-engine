# SPEC 0768 - `anim_rig` e a prévia do esqueleto no MCP `cortex`

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0767, SPEC-0766, ADR-0765

## Contexto

O ADR-0767 decide que o rig de uma malha sem esqueleto é feito pelo MCP com as juntas dadas pelo Claude. Esta spec
define a ferramenta, o que muda na prévia e a conta dos pesos.

## Decisão

### 1. `anim_preview` sem clipe, com medida e com esqueleto

- `clip` passa a ser opcional. Sem ele, a folha tem uma coluna: a pose de descanso (as animações saem da cópia que
  vai para o Blender).
- O texto da resposta traz, para cada vista, o que a imagem enquadra em metros no espaço do modelo: o eixo
  horizontal e o vertical, com o valor em cada borda. Com isso um ponto da imagem vira coordenada.

  | vista | horizontal (esquerda → direita) | vertical (baixo → cima) |
  | --- | --- | --- |
  | `front` | X crescente | Y crescente |
  | `back` | X decrescente | Y crescente |
  | `side` | Z decrescente (a frente do modelo à esquerda) | Y crescente |
  | `top` | X crescente | Z decrescente (a frente do modelo embaixo) |

- O enquadramento ignora a malha de exibição dos ossos que o importador do Blender cria (uma esfera de 1 m) e o que
  está fora do render.
- A câmera de cada vista tem o giro declarado (não derivado do vetor), para a medida informada bater com a imagem.
- A cópia que vai para o Blender fica numa pasta temporária; a imagem externa do GLB (URI relativa) passa a apontar
  para o arquivo de verdade, senão a prévia sairia sem textura.
- `skeleton: true` desenha cada osso como um octaedro vermelho da cabeça à cauda, com a malha translúcida, na pose de
  cada quadro. O glTF não guarda a cauda do osso: a do osso sem filho é a que o importador do Blender estima, então
  ele aparece mais curto que o descrito no `anim_rig`. As juntas (as cabeças) estão no lugar exato.

### 2. `anim_rig { glb, bones, out?, overwrite? }`

Cria o esqueleto e o skin de um GLB que não tem.

`bones` é a lista de ossos, cada um `{ name, parent?, head, tail? }`:

| campo | significado |
| --- | --- |
| `name` | nome do osso, único |
| `parent` | nome do osso pai; sem ele, é raiz |
| `head` | onde o osso começa (a junta), `[x, y, z]` em metros no espaço do modelo |
| `tail` | onde termina; sem ele, a cabeça do filho (a média, com mais de um); osso sem filho continua a direção do pai com metade do comprimento dele; raiz sem filho sobe 10 cm |

Regras:

- De 1 a 128 ossos. Recusa: nome repetido, pai que não existe, ciclo, osso de comprimento zero.
- O GLB não pode ter skin (já tem esqueleto: use `anim_write_clip`) e precisa ter malha.
- Saída: `out`, ou `<nome>-rigged.glb` ao lado do original. Precisa terminar em `.glb` e ficar dentro do projeto. Um
  arquivo que já existe só é trocado com `overwrite` (inclusive o próprio original).
- No Blender: importa, solta as malhas dos pais mantendo a pose e aplica a transformação (a malha fica no espaço do
  modelo), apaga os vazios e cria o `Armature` com os ossos.
- O bone heat (`ARMATURE_AUTO`) roda numa **cópia soldada** de cada malha (vértices a menos de 1e-5 do tamanho dela
  viram um). No glTF os vértices vêm duplicados por face (normal chapada, costura de UV): a malha fica em ilhas
  soltas e o heat não acha solução (medido no peixe do kit survival: 0 de 593 vértices; soldando, 118 de 118). Os
  pesos voltam para cada vértice original pelo vértice soldado mais próximo; a malha exportada não é soldada.
- Limpeza dos pesos, por vértice: sem peso do heat, recebe dos dois ossos mais próximos (distância ao segmento do
  osso, peso `1/d⁴`); ficam as 4 maiores influências acima de 0,01, normalizadas para somar 1.
- Exporta GLB com skin, sem animação, Y para cima.
- O Blender grava num temporário ao lado do destino, renomeado por cima no fim; em falha, o temporário é apagado.
- Resposta: ossos, malhas, vértices, quantos vértices caíram na queda por distância e o caminho do GLB.

### Fluxo esperado

`anim_preview` (sem clipe: ver a malha e as medidas) → `anim_rig` → `anim_preview { skeleton: true }` (conferir as
juntas; corrigir e rigar de novo com `overwrite`) → `anim_write_clip` → `anim_preview { clip }`.

## Consequências

- O MCP passa de 22 para 23 ferramentas.
- A validação e os padrões da cauda dos ossos ficam em `mcp/anim/rigBones.ts` (puro, testado); o script do Blender em
  `mcp/anim/rigScript.ts`.
- Sem faixas de dobra, sem espelhamento automático de lado e sem peso pintado à mão (ADR-0767).
- O `runBlender` passa `--python-exit-code 1`, e ele também serve às miniaturas do `inspect_assets`: uma exceção fora
  do `try` de cada asset, que antes terminava em "não gerou manifest.json", agora volta com o traceback. O script das
  miniaturas já isola cada asset num `try`, e o fluxo foi rodado no Blender 5.1 com a mudança, com todas as
  miniaturas geradas.

Testes: `tests/mcp/animRig.test.ts` (padrões da cauda, recusas dos ossos e da ferramenta, GLB sem animação para a
prévia de descanso, a medida de cada vista).
