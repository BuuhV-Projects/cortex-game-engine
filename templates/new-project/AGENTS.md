# Regras deste projeto

Jogo feito com a **cortex-game-engine** (motor 3D em TypeScript, arquitetura
ECS, render Three.js). Este arquivo vale para qualquer agente de IA que trabalhe
aqui.

São seis regras. Todas existem porque, quando quebradas, **o problema não dá
erro** — ele aparece depois, em outro lugar, difícil de rastrear.

## 1. Cena é dado, não código

Autore o level como JSON em `scenes/*.json` (nós `model` / `primitive` /
`light`), carregado com `buildScene(..., { world })`.

Por quê: o editor do Studio (F2) move, edita, remove e adiciona objetos, e
**salva de volta** por cima desse arquivo. Cena cravada em código não pode ser
editada pelo usuário — ele perde o controle do próprio jogo.

Lógica continua em TypeScript. Só escreva cena em código quando houver lógica
de verdade (spawn condicional, geração procedural).

## 2. Física vai nos campos do nó

Declare colisão no próprio nó da cena: `collider` (sólido), `player: true`,
`character`.

Por quê: assim ela aparece na seção **Física** do Inspector e o usuário pode
editar, trocar ou remover. Colisão adicionada só no código
(`entity.addComponent(new Collider2DComponent(...))` solto no `main.ts`) some do
Inspector — o objeto colide e ninguém consegue mudar isso pela interface.

## 3. Assente pela base, nunca por `y` chutado

Use a diretiva `place` (`{ x, y, z, rotY, scale }`): o loader assenta a **base**
do objeto em `y`.

Por quê: o pivô de cada `.glb` é arbitrário — pode estar no centro, nos pés ou
fora do modelo. Chutar `y` é o erro mais comum e mais caro: peça flutuando ou
enterrada no chão. Se precisar da medida real de um modelo, meça o `.glb` antes.

## 4. `id` de nó nunca é sequencial

Nada de `plat0`, `m1`, `m2`, contador ou índice de array. Use
`<prefixo-semântico>-<sufixo base36 de 6 chars>`: `plat-k3f9a2`, `coin-8xz1qq`.

Por quê: o overlay do editor reencontra cada objeto **só pelo id**, sem conferir
url nem tipo. Com ids de contador, inserir ou remover um nó no meio desloca
todos os seguintes — e o editor passa a aplicar a transform de um objeto em
outro, silenciosamente, com o sintoma aparecendo longe da causa.

O prefixo importa: o id é o que aparece na hierarquia do editor, e UUID cru é
ilegível.

**O id é decidido na autoria e nunca recalculado.** Se a cena for gerada por
código que roda a cada load, não chame `randomUUID()` lá dentro — o id mudaria
a cada carregamento e o overlay, que guarda o id de ontem, não casaria com nada.
Ids duplicados dão o mesmo problema: garanta unicidade.

## 5. Importe de `'cortex-game-engine'`, nunca de `'three'`

O Three.js vem embutido na engine e seus tipos são re-exportados. O pacote
`three` **não está** no `node_modules` deste projeto — importar dele quebra o
build.

Assinaturas exatas em `vendor/cortex-game-engine/index.d.ts` e nos `.d.ts` ao
lado. Se a engine não expõe algo de que você precisa, **diga isso na resposta**
em vez de reimplementar por fora sem avisar.

## 6. `dev` pode; `build` é do Studio

Pode rodar o servidor de desenvolvimento (`yarn dev` / `vite`) pra validar o jogo
no navegador. Encerre-o ao terminar: o Play do Studio usa a mesma porta (5174).

Não rode o **build**: `yarn build`, `npm run build`, `vite build`, `tsc -b`,
`tsc -w`.

Por quê: o servidor de dev só serve os arquivos, não escreve nada; o build gera
`dist/` dentro do projeto e suja a árvore e o git — e o build final é
responsabilidade do Studio. Para checar compilação use `tsc --noEmit`, que não
escreve nada. `yarn install` e `yarn add` são permitidos.

## 7. Performance: regras medidas, não opinião

Cada regra veio de uma medida real (jogo de corrida, export nativo). Revise o
que fez contra elas antes de encerrar.

1. **Modelo 3D: o custo é material, não triângulo.** Cada malha com material
   próprio é uma draw call. Peças com o **mesmo acabamento** dividem UM material;
   no máximo **4 materiais** numa peça pequena (roda, item) e **8** num objeto
   grande (carro, prédio). Modelo pesado? Conte materiais por primitiva antes
   de culpar a geometria — unifique material antes de decimar (o orçamento de
   triângulos é a regra 6).
2. **Aquecer DEPOIS de criar.** O `main.ts` monta tudo sob a tela de
   carregamento e chama `game.precompile()` no fim. Crie ANTES dele tudo o que
   o jogo só cria no uso (efeitos, projéteis, variantes): objeto que aparece
   pela primeira vez no meio do jogo compila shader na hora e trava.
3. **Pool, não criação no uso.** Efeitos e projéteis nascem no carregamento e
   voltam a um pool. `InstancedMesh` gera um shader POR OBJETO: um novo criado
   durante o jogo é uma compilação nova.
4. **Um caminho de render a mais é outro aquecimento.** Se o jogo desenha a
   cena num `pass()` próprio (pós-processamento que liga por estado, como um
   borrão de velocidade), force esse caminho e chame `game.precompile()` de novo.
5. **Teto de fps é escolha do jogo:** `game.maxFps`, de preferência um divisor
   do refresh (`game.refreshHz`).
6. **Kit novo: orçamento de triângulos por peça.** Ao receber um `.glb` de kit,
   antes de usar no jogo (os scripts estão em `native/scripts/` do repo da engine):
   1. Meça: `node native/scripts/kit-tris.mjs <kit.glb> 30` lista os triângulos por peça.
   2. Compare com o orçamento do papel da peça: prop pequeno (até 1,5 m) ~2 k;
      prop médio (1,5 a 5 m) ~3 k; veículo ~20 k; prédio ou peça de cidade ~15 k;
      personagem ~10 k.
   3. Kit com peça acima do orçamento:
      `node native/scripts/refine-asset.mjs <kit.glb> --simplify 0.005`.
      A saída vai para `<kit>.refined.glb`, ao lado; o original fica intacto. O
      meshoptimizer simplifica até 0,5% de erro do tamanho da peça, com UV, cor de
      vértice e normal no erro e borda e costuras travadas; nós, nomes e materiais
      ficam iguais. Malha skinada ou com morph target é pulada (vira aviso). Em kit,
      nunca rode o `refine-asset` sem `--simplify`: a paleta e o `join` apagam os
      nomes que o jogo procura.
   4. Confira a peça mais pesada e uma peça plana texturizada (chão, rua) nas duas
      versões (render ou screenshot). Ficou igual? Troque o original pelo
      `.refined.glb`. Ficou diferente? Apague o `.refined.glb` e avise.
   5. Nenhuma peça passa do orçamento? Não rode o passo 3. Quando roda, ele
      simplifica o `.glb` inteiro, inclusive as peças que já cabiam; o erro
      travado segura a aparência delas, que só perdem o que não se vê.

## Ferramentas do Studio (MCP `cortex`)

O Studio registra no Claude Code o MCP `cortex` (ADR-0736 do engine). Use as tools dele em vez de adivinhar:

- **API do engine:** `engine_api_index` antes de codar feature de cena/render/física/input/UI; depois
  `engine_api_section` (receita) e `engine_api_symbol` (assinatura). Sem saber o nome: `engine_api_search`.
- **Arte pronta:** `list_kits` → `list_kit_assets` → `import_kit { kit, only: [...] }` (só o que a cena usa).
- **Medidas:** `measure_glb` (rápido, sem Blender) para proporção em metros; `inspect_assets` para ver
  thumbnails de uma pasta (salvos em `.cortex/asset-thumbs/`).
- **Cena:** `validate_scene` depois de editar `scenes/*.json` — 0 erros antes de qualquer validação visual.
- **Animação nova num `.glb`** (NPC, animal, prop com peças em nós): `anim_skeleton` (nós, posição e eixos) →
  `anim_write_clip` (poses-chave: giro em graus nos eixos do MODELO, relativo ao descanso) → `anim_preview` (folha de
  quadros; olhe e corrija com `overwrite: true`). O clipe gravado é um clipe comum: use no `animation` do nó ou no
  mapa `animations` do player. Se o GLB já tem clipes (o `anim_skeleton` lista), PARTA DE UM: passe `base` (ex.:
  `idle`) e cite só os nós que mudam, com `blend: add` para somar ao movimento do base ou `replace` para pose
  absoluta. Pose escrita do zero sobre o descanso sai dura. Se o movimento que você quer não está no GLB, procure
  num **pacote de animações** do projeto (mocap instalado pelo `cortex.json` em `assets/packages/<id>/`):
  `anim_skeleton { glb: "package:<id>" }` lista os clipes e `anim_write_clip { base: "<clipe>", baseGlb:
  "package:<id>" }` adapta um deles ao esqueleto do personagem. Projeto novo já declara
  `cortex-mixamo-animations` no `cortex.json`; se o pacote não está instalado ou a linha foi tirada, diga ao usuário a
  linha de `"packages"` e que o Studio instala ao abrir o projeto. Um projeto
  também pode ter a própria biblioteca (um `.glb` montado pelo `anim_import_fbx`). Sempre confira com `anim_preview`
  de frente e de lado.
  **Ordem para qualquer animação nova:** (1) `anim_library { query }` em inglês (`wave`, `punch`, `sit talk`) e olhe
  postura e deslocamento na tabela; (2) achou: `anim_write_clip { baseSearch: "<palavras>" }` (ou `base` + `baseGlb`
  com o nome exato) e ajuste por cima com `keys` e `blend: "add"` se precisar; (3) não achou: o mesmo `baseSearch`
  com `keys` cria o movimento pelas poses sobre o `idle` do personagem. Só escreva tudo do zero sobre o descanso
  quando o GLB não tem `idle`.
- **Modelo sem esqueleto que precisa deformar** (NPC, animal, cauda, bandeira, corda): `anim_preview` sem `clip` (ver
  a malha e as medidas de cada vista) → `anim_rig` (um osso por junta: nome, pai e posição em metros; grava
  `<nome>-rigged.glb`) → `anim_preview { skeleton: true }` (conferir as juntas) → `anim_write_clip`. Peça rígida
  (porta, tampa, roda) NÃO leva rig: anime o nó dela. Rigue o GLB de origem, antes do cook.

## Estrutura de pastas

```
components/   só dados (classes extends Component)
systems/      só lógica (classes extends System)
entities/     factories (criam entity + components + mesh)
scenes/       setup de cena/level
assets/       .glb, texturas, sons
utils/        helpers puros
main.ts       bootstrap fino
```

Cada pasta tem um `README.md` curto — leia antes de criar arquivo novo numa que
você ainda não tocou.
