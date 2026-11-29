# SPEC 0770 - `anim_write_clip` com clipe base

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0769, SPEC-0766, ADR-0765

## Contexto

O ADR-0769 decide que o clipe autorado pelo Claude pode partir de um clipe que o GLB já tem. Esta spec define os
campos novos do `anim_write_clip` e a conta.

## Decisão

### 1. Campos novos

| campo | tipo | padrão | o que faz |
| --- | --- | --- | --- |
| `base` | nome de um clipe do mesmo GLB | — | o clipe novo copia todos os canais dele |
| `blend` | `replace` \| `add` | `replace` | como as poses-chave entram nos ossos citados |
| `baseSpeed` | número de 0,1 a 10 | 1 | velocidade com que o base é lido (2 = o dobro) |

Com `base`, `duration` passa a ser opcional: sem ela, vale a duração do base dividida por `baseSpeed`. Sem `base`,
`duration` continua obrigatória e nada muda (SPEC-0766). `blend` e `baseSpeed` sem `base` são recusados. O `base`
pode ser o próprio clipe que está sendo trocado (`overwrite`): ele é lido antes de gravar.

### 2. Leitura do base

- Cada canal de giro, posição e escala do base é amostrado nos instantes do clipe novo (`fps`, 30 por padrão) e
  gravado como LINEAR. Canal de `weights` (morph) não é copiado.
- O instante `t` do clipe novo lê o base em `t · baseSpeed`. Com `loop`, esse instante dá a volta na duração do
  base; sem `loop`, para no último quadro dele.
- Entre dois quadros do base, giro é interpolado e normalizado, posição e escala por interpolação linear; canal STEP
  segura o quadro anterior. Canal CUBICSPLINE (três vetores por quadro) entra pelo valor de cada quadro, com
  interpolação linear entre eles: as tangentes são ignoradas.
- Com `loop`, o ciclo só fecha sem tranco se `duration · baseSpeed` for um múltiplo inteiro da duração do base. Fora
  disso a ferramenta grava e avisa na resposta.

### 3. Poses-chave sobre o base

Só os canais citados nas poses mudam; o resto do corpo segue o base.

- **`replace`**: o canal citado é o da SPEC-0766 (relativo ao descanso, nos eixos do modelo) e entra no lugar do
  canal do base. Serve para pose absoluta: "o braço direito fica erguido com a palma para a frente".
- **`add`**: o giro pedido `D` (graus, eixos do modelo) é aplicado por cima do movimento do base:
  `local(t) = (Wp⁻¹ · D · Wp) · base(t)`, com `Wp` o giro de mundo do pai no descanso. `pos` soma ao valor do base
  (levada ao espaço do pai como na SPEC-0766) e `scale` multiplica. Pose com giro zero devolve o base. Serve para
  ajuste: "inclina mais o tronco nesta corrida". Osso sem canal no base cai na conta do `replace`.

### 4. Resposta

A resposta diz o clipe base, o `blend`, quantos canais vieram do base e quantos foram citados nas poses.

## Consequências

- `readAnimations` passa a devolver o índice do nó em cada canal, para o canal do base voltar ao mesmo nó quando há
  dois com o mesmo nome.
- No `replace`, o osso citado perde o movimento do base inteiro (inclusive a respiração naquele osso); para manter,
  usa-se `add`.
- Não há peso por osso nem transição gradual entre base e pose: quem quer entrar e sair de um gesto escreve as
  poses de entrada e saída. Fica para quando houver um caso.
- A duração do base é o instante do último quadro dele. Base que não começa em 0 leva o trecho inicial vazio na
  conta (o primeiro quadro fica segurado até lá); não é um caso tratado.
- O base vem do mesmo GLB. Trazer clipe de outro GLB (retarget) não está aqui (ADR-0769).
