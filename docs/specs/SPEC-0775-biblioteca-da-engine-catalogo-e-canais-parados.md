# SPEC 0775 - Biblioteca da engine: referência `engine:`, catálogo e canais parados

**Data:** 2026-11-29
**Status:** implementado
**Relacionado:** ADR-0774, SPEC-0772, ADR-0771

## Contexto

O ADR-0774 põe a biblioteca de mocap em `kits/anim-library/`. Esta spec define como as ferramentas a referenciam, o
catálogo que o `anim_import_fbx` passa a gravar e o que ele deixa de fora do GLB.

## Decisão

### 1. Referência `engine:<nome>`

- `engine:<nome>` resolve para `<kits>/anim-library/<nome>.glb`, com `<nome>` só de letras, números, `_` e `-`.
- Vale onde o GLB é só lido: `glb` do `anim_skeleton` e `baseGlb` do `anim_write_clip`.
- Onde o GLB é gravado ou renderizado a partir do projeto (`glb` do `anim_write_clip`, `anim_rig`, `anim_preview`),
  `engine:` é recusado.
- Sem a pasta de kits (servidor fora do Studio e sem `CORTEX_RESOURCES`) ou sem o arquivo, o erro diz qual caminho
  foi procurado.

### 2. Catálogo

O `anim_import_fbx` grava `<saída sem .glb>.json` ao lado do GLB:

```json
{ "clips": [{ "name": "Waving", "type": "Gestos", "duration": 0.57, "hipsMin": 0.99, "travel": 0.02 }] }
```

- `type`: a primeira subpasta do FBX dentro de `dir`, sem o prefixo numérico (`02_Gestos` → `Gestos`); na raiz, `""`.
- `duration`: segundos.
- `hipsMin`: a menor altura do quadril no clipe, como fração da altura no descanso. Perto de 1 é em pé; por volta de
  0,5 a 0,8 é sentado ou agachado; abaixo de 0,4 é no chão. Serve para não confundir `Talking` em pé com sentado: a
  busca do Mixamo devolve os dois com o mesmo nome.
- `travel`: o maior deslocamento horizontal do quadril em relação ao começo do clipe, em metros. Perto de 0 é no
  lugar.
- O GLB e o catálogo são gravados em arquivos temporários e só depois trocados, o catálogo primeiro. Isso cobre a
  falha de **escrita** (disco cheio, erro no meio do arquivo): nada é trocado. Não é uma troca atômica dos dois: se
  a segunda troca de nome falhar, o catálogo novo fica ao lado do GLB antigo. É raro, e rodar a ferramenta de novo
  conserta; na biblioteca da engine, o teste que compara catálogo e GLB acusa.
- O quadril é o nó cujo nome, sem prefixo e pontuação, é `hips`. Sem ele, `hipsMin` e `travel` não entram.

### 3. Canais parados

Um clipe do Mixamo traz posição e escala para os 65 ossos, quase todas constantes. Ao montar a biblioteca:

- canal cujos quadros são todos iguais ao valor de descanso do nó **não entra**;
- canal constante mas diferente do descanso fica com dois quadros (o primeiro e o último instante);
- os outros ficam como vieram.

O retarget (SPEC-0772) usa o giro de cada osso e a posição do quadril, então o resultado no personagem não muda.

### 4. `kits/anim-library/`

- `mixamo.glb` e `mixamo.json`: 95 clipes em 16 tipos, gerados pelo `anim_import_fbx`.
- `NOTICE.md`: origem (Mixamo, Adobe), a data, como a biblioteca foi gerada e a observação de licença do ADR-0774.

## Consequências

- O catálogo é gerado junto do GLB: editar um sem o outro os deixa fora de sincronia. Regerar é rodar o
  `anim_import_fbx` de novo.
- `hipsMin` e `travel` são medidas, não rótulos: quem lê decide o corte.
- Biblioteca montada antes desta spec não tem catálogo nem os canais enxutos; continua funcionando como `baseGlb`.
