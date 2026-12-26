#include "post_math.h"

#include <algorithm>
#include <cmath>

namespace webgpu {
namespace {

constexpr float kHgExponent = 1.5f;
// Núcleo do AO: ângulo áureo (rad), inclinação máxima (z mínimo 0,1) e escala mínima.
constexpr float kGoldenAngle = 2.39996323f;
constexpr float kAoMaxTilt = 0.9f;
constexpr float kAoMinScale = 0.1f;
constexpr float kHalf = 0.5f;
constexpr float kSkyDepth = 1.0f;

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

float horizonFogAmount(float s, float sinHeight) {
  if (sinHeight <= 0.0f) return 0.0f;
  const float t = std::clamp(s / sinHeight, 0.0f, 1.0f);
  return 1.0f - t * t * (3.0f - 2.0f * t);
}

void buildAoKernel(int samples, float out[kAoKernelSize][4]) {
  const int n = std::clamp(samples, 1, kAoKernelSize);
  for (int i = 0; i < kAoKernelSize; i++) {
    for (int c = 0; c < 4; c++) out[i][c] = 0.0f;
  }
  for (int i = 0; i < n; i++) {
    const float u = (static_cast<float>(i) + kHalf) / static_cast<float>(n);
    const float z = 1.0f - u * kAoMaxTilt;
    const float r = std::sqrt(1.0f - z * z);
    const float phi = static_cast<float>(i) * kGoldenAngle;
    const float t = static_cast<float>(i + 1) / static_cast<float>(n);
    const float scale = kAoMinScale + (1.0f - kAoMinScale) * t * t;
    out[i][0] = r * std::cos(phi) * scale;
    out[i][1] = r * std::sin(phi) * scale;
    out[i][2] = z * scale;
  }
}

float aoBilateralWeight(float centerZ, float sampleZ) {
  return std::exp(-std::fabs(centerZ - sampleZ) * kAoBlurSharpness / std::max(std::fabs(centerZ), kFogEpsilon));
}

bool aoIsSky(float depth) { return depth >= kSkyDepth; }

namespace {

float smoothstep(float edge0, float edge1, float x) {
  const float t = std::clamp((x - edge0) / (edge1 - edge0), 0.0f, 1.0f);
  return t * t * (3.0f - 2.0f * t);
}

}  // namespace

float shaftMask(float depth, float distanceToSun, float luminance, float maxLuminance) {
  if (depth < kSkyDepth) return 0.0f;
  const float disc = 1.0f - smoothstep(kSunDiscInner, kSunDiscOuter, distanceToSun);
  const float halo = 1.0f - smoothstep(kShaftHaloInner, kShaftHaloOuter, distanceToSun);
  const float over = std::max(luminance - kShaftLumThreshold, 0.0f);
  return disc + (maxLuminance > 0.0f ? std::min(over, maxLuminance) : over) * halo;
}

float shaftSampleWeight(int i, float decay, float weight) {
  return weight * std::pow(decay, static_cast<float>(i));
}

float shaftValue(const float* samples, int count, float base, float decay, float weight) {
  if (count <= 0) return base;
  float sum = 0.0f;
  float w = weight;
  for (int i = 0; i < count; i++) {
    sum += samples[i] * w;
    w *= decay;
  }
  return kHalf * (sum / static_cast<float>(count)) * kShaftExposure + base;
}

float dofRadius(float distance, float focus, float range, float blur, float maxBlur) {
  const float d = std::max(distance, kDofMinDistance);
  const float off = d - focus;
  const float radius = std::min(blur * std::max(std::fabs(off) - range / 2, 0.0f) / d, maxBlur);
  return off < 0.0f ? -radius : radius;
}

}  // namespace webgpu
