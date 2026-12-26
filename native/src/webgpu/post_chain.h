// Cadeia de pós do host ANTES do composite (SPEC-0790, ADR-0789): bloom sob
// demanda (só com força > 0) e, com profundidade + params do quadro, os passes de
// AO (SPEC-0791), desfoque (SPEC-0826) e raios (SPEC-0793). A neblina (SPEC-0792) não tem pass: é
// matemática no composite. Saiu do `blitToSwapchain` (supersample.cpp).
#pragma once

#include <webgpu/webgpu.h>

#include "../core/host_gpu.h"
#include "hdr_composite.h"
#include "post_params.h"

namespace webgpu {

/** Resultado da cadeia de um quadro. */
struct PostChainResult {
  PostChainPlan plan;
  /** `false` quando o bloom com força > 0 não conseguiu a pirâmide: o chamador cai no blit LDR. */
  bool ok = true;
};

/**
 * Roda os passes do quadro sobre `sceneView` (`sceneW`×`sceneH`) e preenche em
 * `inputs` as views de bloom, profundidade, AO, raios e o uniform da cadeia.
 * Chame {@link releasePostChain} depois do composite.
 */
PostChainResult runPostChain(HostGpu* gpu, WGPUTextureView sceneView, int sceneW, int sceneH,
                             HdrCompositeInputs& inputs);

/** Libera os alvos do AO, do desfoque e dos raios (pós HDR desligado). No-op sem eles. */
void releasePostTargets();

/** Libera o que a cadeia criou só para este quadro (a view da profundidade). */
void releasePostChain(HdrCompositeInputs& inputs);

}  // namespace webgpu
