# SPEC-0829 - Nó `particles` incompleto emite e respeita o `place`

**Data:** 2026-12-26
**Status:** aceito
**Relacionado:** SPEC-0169 (nó `particles`), SPEC-0039 (apoio no chão)

## Contexto

Um nó `particles` só com `rate`/`life`/`size`/`speed` e `place` nunca mostrava nada, por dois defeitos:

1. O construtor do `ParticleEmitter` montava os padrões e depois espalhava `...options` por cima. O `buildScene` passa
   todos os campos do nó, inclusive os ausentes como `undefined`, que apagavam os padrões: `max` indefinido deixa o pool
   sem slot, `loop` indefinido desliga a emissão no primeiro quadro, e `spread`/`gravity`/`drag` indefinidos dão NaN.
2. O `placeOnGround` apoia a base da caixa do objeto no `y` pedido. O `InstancedMesh` do emissor nasce sem instâncias,
   a caixa é vazia (mínimo = +infinito) e a posição do nó virava inválida.

## Decisão

- **Padrões:** campo ausente e campo `undefined` são a mesma coisa. O construtor aplica os padrões por último, já
  resolvidos. O `spawnParticles` segue a mesma regra para o seu padrão próprio (`loop: false`).
- **Apoio no chão:** objeto sem geometria visível não tem base para apoiar. O `placeOnGround` usa a origem do objeto
  como a caixa, e a origem vai para o `x`/`y`/`z` pedido. Vale para qualquer objeto vazio (grupo vazio, instanciado sem
  instâncias), porque a função atende todos os nós com `place`, o `scatter` e os jogos que a chamam.
- Objeto com geometria não muda. O `getWorldBounds` também não: a caixa de um objeto vazio segue vazia.

## Consequências

- **Muda o que se vê em jogos existentes:** nó `particles` incompleto, que antes não aparecia, passa a mostrar
  partículas. Quem não quer o efeito remove o nó ou usa `rate: 0`.
- Quem contornou declarando `loop`, `gravity`, `drag` e `transform.position` continua igual.

## Teste

`tests/scene/particlesNode.test.ts`: o nó mínimo com `place`, montado pelo `buildScene`, emite por vários quadros com
posição e matrizes finitas; os padrões com `undefined` explícito; e o `placeOnGround` de objeto vazio.
