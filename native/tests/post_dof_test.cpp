// Desfoque de profundidade do host (SPEC-0826): fórmula do raio com os MESMOS casos
// do vitest (tests/core/postfx/depthOfField.test.ts), layout, plano e constantes do WGSL.
#include <cmath>
#include <cstddef>
#include <string>

#include "../src/webgpu/post_math.h"
#include "../src/webgpu/post_params.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {

void testPostDofRaioIgualAoDoJs() {
  struct Case {
    float distance, focus, range, blur, maxBlur, expected;
  };
  constexpr Case kCases[] = {
      {2.6f, 2.6f, 0, 0.012f, 0.02f, 0},      {5.2f, 2.6f, 0, 0.012f, 0.02f, 0.006f},
      {1.3f, 2.6f, 0, 0.012f, 0.02f, -0.012f}, {0.1f, 2.6f, 0, 0.012f, 0.02f, -0.02f},
      {3, 2.6f, 1, 0.012f, 0.02f, 0},         {2.2f, 2.6f, 1, 0.012f, 0.02f, 0},
      {5.2f, 2.6f, 1, 0.012f, 0.02f, 0.004846154f}, {0, 2.6f, 0, 0.012f, 0.02f, -0.02f},
      {1e6f, 2.6f, 0, 0.012f, 0.02f, 0.012f},
  };
  constexpr float kEps = 1e-6f;
  for (const Case& c : kCases) {
    CHECK(std::fabs(webgpu::dofRadius(c.distance, c.focus, c.range, c.blur, c.maxBlur) - c.expected) < kEps);
  }
}

void testPostDofLayoutEPlano() {
  constexpr size_t kDof = 88;  // POST_PARAMS.DOF do JS
  CHECK(offsetof(webgpu::PostParamsUniform, dof) == kDof * sizeof(float));
  webgpu::PostParamsUniform p{};
  CHECK(!webgpu::planPostChain(true, true, p, 0.0f).dof);
  p.dof[webgpu::kDofBlurIndex] = 0.01f;
  CHECK(webgpu::planPostChain(true, true, p, 0.0f).dof);
  CHECK(!webgpu::planPostChain(false, true, p, 0.0f).dof);  // sem profundidade não há desfoque
}

void testPostDofWgsl() {
  const std::string dof = webgpu::buildDofWgsl();
  for (const char* entry : {"fn fsPrepare(", "fn fsTileFine(", "fn fsTile(", "fn fsFar(", "fn fsNear(", "fn foggedScene(", "fn dofRadius("}) {
    CHECK(dof.find(entry) != std::string::npos);
  }
  CHECK(dof.find("const DOF_TILE : i32 = 32;") != std::string::npos);  // = kDofTile
  CHECK(dof.find("const DOF_MIN_DISTANCE : f32 = 1e-3;") != std::string::npos);  // = kDofMinDistance
  CHECK(dof.find("const DOF_TILE_FINE : i32 = 8;") != std::string::npos);  // = kDofTileFine
  static_assert(webgpu::kDofTile % webgpu::kDofTileFine == 0, "o bloco é múltiplo do passo intermediário");
  CHECK(webgpu::kDofMaxHeight == 540);  // = DOF_MAX_HEIGHT do JS
  // no composite: depois da neblina, antes dos raios
  const std::string post = webgpu::buildPostCompositeWgsl();
  const size_t fog = post.find("var c = foggedScene(scene, uv);");
  const size_t blur = post.find("c = depthOfField(c, uv);");
  const size_t shafts = post.find("textureSample(shaftsTex");
  CHECK(fog != std::string::npos && blur != std::string::npos && shafts != std::string::npos);
  CHECK(fog < blur && blur < shafts);
}

}  // namespace tests
