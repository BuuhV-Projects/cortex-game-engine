# ADR 0769 - Animação por IA parte de um clipe pronto, não da pose de descanso

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** ADR-0765, SPEC-0766, SPEC-0770

## Contexto

O ADR-0765 deixou o Claude autorar clipes por poses-chave sobre a pose de descanso. A conta funciona, mas o
resultado sai duro: na primeira animação feita para um NPC de missão do Port Hollow (um aceno), a palma ficou virada
para o lado e o braço ficou travado enquanto só o antebraço balançava. Os dois defeitos foram apontados pelo usuário,
não pelo Claude, que vê a animação em quadros parados e não tem dado de movimento real em que se apoiar.

A naturalidade que falta (peso, respiração, atraso entre as partes do corpo) já existe nos clipes de captura de
movimento que os GLBs dos jogos carregam: o NPC de missão do Port Hollow traz 22 deles (`idle`, `walk`, `run`…).

## Decisão

O clipe novo pode nascer **de um clipe que o GLB já tem**. O `anim_write_clip` ganha `base`: o clipe novo copia
todos os canais do clipe base e as poses-chave do Claude mexem só nos ossos citados, trocando o movimento deles
(`blend: replace`) ou somando um giro por cima do movimento do base (`blend: add`). O detalhe está na SPEC-0770.

Alternativas pesadas:

- **Seguir só por poses sobre o descanso** (o que havia): cada animação nova repete os defeitos acima e depende de o
  usuário apontá-los.
- **Modelo gerador de movimento** (texto → clipe, como os de difusão, ou um controlador aprendido como o AnimGen da
  Unreal): daria o melhor resultado, mas pede um modelo treinado, GPU e um retarget para cada esqueleto. Fica fora do
  que o MCP roda hoje em Node, sem serviço externo.
- **Biblioteca de clipes da engine com retarget entre esqueletos**: resolve o GLB que não tem clipe nenhum, mas é
  outra frente (mapa de ossos, proporção). Fica para quando houver um caso.

## Consequências

- A parte do corpo que o Claude não cita continua com o movimento capturado: um aceno sobre o `idle` respira e muda
  o peso de perna sem que ninguém escreva isso.
- O ganho só existe em GLB que já tem clipe. Malha recém-rigada pelo `anim_rig` (ADR-0767) continua só com poses.
- Os ossos citados continuam sendo autorados à mão e podem sair duros; o defeito fica contido a eles.
- O clipe base é assado de novo na taxa do clipe novo (30 fps por padrão), com interpolação linear.
