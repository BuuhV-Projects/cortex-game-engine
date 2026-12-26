// Composite HDR do host (ADR-0147/0149): cena + bloom → vinheta → exposição +
// ACES → OETF → água → UI, num passe só. Saiu do supersample.cpp (SPEC-0790)
// junto da variante com a cadeia de pós atmosférico (AO, neblina, raios).
//
// Sem a cadeia o pipeline é o de antes, com o MESMO WGSL (post_shaders.h).
#pragma once

#include <webgpu/webgpu.h>

#include <cstdint>

#include "../core/host_gpu.h"

namespace webgpu {

/** Entradas do composite HDR de um quadro. */
struct HdrCompositeInputs {
  WGPUTextureView scene = nullptr;   // cena em linear HDR
  WGPUTextureView ui = nullptr;      // UI (ou a 1×1 vazia)
  WGPUTextureView bloom = nullptr;   // resultado do bloom (ou a 1×1 vazia, força 0)
  WGPUSampler sampler = nullptr;     // linear, clamp
  WGPUBuffer underwater = nullptr;   // uniform embaixo d'água (binding 5)
  uint64_t underwaterSize = 0;
  // Cadeia de pós (SPEC-0790): `post` nulo = composite sem a cadeia (o de antes).
  WGPUBuffer post = nullptr;
  WGPUTextureView depth = nullptr;   // profundidade da cena
  WGPUTextureView ao = nullptr;      // AO (ou a 1×1 vazia)
  WGPUTextureView shafts = nullptr;  // raios (ou a 1×1 vazia)
  WGPUTextureView dofFar = nullptr;  // desfoque do fundo (SPEC-0826; ou a 1×1 vazia)
  WGPUTextureView dofNear = nullptr; // desfoque da frente (ou a 1×1 vazia)
};

/**
 * Prepara o composite: (re)cria o pipeline da variante pedida para `format`,
 * escreve o uniform dos parâmetros (força do bloom, exposição, vinheta) e cria o
 * bind group do quadro em `outBindGroup` (o chamador o libera depois do passe).
 */
WGPURenderPipeline prepareHdrComposite(HostGpu* gpu, WGPUTextureFormat format, const HdrCompositeInputs& in,
                                       WGPUBindGroup* outBindGroup);

/** Textura 1×1 transparente (a = 0), criada uma vez: binding de UI, bloom, AO ou raios ausentes. */
WGPUTextureView emptyTextureView(HostGpu* gpu);

}  // namespace webgpu
