// Oclusão de ambiente do host (SPEC-0791): núcleo de amostragem no hemisfério,
// blur bilateral (peso cai com a diferença de profundidade) e céu sem AO.
#include <cmath>
#include <string>

#include "../src/webgpu/post_math.h"
#include "../src/webgpu/post_params.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {

void testPostAoNucleoNoHemisferio() {
  constexpr int kSamples = 8;
  float k[webgpu::kAoKernelSize][4];
  webgpu::buildAoKernel(kSamples, k);
  float previous = 0.0f;
  for (int i = 0; i < kSamples; i++) {
    const float len = std::sqrt(k[i][0] * k[i][0] + k[i][1] * k[i][1] + k[i][2] * k[i][2]);
    CHECK(k[i][2] > 0.0f);           // hemisfério +z (lado da normal)
    CHECK(len <= 1.0f + 1e-5f);      // dentro do raio
    CHECK(len >= previous - 1e-5f);  // mais denso perto do centro
    previous = len;
  }
  CHECK(k[kSamples][2] == 0.0f);  // além das amostras: zerado
  // fora da faixa: limitado a 1..16 (o tamanho do array do WGSL)
  webgpu::buildAoKernel(99, k);
  CHECK(k[webgpu::kAoKernelSize - 1][2] > 0.0f);
  CHECK(webgpu::kAoKernelSize == webgpu::kMaxAoSamples);
}

void testPostAoBlurBilateralECeu() {
  const float center = -10.0f;
  CHECK(std::fabs(webgpu::aoBilateralWeight(center, center) - 1.0f) < 1e-6f);
  const float near = webgpu::aoBilateralWeight(center, -10.1f);
  const float far = webgpu::aoBilateralWeight(center, -12.0f);
  CHECK(near < 1.0f && far < near);  // peso cai com a diferença de profundidade
  CHECK(far < 0.01f);                // borda de objeto não vaza
  CHECK(webgpu::aoIsSky(1.0f));
  CHECK(!webgpu::aoIsSky(0.999f));
  const std::string wgsl = webgpu::buildAoWgsl();
  CHECK(wgsl.find("if (d >= SKY_DEPTH) { return vec4f(1.0); }") != std::string::npos);  // céu sem AO
  CHECK(wgsl.find("const BLUR_SHARPNESS : f32 = 40.0;") != std::string::npos);          // = kAoBlurSharpness
  // SPEC-0791: viés que cresce com a distância e normal pelo vizinho de menor diferença (faixas no chão plano)
  CHECK(wgsl.find("let bias = AO_BIAS * radius + AO_DEPTH_BIAS * abs(p.z);") != std::string::npos);
  CHECK(wgsl.find("abs(px.z - p.z) < abs(p.z - mx.z)") != std::string::npos);
  // amostra que projeta fora da tela é ignorada, não conta como oculta (SPEC-0802)
  CHECK(wgsl.find("if (any(suv < vec2f(0.0)) || any(suv > vec2f(1.0))) { continue; }") != std::string::npos);
  CHECK(wgsl.find("array<vec4f, 16>") != std::string::npos);                            // = kAoKernelSize
  CHECK(webgpu::buildPostCompositeWgsl().find("textureSample(aoTex, samp, uv).r") != std::string::npos);
}

}  // namespace tests
