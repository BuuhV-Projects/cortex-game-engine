# SPEC-0777 - Projeto novo nasce com o pacote de animações

**Data:** 2026-11-29
**Status:** aceito

## Contexto

A biblioteca de mocap é um pacote em repositório próprio (ADR-0774), e o MCP parte dela para criar animação
(SPEC-0776). Mas um projeto só a recebe se o `cortex.json` declarar o pacote, e o projeto criado pelo Studio saía sem
`packages`: cada jogo precisava acrescentar a linha à mão antes de a IA conseguir usar mocap.

A alternativa pesada foi deixar a declaração por jogo. Ficou decidido (usuário, 29/11/2026) que todo projeto novo já
nasce com o pacote.

## Decisão

1. O `fs:createProject` grava o `cortex.json` do projeto novo com
   `"packages": { "cortex-mixamo-animations": "1.0.0" }`, além de `engine`, `id` e `name`.
2. O id e a versão ficam em `DEFAULT_PROJECT_PACKAGES` (`electron/main/engineVendor.ts`). Versão exata, como todo
   pacote (SPEC-0641). Publicar versão nova do pacote não muda projeto nenhum: troca-se a constante, e só os projetos
   criados depois nascem com ela.
3. A instalação segue o caminho que já existe: ao abrir o projeto, o Studio baixa o que está declarado e não
   instalado (`project:setActive`, SPEC-0693). Nada é copiado pelo template, e o instalador da engine não leva o
   pacote.
4. Projeto que já existe não muda. Quem quiser o pacote acrescenta a linha; quem não quiser num projeto novo apaga a
   linha (ou remove pelo modal de pacotes).

## Consequências

- Criar o primeiro projeto baixa uns 10 MB na primeira abertura; o zip fica em cache na máquina e os próximos
  projetos não baixam de novo.
- Sem rede na primeira abertura, o pacote não instala e o modal de pacotes mostra o erro; o projeto abre e roda
  normalmente, e a instalação é tentada de novo na próxima abertura. As ferramentas de animação respondem com a
  instrução de instalação enquanto o pacote falta.
- A pasta `assets/packages/` do projeto novo passa a existir depois da primeira abertura; o export do jogo não leva
  o pacote de animações (SPEC-0775).
- O manifesto do pacote declara `redistributable: false`, então o modal mostra o aviso de licença ao lado dele.
