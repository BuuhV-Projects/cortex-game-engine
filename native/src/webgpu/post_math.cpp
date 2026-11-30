#include "post_math.h"

#include <algorithm>
#include <cmath>

namespace webgpu {
namespace {

constexpr float kHgExponent = 1.5f;

float clampExp(float v) { return std::clamp(v, -kFogMaxExponent, kFogMaxExponent); }

}  // namespace

float heightFogIntegral(float camY, float pointY, float distance, float density, float baseHeight, float falloff) {
  const float k = clampExp(falloff * (pointY - camY));
  const float start = density * std::exp(clampExp(-falloff * (camY - baseHeight)));
  const float shape = std::fabs(k) > kFogEpsilon ? (1.0f - std::exp(-k)) / k : 1.0f;
  return start * distance * shape;
}

float heightFogOpacity(float camY, float pointY, float distance, float density, float baseHeight, float falloff,
                       float maxOpacity) {
  const float integral = heightFogIntegral(camY, pointY, distance, density, baseHeight, falloff);
  return std::min(1.0f - std::exp(-integral), maxOpacity);
}

float scatterLobe(float cosTheta, float g) {
  const float num = (1.0f - g) * (1.0f - g);
  const float den = std::max(1.0f + g * g - 2.0f * g * cosTheta, kFogEpsilon);
  return std::clamp(std::pow(num / den, kHgExponent), 0.0f, 1.0f);
}

}  // namespace webgpu
