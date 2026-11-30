// Peças comuns dos passes de tela cheia do pós atmosférico (AO, raios):
// alvo de meia resolução, pipeline de um fragment entry e um passe de 3 vértices
// com a origem própria na medição de GPU (SPEC-0790).
#pragma once

#include <webgpu/webgpu.h>

#include <cstdint>
#include <string>

#include "../core/host_gpu.h"
#include "pass_timing.h"

namespace webgpu {

/** Alvo de um pass (textura + view), recriado quando o tamanho muda. */
struct PostTarget {
  WGPUTexture texture = nullptr;
  WGPUTextureView view = nullptr;
  uint32_t width = 0;
  uint32_t height = 0;
};

/** Garante `t` com `width`×`height` em `format` (render + amostragem). */
void ensurePostTarget(HostGpu* gpu, PostTarget& t, uint32_t width, uint32_t height, WGPUTextureFormat format);

/** Libera `t`. */
void releasePostTarget(PostTarget& t);

/** Módulo WGSL a partir do código completo. */
WGPUShaderModule createPostModule(HostGpu* gpu, const std::string& code);

/** Pipeline de tela cheia (`vs` + `entry`) para `format`, sem blend. */
WGPURenderPipeline createPostPipeline(HostGpu* gpu, WGPUShaderModule module, WGPUBindGroupLayout layout,
                                      const char* entry, WGPUTextureFormat format);

/** Encoda um passe de 3 vértices em `target` (limpo), medido com `origin`. */
void encodePostPass(WGPUCommandEncoder enc, WGPUTextureView target, WGPURenderPipeline pipeline,
                    WGPUBindGroup bindGroup, PassOrigin origin);

/** Meia resolução (mínimo 1). */
inline uint32_t halfSize(int full) { return full > 1 ? static_cast<uint32_t>(full) / 2 : 1; }

}  // namespace webgpu
