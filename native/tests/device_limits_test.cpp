// Limites do requestDevice (SPEC-0783): as contagens de binding por estágio
// sobem até o adapter, nunca abaixo do padrão da spec; o resto fica indefinido.
#include "../src/webgpu/device_limits.h"
#include "harness.h"

namespace tests {

void testDeviceLimitsRaiseToAdapter() {
  constexpr uint32_t kAdapterUniforms = 14;
  constexpr uint32_t kAdapterTextures = 128;
  WGPULimits adapter = WGPU_LIMITS_INIT;
  adapter.maxUniformBuffersPerShaderStage = kAdapterUniforms;
  adapter.maxSampledTexturesPerShaderStage = kAdapterTextures;
  adapter.maxSamplersPerShaderStage = kAdapterTextures;
  adapter.maxTextureDimension2D = kAdapterTextures;
  const WGPULimits out = webgpu::requiredBindingLimits(adapter);
  CHECK(out.maxUniformBuffersPerShaderStage == kAdapterUniforms);
  CHECK(out.maxSampledTexturesPerShaderStage == kAdapterTextures);
  CHECK(out.maxSamplersPerShaderStage == kAdapterTextures);
  // o que não é contagem de binding fica no padrão do wgpu
  CHECK(out.maxTextureDimension2D == WGPU_LIMIT_U32_UNDEFINED);
  CHECK(out.maxUniformBufferBindingSize == WGPU_LIMIT_U64_UNDEFINED);
}

void testDeviceLimitsNeverBelowSpec() {
  WGPULimits adapter = WGPU_LIMITS_INIT;
  adapter.maxUniformBuffersPerShaderStage = 1;
  const WGPULimits out = webgpu::requiredBindingLimits(adapter);
  CHECK(out.maxUniformBuffersPerShaderStage == webgpu::kSpecUniformBuffersPerStage);
  // adapter sem o campo (indefinido) também cai no padrão
  CHECK(out.maxStorageTexturesPerShaderStage == webgpu::kSpecStorageTexturesPerStage);
}

}  // namespace tests
