# SPEC-0800 - Retarget alinha os dedos

**Data:** 2026-11-30
**Status:** aceito
**Decisão:** SPEC-0772 §3 (retarget de clipe entre esqueletos, ADR-0771)

## Contexto

O retarget do `anim_write_clip` com `baseGlb` (SPEC-0772) só alinha a direção de descanso dos ossos longos de braço e
perna. Os dedos herdavam o alinhamento da mão, e o giro de mundo do mocap era aplicado sobre o descanso do destino como
ele está. No polegar a direção de descanso muda muito de um rig para outro (é onde cada autor põe a base do dedão), e o
dedo saía torto.

Medido no INFERNO (30/11), `Handgun Idle` do Mixamo levado ao soldado CC, instante 0, desvio do polegar direito para
fora do plano da palma por falange: mocap 17,5° / −3,5° / −28,9°; retarget 30,7° / 3,0° / 1,7°. A ponta do dedão, que
no mocap cruza por cima do cabo, ficava reta e espetada para cima na primeira pessoa.

## Decisão

- As falanges dos dedos (`Thumb`, `Index`, `Middle`, `Ring`, `Pinky` 1 a 3, nome terminado em `<dedo><1-3>`) passam a
  ter alinhamento próprio, como braço e perna: o osso de destino aponta, no descanso da origem, como o osso de origem.
  A regra continua a mesma (direção até o primeiro filho com par; sem filho com par, herda do pai).
- Coluna, pescoço, mão e pé continuam sem alinhamento próprio: a diferença ali é de onde a junta foi posta, e alinhar
  inclina o corpo.
- Com a mudança, no mesmo teste do INFERNO o polegar fica em 5,7° / −13,2° / −23,2° (dobras 27,6° e 61,2° contra
  27,6° e 58,7° do mocap).

## Consequências

- Clipes já gravados não mudam: o efeito vale para o próximo `anim_write_clip` com `baseGlb`. Para levar a correção a
  um personagem, regrave os clipes dele.
- Dedos sem filho com par no destino (a última falange de um rig sem a ponta) seguem herdando do pai.

## Teste

`tests/mcp/animRetarget.test.ts`: polegar de destino com descanso em outra direção fica, no descanso da origem,
apontando como o polegar da origem.
