# SPEC-0838 - Toques na água (`touches`)

**Data:** 2026-12-29
**Status:** implementado
**Decisão:** ADR-0837

## Opção

`WaterSurfaceOptions.touches?: boolean` (padrão `false`) e o mesmo campo em `material: { type: 'realisticWater' }`. Vale no navegador e no export.

## Uso

```ts
import { touchWater } from 'cortex-game-engine';

touchWater(river, { x: 4.2, z: 0, size: 0.35, ripple: 0.6, foam: 1, seconds: 2 });
```

`touchWater(target, touch)` aceita a malha (ou um pai dela) ou o material, e devolve `false` se ali não há água com `touches`. Campos:

| campo | o que é | padrão |
|---|---|---|
| `x`, `z` | onde, no mundo (m) | |
| `size` | raio da mancha de espuma no auge (m); o comprimento da onda é 0,45 disso | 0,3 |
| `ripple` | inclinação dos anéis no começo, de 0 a 1 | 0,5 |
| `foam` | quantidade de espuma, de 0 a 1 | 0,5 |
| `seconds` | quanto dura | 1,8 |

Há `WATER_TOUCH_CAPACITY` = 8 toques vivos por material; o nono ocupa o lugar do mais antigo.

## Sombreamento

Duas linhas por toque, no fim do bloco: `touchA` = (x, z, instante, size) e `touchB` = (ripple, foam, seconds, 0). O instante é o do `shaderTime`, que para com
o jogo e dá a volta em 3600 s (a idade negativa soma 3600).

`waterTouch(p, t, drift, a, b)` (`waterTouchWgsl.ts`, fonte única) devolve a inclinação somada em `xy` e a espuma em `z`:

- o centro desce com a correnteza (`drift` = direção do traçado × `flowSpeed`), e a espuma junto;
- anéis: um pacote de onda que se afasta a 0,55 m/s, com umas três cristas, e perde força com a distância e com a idade;
- espuma: mancha que se abre, de beira irregular, rasgada por ruído fino até sumir.

O `waterShade` ganha o parâmetro `touch: vec3<f32>`: `xy` entram na normal junto do detalhe e `z` disputa com a espuma da água pelo maior, com teto de 0,7 (a espuma de um toque deixa ver a água embaixo). Sem `touches` ele é
zero constante e o resultado é o de antes. A variante de tela (SPEC-0812) herda. No modelo nativo, `touches` é uma variante (`touch`).

## Limites

Não move vértice, não projeta sombra e não interfere com margens nem pedras.
