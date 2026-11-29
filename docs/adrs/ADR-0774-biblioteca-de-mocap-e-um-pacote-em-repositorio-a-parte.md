# ADR 0774 - A biblioteca de mocap é um pacote em repositório à parte

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** ADR-0640, SPEC-0641, ADR-0771, SPEC-0772, SPEC-0775

## Contexto

O ADR-0771 fez a biblioteca de clipes ser um GLB e deixou em aberto onde ela mora. Com a biblioteca só na pasta de
um jogo, cada projeto novo começa sem movimento capturado e a animação volta a ser escrita por poses sobre o
descanso, que sai dura (ADR-0769). O usuário montou uma biblioteca de 95 clipes do Mixamo.

A primeira versão desta decisão punha o GLB dentro do repositório da engine, em `kits/`. A revisão do PR parou em dois
pontos que não eram de código: um binário de 14 MB entrando no histórico do git da engine para sempre, e clipes da
Adobe sendo redistribuídos junto de um repositório público. O usuário então decidiu, em 29/11/2026, outro caminho, e
fez dele regra: **tudo que for pacote fica num repositório à parte e chega ao jogo pelas dependências do
`cortex.json`**.

## Decisão

1. **A biblioteca de animações é um pacote** (ADR-0640): um repositório próprio no GitHub, com o binário no zip do
   Release, declarado em `packages` no `cortex.json` do jogo e instalado em `assets/packages/<id>/`. O manifesto
   `cortex-package.json` ganha `kind: "animations"`, que o ADR-0640 já previa.
2. **A engine não guarda a biblioteca.** No repositório da engine ficam as ferramentas: montar a biblioteca
   (`anim_import_fbx`), procurar nela e levar um clipe ao personagem.
3. **As ferramentas de animação leem a biblioteca do projeto** por `package:<id>`, onde hoje aceitam o caminho de um
   GLB para ler. Detalhe na SPEC-0775.
4. **Regra da engine** (entra no `CLAUDE.md`): conjunto de arquivos que funciona como pacote (biblioteca de
   animações, pack de texturas, de sons, de modelos) não é commitado no repositório da engine.

Alternativas pesadas:

- **GLB no repositório da engine, em `kits/`** (a primeira versão): todo projeto teria mocap sem instalar nada, mas o
  binário ficaria no histórico e a engine passaria a redistribuir material de terceiro.
- **GLB na engine com Git LFS:** tira o peso do histórico do git, mas o arquivo continua sendo distribuído com a
  engine, e o empacotamento do Studio passaria a depender do LFS.
- **Biblioteca solta por projeto** (cada jogo copia o GLB): funciona, sem versão, sem conferência de integridade e
  sem um jeito de dois jogos saberem que usam a mesma biblioteca. O pacote dá as três coisas.

## Consequências

- Um projeto novo não tem mocap até declarar o pacote no `cortex.json`. As ferramentas dizem isso na resposta, com a
  linha a acrescentar.
- A licença dos clipes passa a ser do repositório do pacote, não da engine: o `license` do manifesto e o aviso de
  origem ficam lá, e quem instala escolhe instalar.
- Trocar a biblioteca é publicar uma versão nova do pacote; o histórico da engine não cresce.
- Os kits que já estão em `kits/` são anteriores à regra e ficam como estão; migrá-los é outra frente.
- O export do jogo não leva o pacote de animações (só entram os materiais de textura usados, SPEC-0641 §6). É o
  esperado: a biblioteca é ferramenta de autoria, e o clipe usado fica dentro do GLB do personagem.
