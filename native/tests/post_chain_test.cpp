// Cadeia de pós do host (SPEC-0790): layout dos params do quadro, plano de
// passes por combinação e a prova de que o composite SEM a cadeia é o de antes.
#include <cstddef>
#include <limits>

#include "../src/webgpu/post_params.h"
#include "../src/webgpu/post_shaders.h"
#include "harness.h"

namespace tests {
namespace {

// Hash FNV-1a de `kUnderwaterWgsl + kHdrBlitShader` ANTES da cadeia (SPEC-0790):
// sem efeito de profundidade o composite tem de ser byte a byte este.
constexpr unsigned long long kHdrCompositeHashAntes = 0xad1d3424fc7915afULL;

// Índices (em floats) do POST_PARAMS do JS (src/core/postfx/postParams.ts).
constexpr size_t kCamera = 32;
constexpr size_t kAo = 44;
constexpr size_t kFogColor = 48;
constexpr size_t kShafts = 60;
constexpr size_t kShaftsColor = 64;
constexpr size_t kProjection = 68;
constexpr size_t kHorizonFog = 84;

webgpu::PostParamsUniform ligado() {
  webgpu::PostParamsUniform p{};
  p.camera[2] = 1.0f;  // astro na tela
  p.ao[0] = 1.0f;
  p.ao[1] = 1.0f;
  p.fogColor[webgpu::kFogDensityIndex] = 0.02f;
  p.shafts[0] = 1.0f;
  return p;
}

}  // namespace

void testPostParamsLayoutESaneamento() {
  CHECK(offsetof(webgpu::PostParamsUniform, camera) == kCamera * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, ao) == kAo * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, fogColor) == kFogColor * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, shafts) == kShafts * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, shaftsColor) == kShaftsColor * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, projection) == kProjection * sizeof(float));
  CHECK(offsetof(webgpu::PostParamsUniform, horizonFog) == kHorizonFog * sizeof(float));

  float data[webgpu::kPostParamsFloats] = {};
  data[kCamera] = 0.1f;
  data[kCamera + 1] = std::numeric_limits<float>::quiet_NaN();
  data[kAo] = 1.0f;
  data[kAo + 2] = 99.0f;  // amostras acima do teto
  data[kShafts] = 1.0f;
  data[kShafts + 3] = 0.0f;  // amostras abaixo de 1
  webgpu::PostParamsUniform out{};
  CHECK(webgpu::sanitizePostParams(data, webgpu::kPostParamsFloats, out));
  CHECK(out.camera[0] == 0.1f);
  CHECK(out.camera[1] == 0.0f);  // NaN vira 0
  CHECK(out.ao[2] == static_cast<float>(webgpu::kMaxAoSamples));
  CHECK(out.shafts[3] == 1.0f);
  // tamanho fora do layout: recusado e zerado
  CHECK(!webgpu::sanitizePostParams(data, webgpu::kPostParamsFloats - 1, out));
  CHECK(out.ao[0] == 0.0f);
  CHECK(!webgpu::sanitizePostParams(nullptr, 0, out));
}

void testPostChainPlanoPorCombinacao() {
  const webgpu::PostParamsUniform p = ligado();
  // sem profundidade ou sem params: só o bloom, que roda como antes (até com força 0)
  webgpu::PostChainPlan plan = webgpu::planPostChain(false, true, p, 0.8f);
  CHECK(!plan.post && !plan.ao && !plan.fog && !plan.shafts && plan.bloom);
  plan = webgpu::planPostChain(true, false, p, 0.0f);
  CHECK(!plan.post && plan.bloom);
  CHECK(webgpu::planPostChain(false, false, p, 0.0f).bloom);
  // tudo ligado
  plan = webgpu::planPostChain(true, true, p, 0.8f);
  CHECK(plan.post && plan.ao && plan.fog && plan.shafts && plan.bloom);
  // bloom com força 0 só é pulado com a cadeia ligada (SPEC-0790, opt-in)
  CHECK(!webgpu::planPostChain(true, true, p, 0.0f).bloom);
  // cada efeito desliga sozinho pelo próprio bloco
  webgpu::PostParamsUniform q = p;
  q.ao[0] = 0.0f;
  q.fogColor[webgpu::kFogDensityIndex] = 0.0f;
  plan = webgpu::planPostChain(true, true, q, 0.0f);
  CHECK(plan.post && !plan.ao && !plan.fog && plan.shafts);
  q.camera[2] = 0.0f;  // astro fora da tela: os raios nem rodam
  CHECK(!webgpu::planPostChain(true, true, q, 0.0f).shafts);
}

void testPostCompositeWgslSemCadeiaIgualAoDeAntes() {
  CHECK(webgpu::fnv1a64(webgpu::buildHdrCompositeWgsl()) == kHdrCompositeHashAntes);
  const std::string post = webgpu::buildPostCompositeWgsl();
  CHECK(!post.empty());  // a âncora existe uma vez só
  CHECK(post.find(webgpu::kPostAnchor) == std::string::npos);
  CHECK(post.find("postScene(scene, sceneUv)") != std::string::npos);
  CHECK(post.find("@binding(6) var depthTex") != std::string::npos);
}

}  // namespace tests
