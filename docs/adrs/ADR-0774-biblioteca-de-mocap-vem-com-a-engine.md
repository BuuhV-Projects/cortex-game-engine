# ADR 0774 - A biblioteca de mocap vem com a engine

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** ADR-0771, SPEC-0772, SPEC-0775

## Contexto

O ADR-0771 fez a biblioteca de clipes ser um GLB e deixou em aberto onde ela mora. Com a biblioteca só na pasta de
um jogo, cada projeto novo começa sem movimento capturado e o Claude volta a animar por poses sobre o descanso, que
sai duro (ADR-0769). O usuário montou uma biblioteca de 95 clipes do Mixamo (conversa, gestos, briga, tiro, veículo,
morte) e decidiu, em 29/11/2026, que ela acompanha a engine.

## Decisão

1. A biblioteca fica no repositório, em `kits/anim-library/`: o GLB, um catálogo JSON ao lado e um `NOTICE.md` com a
   origem e a licença. A pasta `kits/` já é empacotada com o Studio e o MCP já a encontra (`kitsDir`), então nada novo
   precisa ser distribuído. Sem `kit.json`, a pasta não aparece na lista de kits de cena.
2. As ferramentas de animação aceitam `engine:<nome>` onde hoje aceitam o caminho de um GLB para **ler**
   (`anim_skeleton`, e o `baseGlb` do `anim_write_clip`). `engine:mixamo` é a biblioteca que vem com a engine. Gravar
   num GLB da engine é recusado.
3. O `anim_import_fbx` grava o catálogo junto do GLB e deixa de fora o canal que não se mexe, para o binário que entra
   no git ser o menor possível (SPEC-0775).

Alternativas pesadas:

- **Biblioteca por projeto** (cada jogo importa a sua): é o que o Mixamo cobre com mais clareza, mas todo projeto
  começa vazio e depende de alguém baixar e importar antes da primeira animação.
- **Git LFS para o GLB**: o repositório já usa LFS em `templates/new-project/assets/`, mas os kits (1.555 GLBs, 208 MB)
  estão direto no git. Um arquivo a mais segue o que os kits fazem; migrar os kits para LFS é uma frente à parte.
- **Biblioteca de licença CC0 no lugar do Mixamo**: redistribuição sem dúvida, mas com muito menos clipes. Fica como
  troca possível: a ferramenta não depende de qual biblioteca está na pasta.

## Consequências

- **Licença:** o repositório é público, então os clipes do Mixamo passam a ser distribuídos com a engine. O Mixamo
  permite usar as animações em jogos, inclusive comerciais; redistribuir os arquivos fora de um jogo é o ponto em que
  os termos da Adobe são menos claros. A decisão de publicar é do dono do repositório e está registrada aqui e no
  `NOTICE.md`. Se a Adobe ou o dono pedirem, a pasta sai e a ferramenta segue funcionando com biblioteca por projeto.
- O histórico do git guarda o binário para sempre: trocar a biblioteca soma o tamanho novo ao repositório.
- Qualquer projeto anima a partir de mocap sem importar nada: `anim_write_clip { base, baseGlb: "engine:mixamo" }`.
