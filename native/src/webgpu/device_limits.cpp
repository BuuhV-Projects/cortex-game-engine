#include "device_limits.h"

#include <algorithm>

namespace webgpu {
namespace {

uint32_t raised(uint32_t adapter, uint32_t spec) {
  if (adapter == WGPU_LIMIT_U32_UNDEFINED) return spec;
  return std::max(adapter, spec);
}

}  // namespace

WGPULimits requiredBindingLimits(const WGPULimits& adapter) {
  WGPULimits out = WGPU_LIMITS_INIT;
  out.maxUniformBuffersPerShaderStage =
      raised(adapter.maxUniformBuffersPerShaderStage, kSpecUniformBuffersPerStage);
  out.maxSampledTexturesPerShaderStage =
      raised(adapter.maxSampledTexturesPerShaderStage, kSpecSampledTexturesPerStage);
  out.maxSamplersPerShaderStage =
      raised(adapter.maxSamplersPerShaderStage, kSpecSamplersPerStage);
  out.maxStorageBuffersPerShaderStage =
      raised(adapter.maxStorageBuffersPerShaderStage, kSpecStorageBuffersPerStage);
  out.maxStorageTexturesPerShaderStage =
      raised(adapter.maxStorageTexturesPerShaderStage, kSpecStorageTexturesPerStage);
  return out;
}

}  // namespace webgpu
