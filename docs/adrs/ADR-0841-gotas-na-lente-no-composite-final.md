# ADR-0841 - Gotas na lente no composite final

**Data:** 2027-01-02
**Status:** aceito

## Contexto

Um jogo com chuva quer pingos na câmera. A primeira versão, no próprio jogo, era um quad por pingo com a água pintada na textura: não é translúcida, e o desfoque de profundidade borra o pingo com o raio do que está atrás dele. Gota de verdade é uma lente: mostra a cena, entortada e de cabeça para baixo.

## Alternativas

1. **Material com cópia da cena** (`SceneCopy`, como a água de tela): a cópia sai antes da neblina e do desfoque, e o pingo continuaria borrado pela profundidade de trás.
2. **Passe próprio** depois do composite: mais um alvo de tela cheia, e a UI já foi composta nele no host.
3. **Entortar a UV da cena dentro do composite final**, como o efeito embaixo d'água (ADR-0727).

## Decisão

A 3. No host, `lensDrops(uv)` entra antes de `sceneUv` na variante com a cadeia de pós: cor, bloom, neblina e desfoque já são lidos por `sceneUv`, então a gota mostra a imagem pronta, nítida, sem passe novo. A UI usa a UV original e fica de fora. No navegador a imagem pronta vai a um alvo de tela cheia e é lida com a mesma conta.

O motor só desenha: recebe até 16 gotas por quadro. Nascer, escorrer e secar é do jogo.

## Consequências

- Desligado por padrão. Sem a opção `lensDrops` o host testa uma contagem uniforme por pixel, só na variante com a cadeia; o composite sem a cadeia não muda (hash conferido em teste).
- O bloco de params do pós cresce de 92 para 160 floats.
- No navegador há um alvo de tela cheia a mais, só com a opção.
- O bloom do navegador não entorta dentro da gota (é somado depois); no host entorta. Não se nota no tamanho de uma gota.
- A conta existe em TSL e em WGSL: mudou uma, mude a outra.
