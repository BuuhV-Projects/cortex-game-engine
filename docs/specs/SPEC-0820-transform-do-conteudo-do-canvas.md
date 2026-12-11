# SPEC-0820 - Transform do conteúdo do `UiCanvas`

**Data:** 2026-12-11
**Status:** implementado
**Decisão:** ADR-0819

## Contexto

Ver ADR-0819: o radar redesenhava e re-subia um canvas a cada passo só para girar e escalar uma arte que não muda.

## Decisão

### API

```ts
/** Afim 2D no formato do CSS `matrix(a, b, c, d, e, f)`. */
type UiAffine = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

class UiCanvas {
  contentTransform: UiAffine | null; // padrão null
  mipmaps: boolean;                  // padrão false
}
```

- `contentTransform` leva o pixel `(px, py)` do bitmap (origem no canto de cima à esquerda, `canvas.width/height`) ao
  pixel `(x, y)` do **conteúdo** do widget (o retângulo do widget menos a borda, origem no canto de cima à esquerda, em
  px de design): `x = a·px + c·py + e`, `y = b·px + d·py + f`. É a mesma conta do CSS `matrix()` com
  `transform-origin: 0 0`.
- `null` = o bitmap esticado no conteúdo (o de sempre).
- Com transform, o que sai do conteúdo é cortado pelo retângulo e pelo `cornerRadius` (raio = meio lado dá um
  círculo), e o pedaço do conteúdo que o bitmap não cobre fica transparente.
- Afim sem inversa (determinante 0) não desenha o bitmap.
- `mipmaps` liga a cadeia de mips da textura (filtro trilinear). Só vale ao criar a textura: trocar depois recria a
  textura no próximo `sync` (como um bitmap redimensionado).
- Trocar `contentTransform` pelo `set()` marca o widget sujo; o backend recalcula a UV, sem subir pixels.

### Conta da UV (backend renderer e UI nativa)

`uiCanvasUvRows(transform, W, H, bw, bh, out)` (`uiCanvasUv.ts`, pura): com o conteúdo `W × H`, o bitmap `bw × bh` e a
UV do quad `(u, v)` (`v = 1` em cima, como o `PlaneGeometry`), o pixel do conteúdo é `x = u·W`, `y = (1 − v)·H`; o do
bitmap é a inversa da afim aplicada a `(x, y)`; a UV da textura (`flipY`, como a `CanvasTexture`) é
`tu = px / bw`, `tv = 1 − py / bh`. Tudo junto dá duas linhas: `tu = r0 · (u, v, 1)`, `tv = r1 · (u, v, 1)`. Sem
transform as linhas são a identidade `(1, 0, 0)`, `(0, 1, 0)`.

### Backend renderer (`RendererUiBackend`)

- O quad do canvas usa o material `makeCanvasMaterial` (`uiCanvasMaterial.ts`): amostra na UV das duas linhas, corta
  pelo SDF do `cornerRadius` (o mesmo da imagem) e, com transform, zera o alfa fora de `[0, 1]²`. Opacidade por
  uniform.
- O código do quad do canvas sai do `RendererUiBackend.ts` para `uiCanvasVisual.ts` (limite de 500 linhas).
- `mipmaps`: `generateMipmaps = true` e `minFilter = LinearMipmapLinearFilter`.

### UI nativa (`?nativeUi=1`, SPEC-0616)

- O registro de cada quad ganha um `vec4` (`QUAD_UV2_AT`, local 10): `uvXform` passa a ser a linha `r0` e a nova
  linha `r1`, com o corte fora do bitmap no `w` de `r1`. Caixa, texto e imagem "cover" escrevem o `repeat/offset` como
  as duas linhas (`r0 = (rx, 0, ox)`, `r1 = (0, ry, oy)`), o mesmo resultado de antes.
- O canvas é lido pelo `UI_IMAGE_KEY` do material novo (corta pelo raio, como a imagem).

### Backend DOM

- Canvas sem transform: o nó continua sendo o próprio canvas.
- Com transform: o nó é uma `div` (`overflow: hidden`, `border-radius`, borda) com o canvas dentro, `position:
  absolute`, `left/top` 0, `width/height` do bitmap e `transform: matrix(a, b, c, d, e, f)` com `transform-origin: 0
  0`. Trocar entre com e sem transform recria o nó.

### Testes

- `tests/ui/uiCanvasUv.test.ts`: identidade, escala, giro de 90°, translação e afim sem inversa contra a conta à mão.
- `tests/ui/uiCanvasTransform.test.ts`: o backend renderer põe as linhas no material e não re-sobe a textura ao trocar
  só o transform; os registros nativos de caixa, imagem e canvas; o nó do DOM com a `div` e o `matrix(...)`.
