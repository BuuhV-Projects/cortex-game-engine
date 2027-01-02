# SPEC-0842 - Gotas na lente

**Data:** 2027-01-02
**Status:** implementado, desligado por padrão
**Decisão:** ADR-0841

## API

```ts
const postfx = new PostFX(renderer, scene, camera, { lensDrops: true });
postfx.setLensDrops([{ x: 0.7, y: 0.3, radius: 0.008, seed: 2.1 }]); // por quadro; [] limpa
```

- `x`, `y`: centro na tela, 0 a 1, com a origem no canto de cima à esquerda.
- `radius`: fração da altura da tela (teto 0,2). Raio 0 ou inválido não desenha.
- `seed`: torce o contorno; a mesma semente dá sempre a mesma forma.
- `tail`: até onde ela sobe acima do centro, em raios (1 a 12). 1 é redonda; escorrendo, de 3 a 8.
- Até 16 gotas (`MAX_LENS_DROPS`); as demais são ignoradas. Os valores são copiados na chamada.
- Sem `lensDrops: true` no construtor, `setLensDrops` não faz nada.

## Conta (igual em `lensDropsNode.ts` e `post_lens_shader.cpp`)

Por gota, com `q` = posição do pixel em raios a partir do centro. Com cauda, a metade de cima é esticada até `tail`, afina a um quinto da largura e perde até 80% da força: a água fica embaixo e o rastro quase some. A de baixo continua redonda, e o contorno torto some com a cauda.

1. contorno: `borda = 1 + 0,07·sen(2a + seed) + 0,05·sen(3a + 1,7·seed)`; `r = |q| / borda`; fora de `r ≥ 1` nada muda;
2. refração: lê a cena em `centro − q·0,16·(0,35 + 0,65·r²)` (alturas de tela): de cabeça para baixo e abrindo na beira;
3. beira escura: `1 − 0,3·suave(0,55, 1, r)`; brilho pequeno em cima, à esquerda;
4. a borda se mistura ao resto em `r` de 0,86 a 1.

## Testes

- JS: empacotamento, teto de gotas, valores inválidos, opção desligada, `setLensDrops` ao vivo.
- C++: layout igual ao do JS, trecho no composite com a cadeia, composite sem a cadeia intocado.
