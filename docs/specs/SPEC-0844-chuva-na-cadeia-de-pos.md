# SPEC-0844 - Chuva na cadeia de pós

**Data:** 2027-01-02
**Status:** implementada, desligada por padrão
**Decisão:** ADR-0843

## API

```ts
const postfx = new PostFX(renderer, scene, camera, { rain: { amount: 0.1, slant: 0.12 } });
postfx.setRain({ time: seconds, zones: [{ from: 7, to: 10.6, amount: 1 }], cover: { x, y, z: 0, half: 0.17, depth: 0.46 } });
```

| Campo | Padrão | O que é |
|---|---|---|
| `time` | 0 | segundos; quem anda o relógio é o jogo, então a pausa para a chuva |
| `amount` | 1 | quanto chove fora das zonas, 0 a 1 |
| `zones` | nenhuma | até 16 faixas `{ from, to, amount }` no eixo X do mundo; vence a primeira que contém o fio |
| `backDistance`, `backAmount` | sem fundo, 1 | além dessa distância da câmera vale `backAmount`, sem olhar as zonas |
| `cover` | nenhuma | guarda-chuva: sob ele, a `half` de lado e `depth` de fundo, não chove |
| `color`, `opacity` | 0xd5e2e8, 0.6 | cor linear da cena e força; `opacity` 0 desliga |
| `speed`, `length` | 8 m/s, 0.3 m | queda e comprimento, com variação por fio |
| `width` | 0.0014 | largura em fração da altura da tela, igual perto e longe |
| `slant` | 0 | metros para +lateral a cada metro que cai |
| `near`, `far` | 1.2, 12 | distâncias (m) da primeira e da última camada |

Sem `rain` no construtor, `setRain` não faz nada. `setRain` é parcial; `cover: null` tira a cobertura.

## Conta

12 camadas, com distância em progressão geométrica de `near` a `far`. Em cada uma: colunas da largura de 3,5% da distância, um fio por coluna em posição sorteada, repetido a cada 3 a 6 comprimentos, com sorteio novo a cada repetição comparado com `amount`. Cada fio tem profundidade própria dentro da camada, para o chão não o cortar em linha reta. Opacidade cheia embaixo, sumindo para cima.

## Testes

- JS: padrões e limites, empacotamento, opção desligada, cópia literal do WGSL no host.
- C++: layout, lugar no composite (depois do desfoque), composite sem a cadeia intocado.

## Medição

Export do Backstitch, 1080p, AMD Radeon RX 6600, mesmo ponto sob aguaceiro, três rodadas com a chuva alternadas com três sem (mediana do `gpu-work`, três janelas por rodada):

| | com chuva | sem chuva |
|---|---|---|
| mediana | 9,94 a 10,20 ms | 9,74 a 9,97 ms |
| média das medianas | 10,01 ms | 9,83 ms |

A chuva custa cerca de 0,2 ms por quadro. O p95 oscila de 10 a 16 ms nos dois casos, então os picos não são dela.
