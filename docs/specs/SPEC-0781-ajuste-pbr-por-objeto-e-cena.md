# SPEC-0781 - Ajuste PBR por objeto e por cena (opt-in)

**Data:** 2026-11-29
**Status:** aceito

## Contexto

Os modelos do INFERNO: EXIT RUN (carro, helicóptero, cerca, rádio, zumbi) já trazem cor, normal e ORM, mas sob uma
luz noturna fraca parecem lavados, "de PS2": metal sem reflexo, relevo apagado, rugosidade que não aparece. O material
`standard` do nó (`MaterialConfig`) não tem nenhum campo; não há como dosar o PBR de um objeto nem da cena inteira.

O Port Hollow / DDD 00 (gráfico de PS2) não pode mudar: tudo aqui é **opcional e desligado por padrão** (SPEC-0780 fez o
mesmo para terreno e estrada).

## Decisão

### Campos novos de `{ type: 'standard' }` (nó `material` e overlay `data.material[id]`, Inspector)

| Campo | Padrão (ausente) | Efeito em cada `MeshStandardMaterial` do objeto |
|---|---|---|
| `roughness?: number` | sem mudança | multiplica a rugosidade do material original (fator e mapa); resultado limitado a [0, 1] |
| `metalness?: number` | sem mudança | multiplica a metalicidade original; limitada a [0, 1] |
| `normalScale?: number` | sem mudança | multiplica o `normalScale` original (força do relevo) |
| `envMapIntensity?: number` | sem mudança | intensidade do reflexo do ambiente no objeto |
| `aoMapIntensity?: number` | sem mudança | força da oclusão (`aoMap`) quando o modelo tem |
| `anisotropy?: number` | sem mudança | anisotropia das texturas do material (cor, normal, ORM) |

- Sem nenhum desses campos, `{ type: 'standard' }` continua sendo "o material original do modelo" (restaura o swap),
  como hoje. Com algum campo, o objeto recebe uma cópia ajustada do material original (preset compartilhado por
  material de origem × config, como `unlit`/`toon`), e `{ type: 'standard' }` sem campos desfaz.
- Materiais que não são `MeshStandardMaterial`/`MeshPhysicalMaterial` ficam intactos.

### Padrão da cena (`level.json`)

`materialDefaults?: { roughness?, metalness?, normalScale?, envMapIntensity?, aoMapIntensity?, anisotropy? }` no topo
da cena: aplicado aos nós de modelo (glb) que não têm `material` próprio nem overlay. O ajuste do objeto vence o da
cena. Ausente = nada muda.

Resolução: `withMaterialDefaults(defs)` (`src/scene/materialDefaults.ts`) preenche, em cada definição, o `material` dos
nós `model` sem `material` com `{ type: 'standard', ...materialDefaults }`. O overlay continua vencendo no build
(`overlay ?? nó`). Tem de rodar ANTES do `buildScene`: no host nativo a fusão estática agrupa por material dentro do
build, então um passo depois do build não alcançaria as malhas fundidas. Por ora o jogo chama
`withMaterialDefaults` antes do `buildScene`. Chamar dentro do `buildScene` exige mexer no `SceneBuilder.ts`
(mais de 1500 linhas, refatoração obrigatória pela SPEC-0668) e fica para uma mudança à parte.

### Export nativo

O modelo nativo `standard` precisa respeitar os valores ajustados (são propriedades comuns do material). Onde um campo
não tiver equivalente no host, o modelo recusa **só** quando o campo estiver ligado (o three desenha), contado no
censo; sem os campos, o WGSL e a classificação ficam idênticos.

## Consequências

- Sem os campos, nada muda: teste de igualdade (material, preset, WGSL nativo).
- O jogo dosa o PBR por objeto no Inspector e liga um padrão para a cena inteira.
- Custo: só a cópia de material por (origem × config); nenhuma amostra extra de textura.
