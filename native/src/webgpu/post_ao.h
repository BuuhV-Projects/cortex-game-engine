// Oclusão de ambiente do host (SPEC-0791, ADR-0789): SSAO pela profundidade em
// meia resolução + blur bilateral, dois passes com `PassOrigin::Ao`. O composite
// multiplica o resultado na cor HDR antes da neblina. WGSL em post_shaders.cpp
// (`kAoWgsl`); núcleo e peso do blur em post_math.cpp (testados).
#pragma once

#include <webgpu/webgpu.h>

#include "../core/host_gpu.h"

namespace webgpu {

/**
 * Encoda e submete os dois passes do AO sobre `depthView` (`sceneW`×`sceneH`),
 * lendo os params do quadro em `postUniform`. Devolve a view do AO borrado
 * (meia resolução, `r` = 1 sem oclusão), ou `nullptr` se não deu.
 */
WGPUTextureView renderAo(HostGpu* gpu, WGPUTextureView depthView, WGPUBuffer postUniform, int sceneW, int sceneH);

/** Libera os alvos (fim de sessão). */
void destroyAo();

}  // namespace webgpu
