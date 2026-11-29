# SPEC 0775 - Pacote de animações: manifesto, referência `package:`, catálogo e canais parados

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0774, ADR-0640, SPEC-0641, SPEC-0772, ADR-0771

## Contexto

O ADR-0774 decide que a biblioteca de mocap é um pacote instalado pelo `cortex.json`. Esta spec define o que muda no
manifesto do pacote, como as ferramentas de animação referenciam a biblioteca, o catálogo que o `anim_import_fbx`
grava e o que ele deixa de fora do GLB.

## Decisão

### 1. Manifesto: `kind: "animations"`

O `cortex-package.json` (SPEC-0641) passa a aceitar dois tipos:

| `kind` | o que o pacote traz | campo |
| --- | --- | --- |
| `textures` | materiais de textura | `materials` (como antes) |
| `animations` | bibliotecas de clipes | `animations` |

Cada entrada de `animations` é `{ "id", "name", "glb" }`: `id` no mesmo formato do id de pacote, `glb` um caminho
relativo à raiz do pacote. O catálogo da biblioteca é o `.json` de mesmo nome ao lado do GLB (item 3).

- Pacote `animations` precisa de pelo menos uma biblioteca. `materials` e `animations` têm lista vazia por padrão, e
  o tipo do manifesto continua um só: quem lê `materials` não muda.
- Instalar, conferir o SHA-256 e trocar a pasta continuam iguais (SPEC-0641 §4): o instalador não olha o tipo.

Exemplo:

```json
{
  "schema": 1, "id": "cortex-mixamo-animations", "kind": "animations", "name": "Mixamo: animações", "version": "1.0.0",
  "license": { "spdx": "LicenseRef-Mixamo", "redistributable": false, "source": "https://www.mixamo.com" },
  "animations": [{ "id": "mixamo", "name": "Mixamo", "glb": "mixamo.glb" }]
}
```

### 2. Referência `package:<id>`

- `package:<id>` resolve para o GLB da primeira biblioteca do pacote `<id>` instalado no projeto;
  `package:<id>/<biblioteca>` escolhe pelo `id` da biblioteca.
- Vale onde o GLB é só lido: `glb` do `anim_skeleton` e `baseGlb` do `anim_write_clip`. Onde o GLB é gravado ou
  renderizado (`glb` do `anim_write_clip`, `anim_rig`, `anim_preview`), `package:` é recusado.
- Erros, cada um com a causa: pacote não instalado (com a linha do `cortex.json` a acrescentar e o aviso de que o
  Studio instala ao abrir o projeto), pacote que não é de animações, biblioteca que o pacote não tem, GLB que o
  manifesto cita e não está na pasta.
- O caminho do GLB vem do manifesto e é conferido contra a pasta do pacote: não sai dela.

### 3. Catálogo

O `anim_import_fbx` grava `<saída sem .glb>.json` ao lado do GLB:

```json
{ "clips": [{ "name": "Waving", "type": "Gestos", "duration": 0.57, "hipsMin": 0.99, "travel": 0.02 }] }
```

- `type`: a primeira subpasta do FBX dentro de `dir`, sem o prefixo numérico (`02_Gestos` → `Gestos`); na raiz, `""`.
- `duration`: segundos.
- `hipsMin`: a menor altura do quadril no clipe, como fração da altura no descanso. Perto de 1 é em pé; por volta de
  0,6 é sentado; abaixo de 0,4 é no chão. Serve para não confundir `Talking` em pé com sentado: a busca do Mixamo
  devolve os dois com o mesmo nome.
- `travel`: o maior deslocamento horizontal do quadril em relação ao começo do clipe, em metros. Perto de 0 é no
  lugar.
- O quadril é o nó cujo nome, sem prefixo e pontuação, é `hips`. Sem ele, `hipsMin` e `travel` não entram.
- O GLB e o catálogo são gravados em arquivos temporários e só depois trocados, o catálogo primeiro. Isso cobre a
  falha de **escrita** (disco cheio, erro no meio do arquivo): nada é trocado. Não é uma troca atômica dos dois: se
  a segunda troca de nome falhar, o catálogo novo fica ao lado do GLB antigo. É raro, e rodar a ferramenta de novo
  conserta.

### 4. Canais parados

Um clipe do Mixamo traz posição e escala para os 65 ossos, quase todas constantes. Ao montar a biblioteca:

- canal cujos quadros são todos iguais ao valor de descanso do nó **não entra**;
- canal constante mas diferente do descanso fica com dois quadros (o primeiro e o último instante);
- os outros ficam como vieram.

O retarget (SPEC-0772) usa o giro de cada osso e a posição do quadril, então o resultado no personagem não muda.

### 5. Publicar o pacote

O repositório do pacote segue o layout da SPEC-0641 §1: o `cortex-package.json` na raiz e, no Release da tag
`v<versão>`, o manifesto com `archive` (arquivo, SHA-256, tamanho) e o zip `<id>-<versão>.zip` com o manifesto, o GLB,
o catálogo e o aviso de origem e licença.

## Consequências

- O catálogo é gerado junto do GLB: editar um sem o outro os deixa fora de sincronia. Regerar é rodar o
  `anim_import_fbx` de novo e publicar versão nova do pacote.
- `hipsMin` e `travel` são medidas, não rótulos: quem lê decide o corte.
- No modal de pacotes do Studio, o pacote de animações aparece com o número de bibliotecas no lugar do de materiais.
  Fora isso o modal não muda: não lista os clipes.
- O MCP não instala pacote: quem instala é o Studio ao abrir o projeto. Fora do Studio, a pasta precisa já estar em
  `assets/packages/`.
