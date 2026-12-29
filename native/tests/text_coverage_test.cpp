// Testes da máscara de texto (SPEC-0836): letra que passa da borda é recortada,
// não descartada, e o texto comum fica na mesma posição e no mesmo tamanho.
#include <cmath>
#include <fstream>
#include <iterator>
#include <string>
#include <vector>

#include "../src/shims/text_coverage.h"
#include "harness.h"

namespace tests {
namespace {

// Bebas Neue: o "Ĩ" recua -0,043 em nos dois lados e o "Å" passa 0,012 em do ascent.
const std::string kWideTilde = "\xC4\xA8";  // Ĩ
const std::string kTallRing = "\xC3\x85";   // Å
constexpr float kHudPx = 36.0f;
constexpr float kTitlePx = 92.0f;

const shims::UiFont* loadBebas() {
  std::ifstream file(CORTEX_UI_FONT_FIXTURE, std::ios::binary);
  shims::registerUiFont("BebasCoverage", {std::istreambuf_iterator<char>(file), {}});
  return shims::findExactUiFont("BebasCoverage");
}

// Há tinta nas colunas [from, to)?
bool hasInk(const shims::TextCoverage& mask, int from, int to) {
  for (int y = 0; y < mask.height; ++y)
    for (int x = from; x < to; ++x)
      if (mask.pixels[static_cast<size_t>(y) * mask.width + x]) return true;
  return false;
}

}  // namespace

void testTextCoverage() {
  using namespace shims;
  const UiFont* bebas = loadBebas();
  CHECK(bebas != nullptr);
  if (!bebas) return;

  // Passa à esquerda, abrindo o texto (o caso do "5 de 5").
  const int tildeAdvance = static_cast<int>(uiTextAdvance(*bebas, kWideTilde, kHudPx));
  const TextCoverage opening = rasterTextCoverage(*bebas, kWideTilde + " de", kHudPx);
  CHECK(hasInk(opening, 0, tildeAdvance));

  // Passa à direita, fechando o texto.
  const TextCoverage closing = rasterTextCoverage(*bebas, "de " + kWideTilde, kTitlePx);
  const int closingStart = static_cast<int>(uiTextAdvance(*bebas, "de ", kTitlePx)) + kTextPadLeft;
  CHECK(hasInk(closing, closingStart, closing.width));

  // Passa do topo.
  const TextCoverage tall = rasterTextCoverage(*bebas, kTallRing, kTitlePx);
  CHECK(hasInk(tall, 0, tall.width));

  // Texto comum: mesmas dimensões e o "H" pixel a pixel onde o stb o coloca.
  const TextCoverage plain = rasterTextCoverage(*bebas, "H", kHudPx);
  const float scale = stbtt_ScaleForMappingEmToPixels(&bebas->info, kHudPx);
  CHECK(plain.width == static_cast<int>(std::ceil(uiTextAdvance(*bebas, "H", kHudPx))) + kTextPadWidth);
  int x0, y0, x1, y1;
  stbtt_GetCodepointBitmapBox(&bebas->info, 'H', scale, scale, &x0, &y0, &x1, &y1);
  std::vector<unsigned char> expected(plain.pixels.size(), 0);
  stbtt_MakeCodepointBitmap(&bebas->info,
                            expected.data() + (plain.baseline + y0) * plain.width + kTextPadLeft + x0, x1 - x0,
                            y1 - y0, plain.width, scale, scale, 'H');
  CHECK(plain.pixels == expected);
}

}  // namespace tests
