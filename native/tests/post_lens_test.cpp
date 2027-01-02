// Gotas na lente no host (SPEC-0842): layout igual ao do JS, teto da contagem e o lugar no composite.
#include <cstddef>
#include <string>

#include "../src/webgpu/post_params.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {

void testPostLensLayout() {
  constexpr size_t kLensCount = 92;  // POST_PARAMS.LENS_COUNT do JS
  constexpr size_t kLens = 96;       // POST_PARAMS.LENS do JS
  CHECK(offsetof(webgpu::PostParamsUniform, lensCount) == kLensCount * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, lens) == kLens * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, lensTail) == 160 * sizeof(float));  // POST_PARAMS.LENS_TAIL
  float data[webgpu::kPostParamsFloats] = {};
  webgpu::PostParamsUniform p{};
  data[kLensCount] = 999.0f;
  CHECK(webgpu::sanitizePostParams(data, webgpu::kPostParamsFloats, p));
  CHECK(p.lensCount[0] == static_cast<float>(webgpu::kMaxLensDrops));
  data[kLensCount] = -3.0f;
  CHECK(webgpu::sanitizePostParams(data, webgpu::kPostParamsFloats, p) && p.lensCount[0] == 0.0f);
}

void testPostLensWgsl() {
  const std::string post = webgpu::buildPostCompositeWgsl();
  CHECK(post.find("lens : array<vec4f, 16>") != std::string::npos);  // = kMaxLensDrops
  CHECK(post.find("let sceneUv = underwaterUv(lens.xy);") != std::string::npos);
  CHECK(post.find(webgpu::kLensAnchor) == std::string::npos);
  // a UI fica de fora: continua na UV original
  CHECK(post.find("textureSample(uiTex, samp, in.uv)") != std::string::npos);
  CHECK(webgpu::buildHdrCompositeWgsl().find("lensDrops") == std::string::npos);
}

}  // namespace tests
