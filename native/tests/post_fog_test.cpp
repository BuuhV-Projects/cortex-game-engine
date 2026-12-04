// Neblina de altura do host (SPEC-0792): os mesmos casos e valores do
// tests/core/postfx/heightFogMath.test.ts — paridade de fórmula com o navegador.
#include <cmath>

#include "../src/webgpu/post_math.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {
namespace {

constexpr float kEps = 1e-4f;
constexpr float kFalloff = 0.1f;

bool near(float a, float b) { return std::fabs(a - b) < kEps; }

float opacity(float camY, float pointY, float dist, float density, float maxOpacity = 1.0f) {
  return webgpu::heightFogOpacity(camY, pointY, dist, density, 0.0f, kFalloff, maxOpacity);
}

}  // namespace

void testPostFogCasosDoJs() {
  CHECK(opacity(0, -10, 100, 0) == 0.0f);                // densidade 0
  CHECK(near(opacity(0, 0, 30, 0.02f), 0.45119f));       // horizontal na base = exponencial simples
  CHECK(near(opacity(0, -10, 20, 0.05f), 0.82063f));     // abaixo da base: mais denso
  CHECK(near(opacity(0, 10, 20, 0.05f), 0.46854f));      // acima: mais ralo
  CHECK(near(opacity(5, 5, 30, 0.02f), 0.30505f));       // câmera acima da base
  CHECK(opacity(0, 0, 1000, 0.05f, 0.8f) == 0.8f);       // maxOpacity
  CHECK(std::isfinite(opacity(-2000, 0, 5000, 1.0f)));   // expoente limitado: sem inf/NaN
}

void testPostFogLobo() {
  CHECK(near(webgpu::scatterLobe(1, 0.6f), 1.0f));
  CHECK(near(webgpu::scatterLobe(-1, 0.6f), 0.015625f));
  CHECK(webgpu::scatterLobe(0.5f, 0.6f) > webgpu::scatterLobe(0, 0.6f));
  CHECK(near(webgpu::scatterLobe(-1, 0), 1.0f));
}

void testPostFogNoWgslDoComposite() {
  const std::string wgsl = webgpu::buildPostCompositeWgsl();
  // a mesma fórmula: integral analítica, lóbulo e o ramo uniforme pela densidade
  CHECK(wgsl.find("fn fogIntegral") != std::string::npos);
  CHECK(wgsl.find("fn scatterLobe") != std::string::npos);
  CHECK(wgsl.find("if (pfx.fogColor.w > 0.0)") != std::string::npos);
  CHECK(wgsl.find("const FOG_MAX_EXP : f32 = 80.0;") != std::string::npos);
}

// Névoa do horizonte (SPEC-0815): os casos do tests/core/postfx/horizonFogMath.test.ts.
void testPostHorizonFog() {
  constexpr float kSin8 = 0.139173f;  // seno de 8°
  CHECK(webgpu::horizonFogAmount(0, kSin8) == 1.0f);           // no horizonte
  CHECK(webgpu::horizonFogAmount(-0.3f, kSin8) == 1.0f);       // abaixo dele
  CHECK(webgpu::horizonFogAmount(0.5f, kSin8) == 0.0f);        // acima da faixa
  CHECK(near(webgpu::horizonFogAmount(kSin8 / 2, kSin8), 0.5f));  // meio da faixa
  CHECK(webgpu::horizonFogAmount(0, 0) == 0.0f);               // desligada
  const std::string wgsl = webgpu::buildPostCompositeWgsl();
  CHECK(wgsl.find("fn horizonFog") != std::string::npos);
  CHECK(wgsl.find("if (pfx.horizonFog.w > 0.0)") != std::string::npos);
  CHECK(wgsl.find("horizonFog : vec4f") != std::string::npos);
}

}  // namespace tests
