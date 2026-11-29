# ADR 0771 - Biblioteca de clipes de mocap e retarget entre esqueletos no MCP

**Data:** 2026-11-29
**Status:** aceito
**Relacionado:** ADR-0769, SPEC-0770, SPEC-0772

## Contexto

O ADR-0769 fez o clipe novo partir de um clipe que o GLB já tem, e deixou de fora o clipe que vem de outro arquivo.
O caso apareceu: os NPCs de missão do Port Hollow trazem 22 clipes de locomoção e arma, e as missões pedem conversa,
gesto, reação, briga, sentar. O usuário baixou um lote de animações do Mixamo (FBX só com esqueleto) para servir de
biblioteca de movimento capturado.

O esqueleto do Mixamo não é o do jogo: 65 ossos com o prefixo `mixamorig:`, em pose T, com outra altura. O NPC tem 34
ossos, pose A e ossos auxiliares de cotovelo e joelho. Copiar o giro local osso a osso pelo nome dá braço torto.

## Decisão

1. **A biblioteca é um GLB comum**: um esqueleto sem malha e um clipe por animação. `anim_import_fbx` monta esse GLB a
   partir de uma pasta de FBX (Blender headless converte cada FBX; a junção dos clipes é a cirurgia de animação que já
   existe). Quem lista os clipes é o `anim_skeleton`, como em qualquer GLB.
2. **O retarget é feito em Node, na hora de gravar**: o `anim_write_clip` ganha `baseGlb`. O clipe `base` é lido desse
   outro GLB e levado ao esqueleto do GLB de destino pelo giro de mundo de cada osso, com um alinhamento que faz o osso
   de destino apontar como o de origem no descanso. O resultado entra como o clipe base da SPEC-0770, e as poses-chave
   continuam valendo por cima.

Alternativas pesadas:

- **Copiar o giro local pelo nome do osso**: só serve quando os dois esqueletos têm o mesmo descanso. Com pose T de um
  lado e pose A do outro, os braços saem 45° fora.
- **Retarget no Blender** (constraints osso a osso e bake): funciona, mas põe o Blender no caminho de toda animação e
  some com o caso em que só existe o GLB. A conta em Node usa os dados que o MCP já lê.
- **Um GLB por animação**: listar a biblioteca viraria varrer uma pasta, e cada arquivo repetiria o esqueleto.

## Consequências

- Qualquer GLB com clipes serve de fonte, inclusive outro personagem do jogo: a biblioteca não é um formato novo.
- O casamento dos ossos é pelo nome, sem o prefixo `mixamorig`. Esqueleto com outros nomes (kit de animal, rig
  próprio) não casa; um mapa de nomes fica para quando houver um caso.
- Os dois modelos precisam olhar para o mesmo lado (+Z, o padrão do glTF). Modelo girado sai com o movimento girado.
- A licença dos clipes é de quem monta a biblioteca. O Mixamo permite usar as animações dentro de um jogo; se os
  arquivos podem ser redistribuídos junto com a engine é uma decisão à parte, fora deste registro.
