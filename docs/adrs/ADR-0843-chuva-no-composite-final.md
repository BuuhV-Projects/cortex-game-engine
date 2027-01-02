# ADR-0843 - Chuva no composite final

**Data:** 2027-01-02
**Status:** aceito

## Contexto

Chuva boa é feita de fios de cerca de um pixel que somem numa ponta. Como geometria transparente na cena ela briga com o desfoque de profundidade: sem gravar profundidade, o fio borra com o raio do fundo e vira mancha; gravando, os pixels em volta do fio ficam sem desfoque e sobram pontos escuros.

## Alternativas

1. **Geometria na cena** (linhas ou quads animados no vértice): os dois defeitos acima, e milhares de peças por quadro.
2. **Geometria num alvo à parte**, composto depois do desfoque: resolve, mas pede um passe de tela cheia e outro canal com o host.
3. **Conta por pixel no composite final**: planos paralelos à câmera, a distâncias crescentes, com fios sorteados por coluna; a profundidade da cena corta cada um.

## Decisão

A 3. Os fios saem depois do desfoque e antes do bloom, nítidos, cortados por chão, parede e personagem, sem passe nem geometria. O WGSL tem fonte única (`rainWgsl.ts`): o navegador usa por `wgslFn` e o host leva uma cópia literal, conferida em teste.

## Consequências

- Desligada por padrão. Sem a opção, o host testa uma opacidade uniforme por pixel, só na variante com a cadeia de pós.
- A chuva é presa ao mundo pela distância e pelo eixo lateral da câmera. Serve a câmera que anda sem girar muito (2.5D, lateral). Girando a câmera, os fios escorregam de lado; olhando a prumo para cima ou para baixo ela não funciona.
- Não respinga, não molha e não projeta sombra: isso é do jogo.
- O bloco de params do pós cresce de 160 para 260 floats, com a cauda das gotas.
