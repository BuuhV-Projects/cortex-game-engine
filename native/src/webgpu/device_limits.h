// device_limits — a conta PURA dos limites que o host pede no requestDevice
// (SPEC-0783). Sem chamadas ao wgpu: o device.cpp lê o adapter e passa aqui.
#pragma once

#include <webgpu/webgpu.h>

namespace webgpu {

// Padrões da spec WebGPU para as contagens de binding por estágio: um adapter
// que reporte menos fica no padrão (o comportamento de antes).
constexpr uint32_t kSpecUniformBuffersPerStage = 12;
constexpr uint32_t kSpecSampledTexturesPerStage = 16;
constexpr uint32_t kSpecSamplersPerStage = 16;
constexpr uint32_t kSpecStorageBuffersPerStage = 8;
constexpr uint32_t kSpecStorageTexturesPerStage = 4;

// `requiredLimits` do device: tudo indefinido (= padrão) menos as contagens de
// binding por estágio, que sobem até o que o adapter suporta. É o que cabe o
// material do three com hemisfério + ponto + spot + cascatas (13 uniforms).
WGPULimits requiredBindingLimits(const WGPULimits& adapter);

}  // namespace webgpu
