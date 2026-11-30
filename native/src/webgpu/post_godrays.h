// Raios de sol/lua do host (SPEC-0793, ADR-0789): máscara (céu × disco do astro
// + luminância HDR) e desfoque radial em direção ao astro projetado, dois passes
// em meia resolução com `PassOrigin::Shafts`. O composite soma o resultado na cor
// HDR depois da neblina e antes do bloom. WGSL em post_shaders.cpp
// (`kGodraysWgsl`); máscara e pesos em post_math.cpp (testados).
#pragma once

#include <webgpu/webgpu.h>

#include "../core/host_gpu.h"

namespace webgpu {

/**
 * Encoda e submete os dois passes dos raios: máscara a partir de `sceneView` e
 * `depthView` (`sceneW`×`sceneH`) e o desfoque radial, lendo os params do quadro
 * em `postUniform`. Devolve a view dos raios (meia resolução, `r`), ou `nullptr`.
 */
WGPUTextureView renderGodrays(HostGpu* gpu, WGPUTextureView sceneView, WGPUTextureView depthView,
                              WGPUBuffer postUniform, int sceneW, int sceneH);

/** Libera os alvos (fim de sessão). */
void destroyGodrays();

}  // namespace webgpu
