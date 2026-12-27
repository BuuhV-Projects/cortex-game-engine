# SPEC-0831 - Pacote de modelos: manifesto, export e aviso de falta

**Data:** 2026-12-27
**Status:** implementado
**Relacionado:** ADR-0640, SPEC-0641 (pacotes), SPEC-0775 (pacote de animações)

## Contexto

O cenário pronto de um jogo pode ser um GLB de dezenas de MB, refeito a cada ajuste de arte. No git do jogo, cada versão soma o arquivo
inteiro ao histórico: o primeiro jogo a sofrer isso chegou a 543 MB com um modelo de 89 MB, perto do limite de 100 MiB por arquivo do GitHub.
O mecanismo de pacotes já resolve isso para texturas e animações (binário no zip do Release, versão exata no `cortex.json`), mas a SPEC-0641
deixou modelos fora: o manifesto os recusa e o export descarta todo `.glb` de `assets/packages/`.

## Decisão

### 1. Manifesto: `kind: "models"`

```json
{
  "schema": 1, "id": "meu-jogo-models", "kind": "models", "name": "Meu jogo: modelos", "version": "1.0.0",
  "license": { "spdx": "LicenseRef-Proprietary", "redistributable": false },
  "models": [{ "id": "caverna", "name": "Caverna", "glb": "caverna.glb" }]
}
```

- `models` tem ao menos um item; cada um é `{ id, name, glb }`, com o mesmo formato da biblioteca de animações.
- Cada tipo traz só a própria lista: materiais, animações ou modelos.
- Instalar, conferir o SHA-256 e trocar a pasta não mudam: o instalador não olha o tipo.

### 2. Uso no jogo

O nó cita o caminho, como qualquer modelo: `"url": "assets/packages/meu-jogo-models/caverna.glb"`. A versão fica só no `cortex.json`, e trocar
de versão não mexe na cena.

### 3. Export

- Entra no export o `.glb` de pacote citado pelo caminho `assets/packages/<id>/<arquivo>.glb` em cena, overlay ou código. Os outros ficam fora,
  como os materiais não usados.
- A procura passa a incluir os `.json` soltos na raiz de `assets/` (o overlay `assets/scene-data.json` mora lá) e a ignorar `.cortex/`, que é cache.
  Vale também para os materiais.
- Citação de modelo em comentário ou em teste (`tests/` na raiz e `*.test.*`) não conta: não vai no jogo e não pode derrubar o export.
- Modelo citado que não está instalado **para o export**, com o nome do arquivo e o que fazer. Sem isso o jogo sairia sem o cenário, em silêncio.

### 4. Studio

A lista de pacotes mostra quantos modelos o pacote traz, e o título deixa de dizer que são só de textura.

## Consequências

- Pacotes de textura e de animações não mudam. Um `.glb` de pacote que o jogo já citasse pelo caminho passa a entrar no export; antes sumia.
- Fora do escopo: áudio em pacote, instalar pela linha de comando e publicar pacote pelo Studio.
- O caminho do modelo é literal, sem `%20`. A extensão vale em qualquer caixa, como nas animações.
- Testes: manifesto (aceita, recusa sem modelo e com lista de outro tipo), procura e filtro do export, falta de instalação, e nome inexistente nos scripts do export (`tests/native/export-scripts-names.test.ts`): eles não passam pelo typecheck.
