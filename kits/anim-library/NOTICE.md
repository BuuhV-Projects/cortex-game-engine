# Biblioteca de animações da engine

`mixamo.glb` e `mixamo.json` são a biblioteca de movimento capturado que as ferramentas de animação do MCP `cortex`
usam como base (`anim_write_clip { base, baseGlb: "engine:mixamo" }`). Decisão e formato: ADR-0774 e SPEC-0775.

## Origem

- **Fonte:** [Mixamo](https://www.mixamo.com), serviço da Adobe. 95 animações baixadas em 29/11/2026 com a conta do
  dono do repositório, em FBX, sem malha (só o esqueleto padrão do Mixamo), a 30 quadros por segundo.
- **Como foi gerada:** `anim_import_fbx` sobre a pasta dos FBX, uma subpasta por tipo. O GLB tem o esqueleto e um
  clipe por arquivo; o canal que não se mexe ficou de fora. O JSON traz, por clipe, o tipo, a duração, a menor altura
  do quadril (em pé, sentado, no chão) e o deslocamento horizontal.
- Alguns clipes foram renomeados para dizer a postura (`Sitting Talking 2`, `Sitting Pointing`, `Crouched Gunplay`):
  a busca do Mixamo devolve vários clipes diferentes com o mesmo nome.

## Licença

As animações são da Adobe (Mixamo) e **não** estão sob a licença do código da engine. O Mixamo permite usar as
animações em projetos pessoais e comerciais, inclusive embutidas em jogos. A redistribuição dos arquivos fora de um
jogo é o ponto em que os termos da Adobe são menos claros; a decisão de publicar esta biblioteca junto da engine é do
dono do repositório (ADR-0774).

Se você usa a engine: os clipes que você levar para o personagem do seu jogo ficam dentro do GLB do jogo, que é o uso
que o Mixamo descreve. Confira os termos da Adobe para o seu caso. Para trocar a biblioteca por outra (por exemplo uma
de licença CC0), gere um GLB com o `anim_import_fbx` e aponte o `baseGlb` para ele.

Se você é a Adobe ou representa o titular e quer a retirada, abra uma issue no repositório.
