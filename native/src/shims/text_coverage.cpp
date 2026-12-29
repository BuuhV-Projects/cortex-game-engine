#include "text_coverage.h"

#include <algorithm>
#include <cmath>

namespace shims {
namespace {

// Copia a letra (gw × gh) para a máscara, só a parte que cabe. Fica o maior
// valor: a caixa de uma letra não apaga a vizinha que ela sobrepõe.
// ponytail: corta a sobra (1-2 px nos corpos de HUD); título grande com corte
// visível pede máscara com sobra declarada ao JS (SPEC-0836).
void blendClipped(TextCoverage& mask, const std::vector<unsigned char>& glyph, int gw, int gh, int destX, int destY) {
  const int fromX = std::max(0, -destX), toX = std::min(gw, mask.width - destX);
  const int fromY = std::max(0, -destY), toY = std::min(gh, mask.height - destY);
  for (int y = fromY; y < toY; ++y) {
    unsigned char* row = mask.pixels.data() + static_cast<size_t>(destY + y) * mask.width;
    for (int x = fromX; x < toX; ++x) {
      unsigned char& pixel = row[destX + x];
      pixel = std::max(pixel, glyph[static_cast<size_t>(y) * gw + x]);
    }
  }
}

}  // namespace

TextCoverage rasterTextCoverage(const UiFont& font, const std::string& text, float sizePx) {
  const stbtt_fontinfo& face = font.info;
  // Escala por EM (não por ascent-descent): CSS `font-size: N px` mapeia o EM
  // da fonte pra N px. `ScaleForPixelHeight` (altura ascent-descent → N) daria
  // glifos ~15% MENORES que o DOM do Studio pro mesmo fontSize — texto do
  // export sairia menor. `ScaleForMappingEmToPixels` casa com o CSS/DOM.
  const float scale = stbtt_ScaleForMappingEmToPixels(&face, sizePx);
  int ascent = 0, descent = 0, lineGap = 0;
  stbtt_GetFontVMetrics(&face, &ascent, &descent, &lineGap);

  TextCoverage mask;
  mask.baseline = static_cast<int>(std::ceil(ascent * scale));
  mask.height = static_cast<int>(std::ceil((ascent - descent) * scale)) + 2;
  mask.width = static_cast<int>(std::ceil(uiTextAdvance(font, text, sizePx))) + kTextPadWidth;
  mask.pixels.assign(static_cast<size_t>(mask.width) * mask.height, 0);

  std::vector<unsigned char> glyph;  // caixa da letra atual (reaproveitada)
  float penX = kTextPadLeft;
  uint32_t previous = 0;
  for (size_t i = 0; i < text.size();) {
    const uint32_t cp = nextCodepoint(text, &i);
    if (previous)
      penX += scale * stbtt_GetCodepointKernAdvance(&face, static_cast<int>(previous), static_cast<int>(cp));
    int x0, y0, x1, y1;
    stbtt_GetCodepointBitmapBox(&face, static_cast<int>(cp), scale, scale, &x0, &y0, &x1, &y1);
    const int gw = x1 - x0, gh = y1 - y0;
    const int destX = static_cast<int>(penX) + x0;
    const int destY = mask.baseline + y0;
    if (gw > 0 && gh > 0) {
      glyph.assign(static_cast<size_t>(gw) * gh, 0);
      stbtt_MakeCodepointBitmap(&face, glyph.data(), gw, gh, gw, scale, scale, static_cast<int>(cp));
      blendClipped(mask, glyph, gw, gh, destX, destY);
    }
    int advance = 0, bearing = 0;
    stbtt_GetCodepointHMetrics(&face, static_cast<int>(cp), &advance, &bearing);
    penX += advance * scale;
    previous = cp;
  }
  return mask;
}

}  // namespace shims
