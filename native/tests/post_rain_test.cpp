// Chuva no host (SPEC-0844): layout igual ao do JS e lugar no composite.
#include <cstddef>
#include <string>

#include "../src/webgpu/post_params.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {

void testPostRain() {
  constexpr size_t kRain = 176;        // POST_PARAMS.RAIN do JS
  constexpr size_t kRainZones = 196;   // RAIN + RAIN_DATA.ZONES
  CHECK(offsetof(webgpu::PostParamsUniform, rainA) == kRain * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, rainZones) == kRainZones * sizeof(float));
  const std::string post = webgpu::buildPostCompositeWgsl();
  // por fora do `postScene`, que já fez neblina e desfoque
  CHECK(post.find("rainOver(postScene(scene, sceneUv), sceneUv) + bloomC") != std::string::npos);
  CHECK(post.find("rainZones : array<mat4x4f, 4>") != std::string::npos);
  CHECK(webgpu::buildHdrCompositeWgsl().find("rain") == std::string::npos);
}

}  // namespace tests
