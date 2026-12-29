// Cobertura (1 canal) de uma linha de texto da UI (SPEC-0836). Sem NAPI:
// testável no cortex_host_tests; o binding (text_raster.cpp) só converte pra RGBA.
#pragma once

#include <string>
#include <vector>

#include "font_registry.h"

namespace shims {

// Folga da máscara: 1 px à esquerda e 2 px na largura. Contrato com o JS
// (RASTER_PAD_* em js/src/shims/canvas2d/text.js) — mude os dois juntos.
constexpr int kTextPadLeft = 1;
constexpr int kTextPadWidth = 2;

struct TextCoverage {
  int width = 0;
  int height = 0;
  int baseline = 0;  // linha de base, em px a partir do topo
  std::vector<unsigned char> pixels;
};

// Rasteriza `text` (UTF-8, uma linha) em `sizePx` (escala por EM, com kerning).
// O que passa da máscara é recortado; a letra nunca some inteira.
TextCoverage rasterTextCoverage(const UiFont& font, const std::string& text, float sizePx);

}  // namespace shims
