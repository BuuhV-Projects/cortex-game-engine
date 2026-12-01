# ADR-0809 - Sombra nativa com vértice deslocado: caster sem suporte sai sozinho, água desenhada em C++

**Data:** 2026-12-01
**Status:** aceito

## Contexto

O passe de sombra em C++ do host (SPEC-0245) recusava o quadro inteiro quando qualquer caster tinha `positionNode`
(`kPositionNode` do `shadow_pass_gate`). Recusar devolve o passe ao `three` em JS. No INFERNO, um único rio com a
`RealisticWater` (270 triângulos, `castShadow` como todo nó da cena) fez as 3 cascatas voltarem para o JS a cada
quadro: 75 → 12 fps, 154 → 445 draws, 5,5 → 21,3 M triângulos (`[shadowPass] DEVOLVEU ao three … motivo=position-node`).

O PR #149 resolveu o caso do rio: a água deixou de projetar sombra, que é o padrão fisicamente certo. A falha de fundo
continuava: um caster que o C++ não sabe desenhar derruba o passe de toda a cena. O dono pediu duas coisas: o C++ deve
suportar o vértice deslocado, e um caster sem suporte nunca deve devolver o passe inteiro.

## Decisão

1. **Caster com deslocamento sem suporte sai da lista e não recusa a cascata.** O critério é o mesmo do skinado
   (ADR-0691):
   - `positionNode` qualquer;
   - vento da engine sem parâmetros no host;
   - água sem parâmetros no host, ou num nó instanciado ou com recorte alfa.

   Esses casters ficam fora do passe nativo e entram em `excludedCasters`; o resto da cena segue nas cascatas em C++.
   Alternativas descartadas:
   - **Recusar, como antes:** é o problema.
   - **Desenhar só esse caster no `three`, por cima do mapa do C++:** o passe do `three` limpa e redimensiona o alvo, e
     a ordem `updateBefore` do CSM teria de mudar por cascata. Custo e risco altos para um caso que o item seguinte cobre.
   - **Aproximar sem o deslocamento:** daria sombra errada em silêncio, contra o princípio do M1.

   Só o deslocamento muda de recusa para exclusão. Geometria ausente, matrizes de instância e recorte ainda não
   enviados continuam recusando: são estados de um ou dois quadros durante o streaming, e recusar evita a sombra que
   pisca.
2. **A água Gerstner (`cortexWaterSurface`) projeta sombra no passe nativo.** Ela segue o molde do vento (SPEC-0795):
   - flag estática `kNodeWater` no espelho, o último bit livre das flags de 16 bits;
   - store `WaterStore` com os parâmetros por nó e o tempo do quadro;
   - ponte `__cortexShadowWater`, alimentada pelo `ShadowWaterSync.ts` antes de cada passe nativo;
   - variante de pipeline com o Gerstner no vértice.

   O WGSL é uma **cópia** do `waterHash` e do `waterGerstner` da fonte única (`waterSurfaceWgsl.ts`), colada em
   `shadow_pass_shaders.h`; um teste confere a cópia, como no vento. Alternativas descartadas:
   - **O JS mandar o texto WGSL ao host em runtime:** criaria uma ponte e um estado novos só para evitar a cópia
     conferida.
   - **Compilar o `positionNode` TSL genérico em C++:** seria um compilador de nós no host, escopo de outro marco.
3. **O caster de água usa a ordem em float do `three` nas duas rotas.** O Gerstner precisa da posição de mundo
   (`M·p`), e o CSM compunha o MVP em double, com `model` e `view` em identidade. Para a água, o uniforme leva
   `model`, `view` e `projection` separados em float, e o shader faz `clip = P·(V·(M·p + gerstner))`. É a mesma
   precisão do passe principal da água; os outros casters seguem com o MVP em double.
4. **O padrão não muda.** A água continua sem projetar sombra (PR #149). O suporte vale para quem ligar
   `castShadow` numa malha de água: mar com onda alta ou lâmina rasa sobre fundo claro.

## Consequências

- Uma cena com caster `positionNode` sem suporte, como a casca de contorno, deixa de perder as cascatas nativas: ganha
  o fps do passe em C++, e esse caster fica sem sombra no export. Antes, o `three` desenhava a sombra dele, a um custo
  que podia passar de 60 ms por quadro. O log diz quantos foram excluídos.
- Não sobra bit livre nas flags de nó: o próximo motivo estático pede alargar `flags` para 32 bits.
- O WGSL do Gerstner fica em dois lugares, presos por teste. Mudar a fonte única sem atualizar o header quebra o
  `tests/render/shadowWater.test.ts`.
- O vento sem parâmetros também deixa de recusar e passa a sair sozinho; antes ele derrubava o passe.
