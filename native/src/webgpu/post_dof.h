// Desfoque de profundidade do host (SPEC-0826, ADR-0825): preparo, blocos, fundo e
// frente, em meia resolução ou menos, com `PassOrigin::Dof`. O composite mistura os
// dois alvos depois da neblina e antes dos raios. WGSL em post_dof_shader.cpp; a
// fórmula do raio está em post_math.cpp (testada) e é a mesma do navegador.
#pragma once

#include <webgpu/webgpu.h>

#include "../core/host_gpu.h"

namespace webgpu {

/** Alvos do desfoque: cor pré-multiplicada e cobertura. Nulos se não rodou. */
struct DofViews {
  WGPUTextureView far = nullptr;
  WGPUTextureView near = nullptr;
};

/**
 * Encoda e submete os passes do desfoque sobre a cena (`sceneW`×`sceneH`), com o AO
 * (`aoView`, ou a 1×1 vazia) e a neblina já aplicados no preparo.
 */
DofViews renderDof(HostGpu* gpu, WGPUTextureView sceneView, WGPUTextureView depthView, WGPUTextureView aoView,
                   WGPUBuffer postUniform, int sceneW, int sceneH);

/** Libera os alvos. No-op sem eles. */
void destroyDof();

}  // namespace webgpu
