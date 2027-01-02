#include "post_params.h"

#include <cmath>
#include <cstring>

namespace webgpu {
namespace {

constexpr int kAoSamplesIndex = 2;
constexpr int kShaftSamplesIndex = 3;
constexpr int kSunFadeIndex = 2;
constexpr int kRadiusIndex = 1;

float clampSamples(float v, int maxSamples) {
  if (v < 1.0f) return 1.0f;
  const float rounded = std::round(v);
  return rounded > static_cast<float>(maxSamples) ? static_cast<float>(maxSamples) : rounded;
}

}  // namespace

bool sanitizePostParams(const float* data, size_t count, PostParamsUniform& out) {
  std::memset(&out, 0, sizeof(out));
  if (!data || count != kPostParamsFloats) return false;
  float* dst = reinterpret_cast<float*>(&out);
  for (size_t i = 0; i < kPostParamsFloats; i++) dst[i] = std::isfinite(data[i]) ? data[i] : 0.0f;
  // amostras só valem com o efeito ligado; desligado o bloco continua zerado
  if (out.ao[0] > 0.0f) out.ao[kAoSamplesIndex] = clampSamples(out.ao[kAoSamplesIndex], kMaxAoSamples);
  if (out.shafts[0] > 0.0f) {
    out.shafts[kShaftSamplesIndex] = clampSamples(out.shafts[kShaftSamplesIndex], kMaxShaftSamples);
  }
  // a contagem vira o laço do shader: nunca passa do array
  out.lensCount[0] = std::fmin(std::fmax(out.lensCount[0], 0.0f), static_cast<float>(kMaxLensDrops));
  return true;
}

PostChainPlan planPostChain(bool hasDepth, bool hasParams, const PostParamsUniform& p, float bloomStrength) {
  PostChainPlan plan;
  plan.post = hasDepth && hasParams;
  // Opt-in estrito: a pirâmide só é pulada com força 0 COM a cadeia ligada. Sem
  // ela (Port Hollow, tone-only do outdoorLighting) roda como antes, mesmo com 0.
  plan.bloom = bloomStrength > 0.0f || !plan.post;
  if (!plan.post) return plan;
  plan.ao = p.ao[0] > 0.0f && p.ao[kRadiusIndex] > 0.0f;
  plan.fog = p.fogColor[kFogDensityIndex] > 0.0f;
  // astro fora da tela ou atrás da câmera: o fator é 0 e os dois passes nem rodam
  plan.shafts = p.shafts[0] > 0.0f && p.camera[kSunFadeIndex] > 0.0f;
  plan.dof = p.dof[kDofBlurIndex] > 0.0f;
  return plan;
}

}  // namespace webgpu
