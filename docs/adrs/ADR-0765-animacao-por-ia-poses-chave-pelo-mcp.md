# ADR 0765 - Animação por IA: o Claude autora poses-chave pelo MCP

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** SPEC-0766, ADR-0705, ADR-0736

## Contexto

O pedido é criar animações com IA na Cortex, a exemplo do AnimGen da Unreal, para NPC primeiro e depois animal e prop,
com o Claude criando os clipes pelo MCP `cortex`.

O AnimGen (plugin experimental da UE 5.8) não gera clipe a partir de descrição. É um controlador de personagem
aprendido: redes neurais treinadas com a captura de movimento do próprio estúdio (5 a 10 minutos por andar e por
estilo, 4 a 18 horas de treino em GPU, 15 a 20 MB de pesos) que geram a pose quadro a quadro em runtime, no lugar do
blend de clipes. Ele depende de um acervo de mocap que os jogos da Cortex não têm, e não cobre o que foi pedido: dar
movimento a um rig qualquer a partir de uma descrição.

O que a Cortex já tem: clipes sempre dentro do GLB, a cirurgia que acrescenta ou troca um clipe sem tocar em malha e
skin (ADR-0705, `glbAnimations.ts`, puro), o MCP `cortex` (ADR-0736) e o Blender headless que o `inspect_assets` já
usa para dar imagem ao Claude. Não há biblioteca de ML no repositório.

## Alternativas

1. **Controlador neural como o AnimGen.** Exige mocap próprio, pipeline de treino e inferência por personagem por
   quadro (inclusive no host nativo, em Hermes sem JIT). Só serve a locomoção de humanoide. Fora de alcance.
2. **Modelo de texto→movimento rodando local** (família MDM/MoMask). Movimento de humanoide mais natural, mas pede GPU
   e um runtime Python com gigabytes de pesos na máquina do dev, os pesos públicos vêm de bases com licença de pesquisa
   (uso comercial incerto num jogo de Steam), a saída é num esqueleto fixo de humanoide (retarget obrigatório) e não
   serve a animal nem a prop.
3. **O Claude autora o clipe por poses-chave** *(escolhida)*: ele lê o esqueleto do GLB, descreve poses em poucos
   instantes (giro de cada osso em graus), a engine interpola e assa no GLB, e ele vê uma folha de quadros renderizada
   para corrigir. Sem dependência nova, sem GPU, sem treino, e vale para qualquer hierarquia de nós com nome.

## Decisão

A alternativa 3, como três ferramentas do MCP `cortex` que rodam em Node, sem o Studio aberto (SPEC-0766):
`anim_skeleton`, `anim_write_clip` e `anim_preview`.

O giro é dado nos **eixos do modelo na pose de descanso** (X esquerda do modelo, Y cima, Z frente), e não no eixo local do osso:
a orientação local muda de rig para rig, e o eixo do modelo é o que o Claude consegue raciocinar e o que funciona
igual em humanoide, animal e prop. A interpolação é por spline nos ângulos, para o movimento não parar em cada chave.

O clipe assado é um clipe comum do GLB: `SceneAnimator`, o mapa de ações do player, o retarget player→NPC e o export
nativo o usam sem mudança.

## Consequências

- A qualidade é a de animação por poses-chave feita por um modelo de linguagem com retorno visual: boa para gesto,
  ação curta, ciclo simples e movimento de prop; abaixo de mocap em locomoção realista. Quem tem mocap continua
  usando o caminho do auto-rig.
- A fonte das poses não é guardada: o GLB fica só com as amostras. Editar um clipe depois é reescrevê-lo. Guardar a
  fonte ao lado do GLB entra quando houver edição entre sessões.
- Não há IK nem contato com o chão: pé que desliza é corrigido na pose, olhando a folha de quadros.
- Criar o **rig** de um prop ou animal sem esqueleto continua fora: a ferramenta anima os nós que o GLB já tem (um
  prop com peças separadas por nó já anima; malha única sem osso, não). O auto-rig por marcadores segue só para
  humanoide (ADR-0723).
- Um modelo de texto→movimento pode entrar depois como outra fonte das mesmas poses, sem mudar o formato do clipe.
