# SPEC-0823 - Encostar na parede não leva o ator ao topo dela

**Data:** 2026-12-25
**Status:** aceito

## Contexto

No `PlatformerPhysicsSystem` (SPEC-0045), o passo X encosta o ator na parede alinhando as bordas. A conta em ponto
flutuante pode deixar um resto positivo (~1e-16). O passo Y tratava qualquer sobreposição maior que zero como pouso e
punha o ator no topo do sólido, qualquer que fosse a altura.

Medido com um muro de 4 m em 400 posições, só andando contra ele: 178 teleportes com ator de 0,12 × 0,20 m e 149 com
ator de 0,8 × 1,8 m. Apareceu na blocagem do jogo Caminho de Casa.

## Decisão

O passo Y só considera o sólido quando a sobreposição em X passa de `CONTACT_EPSILON` (1e-6 m). Abaixo disso o ator
está encostado, não em cima. O passo X não muda.

## Teste

Ator anda contra um muro alto em 400 posições, nos dois tamanhos: nenhum sobe. Pousar e andar sobre sólidos segue
coberto pelos testes que já existiam.

## Consequências

Quem está apoiado por menos de um milésimo de milímetro na beira passa a cair. Jogos vendorizados recebem a correção ao
atualizar a engine.
