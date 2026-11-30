// Raios de sol/lua do host (SPEC-0793): máscara de céu em volta do astro e os
// pesos do desfoque radial (decaimento), na conta do `radialBlur` do three.
#include <cmath>
#include <string>

#include "../src/webgpu/post_math.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {
namespace {

constexpr float kEps = 1e-5f;
constexpr float kSky = 1.0f;
constexpr float kGround = 0.5f;

}  // namespace

void testPostGodraysMascaraDeCeu() {
  CHECK(webgpu::shaftMask(kGround, 0.0f, 10.0f) == 0.0f);  // chão/objeto: nunca entra
  CHECK(std::fabs(webgpu::shaftMask(kSky, 0.0f, 0.0f) - 1.0f) < kEps);  // no disco do astro
  CHECK(webgpu::shaftMask(kSky, webgpu::kSunDiscOuter, 0.0f) == 0.0f);  // fora do disco, céu escuro
  const float mid = webgpu::shaftMask(kSky, (webgpu::kSunDiscInner + webgpu::kSunDiscOuter) / 2, 0.0f);
  CHECK(mid > 0.0f && mid < 1.0f);
  // céu HDR acima do limiar entra perto do astro (halo, SPEC-0801) e não longe dele (luzes de cidade)
  const float brightSky = webgpu::kShaftLumThreshold + 0.5f;
  CHECK(std::fabs(webgpu::shaftMask(kSky, webgpu::kShaftHaloInner, brightSky) - 0.5f) < kEps);
  CHECK(webgpu::shaftMask(kSky, webgpu::kShaftHaloOuter, brightSky) == 0.0f);
  CHECK(webgpu::shaftMask(kSky, 1.0f, brightSky) == 0.0f);
  // teto da luminância (SPEC-0803): sem ele o sol de um HDRI passa inteiro; com ele o termo para no teto e o
  // disco continua somando
  constexpr float kHdrSun = 25000.0f;
  constexpr float kCap = 4.0f;
  CHECK(std::fabs(webgpu::shaftMask(kSky, 0.0f, kHdrSun) - (1.0f + kHdrSun - webgpu::kShaftLumThreshold)) < 1.0f);
  CHECK(webgpu::shaftMask(kSky, 0.0f, kHdrSun, 0.0f) == webgpu::shaftMask(kSky, 0.0f, kHdrSun));
  CHECK(std::fabs(webgpu::shaftMask(kSky, 0.0f, kHdrSun, kCap) - (1.0f + kCap)) < kEps);
  CHECK(webgpu::shaftMask(kSky, 0.0f, brightSky, kCap) == webgpu::shaftMask(kSky, 0.0f, brightSky));  // abaixo do teto
  CHECK(webgpu::shaftMask(kGround, 0.0f, kHdrSun, kCap) == 0.0f);
  const std::string wgsl = webgpu::buildGodraysWgsl();
  CHECK(wgsl.find("if (depth < SKY_DEPTH) { return 0.0; }") != std::string::npos);
  CHECK(wgsl.find("const SHAFT_EXPOSURE : f32 = 5.0;") != std::string::npos);  // = kShaftExposure
  CHECK(wgsl.find("const SHAFT_HALO_INNER : f32 = 0.15;") != std::string::npos);  // = kShaftHaloInner
  CHECK(wgsl.find("const SHAFT_HALO_OUTER : f32 = 0.35;") != std::string::npos);  // = kShaftHaloOuter
  CHECK(wgsl.find("select(over, min(over, maxLum), maxLum > 0.0)") != std::string::npos);
  CHECK(wgsl.find("pfx.shaftsColor.w") != std::string::npos);
}

void testPostGodraysPesosDoDesfoque() {
  constexpr float kDecay = 0.9f;
  constexpr float kWeight = 0.5f;
  CHECK(std::fabs(webgpu::shaftSampleWeight(0, kDecay, kWeight) - kWeight) < kEps);
  float previous = webgpu::shaftSampleWeight(0, kDecay, kWeight);
  for (int i = 1; i < 8; i++) {
    const float w = webgpu::shaftSampleWeight(i, kDecay, kWeight);
    CHECK(w < previous);  // cada amostra mais longe do pixel pesa menos
    previous = w;
  }
  // máscara uniforme 1: 0,5·(Σ w·decayⁱ / n)·exposição + base
  constexpr int kCount = 4;
  const float ones[kCount] = {1, 1, 1, 1};
  const float sum = kWeight * (1 + kDecay + kDecay * kDecay + kDecay * kDecay * kDecay);
  const float expected = 0.5f * (sum / kCount) * webgpu::kShaftExposure + 1.0f;
  CHECK(std::fabs(webgpu::shaftValue(ones, kCount, 1.0f, kDecay, kWeight) - expected) < kEps);
  CHECK(webgpu::shaftValue(ones, 0, 0.25f, kDecay, kWeight) == 0.25f);
  CHECK(webgpu::buildPostCompositeWgsl().find("pfx.shafts.x * pfx.camera.z") != std::string::npos);
}

}  // namespace tests
