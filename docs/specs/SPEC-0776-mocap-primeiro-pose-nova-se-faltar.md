# SPEC 0776 - Mocap primeiro, pose nova se faltar: `anim_library` e `baseSearch`

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0774, SPEC-0775, ADR-0769, SPEC-0770, SPEC-0772

## Contexto

A biblioteca de mocap é um pacote instalado no projeto, com catálogo (SPEC-0775), mas para usá-la o Claude precisava listar os 95 clipes
pelo `anim_skeleton`, escolher pelo nome e passar `base` e `baseGlb`. E quando nenhum clipe servia, não havia caminho
indicado: a animação voltava a ser escrita do zero. O pedido do usuário: criar a animação em cima de um mocap e, se o
mocap não for suficiente, criar algo novo.

## Decisão

### 1. `anim_library`: procurar na biblioteca

| campo | o que é |
| --- | --- |
| `query` | palavras do movimento, em inglês (os nomes vêm do Mixamo): `wave`, `rifle reload`, `sit talk` |
| `type` | só um tipo do catálogo (`Gestos`, `BrigaAtaque`…) |
| `posture` | `standing`, `low` (sentado ou agachado) ou `ground` (no chão) |
| `library` | `package:<id>` (pacote de animações instalado, SPEC-0775) ou um `.glb` do projeto. Padrão: a primeira biblioteca de pacote de animações instalada |
| `limit` | quantos resultados. Padrão 12 |

- Lê o catálogo `.json` ao lado do GLB. Sem catálogo, lista os clipes do GLB só com nome e duração.
- A postura sai do `hipsMin`: a partir de 0,72 é `standing` (correr abaixa o quadril para uns 0,8; sentado fica por volta de 0,6); de 0,4 a 0,72 é `low`; abaixo é `ground`.
- **Casamento:** a busca e os nomes são quebrados em palavras, sem caixa. Duas palavras casam quando têm a mesma
  raiz: tira-se `ing`, `ed`, `es`, `e` ou `s` do fim e a consoante dobrada que sobra (`wave` casa `Waving`, `hit` casa
  `Hitting`, `punch` casa `Punches`); raiz com menos de três letras não vale: tenta-se o sufixo menor seguinte (`dies` perde só o `s` e casa `die`) e, sem nenhum que sirva, a palavra fica inteira. Só o começo
  igual não casa: `run` não acha `runway`, nem `head` acha `Headbutt`. O tipo do clipe também conta como palavra.
- **Ordem:** primeiro os que casam todas as palavras; depois mais palavras casadas; depois a postura pedida (ou em pé,
  se a busca não fala de postura); depois o nome com menos palavras sobrando.
- A resposta é uma tabela com nome, tipo, duração, postura e se o clipe anda (e quanto). Sem busca, traz os tipos com
  a contagem. Sem resultado, diz os tipos que existem e o caminho por poses (item 3).

### 2. `baseSearch` no `anim_write_clip`

- `baseSearch`: palavras, como o `query`. A ferramenta procura na biblioteca (`baseGlb`, ou a do pacote de animações instalado no projeto se ele
  não vem) e usa como base o primeiro clipe que casa **todas** as palavras, com retarget (SPEC-0772). `base` e
  `baseSearch` juntos são recusados.
- A resposta diz qual clipe foi escolhido, para o Claude conferir na prévia se era o movimento certo.

### 3. Quando nenhum mocap serve

Se nenhum clipe casa todas as palavras do `baseSearch` (ou o projeto não tem pacote de animações instalado):

- **com `keys`:** o clipe é criado pelas poses, por cima do clipe `idle` do próprio GLB com `blend: add` (o corpo
  segue respirando, ADR-0769); sem `idle` no GLB, sobre a pose de descanso. A resposta diz que não achou mocap, lista
  os clipes mais próximos e diz sobre o que as poses foram aplicadas.
- **sem `keys`:** erro, com os clipes mais próximos, pedindo outra busca ou as poses.

Um `blend` explícito vale também na queda para o `idle`; sem `idle`, `blend` e `baseSpeed` são ignorados e a resposta avisa. Só a biblioteca padrão ausente deixa cair para as poses: catálogo malformado é erro com a causa (o clipe que falta `name` ou `duration`), e um `.json` ao lado do GLB sem a lista `clips` não é tratado como catálogo.

## Consequências

- A busca é por palavra, não por sentido: `greet` não acha `Waving`. Os nomes são os do Mixamo, em inglês; quem
  busca traduz. O `anim_library` sem `query` mostra os tipos para orientar.
- "Casa todas as palavras" pode escolher um clipe que tem o nome certo e o movimento errado. A resposta sempre nomeia
  o clipe, e a conferência continua sendo a prévia.
- O movimento novo, quando não há mocap, continua sendo escrito por poses e pode sair duro; o que muda é que ele parte
  do `idle` capturado em vez do descanso.
