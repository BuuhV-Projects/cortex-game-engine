// Criação dos pipelines do passe de sombra nativo (SPEC-0245, SPEC-0289, SPEC-0642, SPEC-0795, SPEC-0810).
//
// Separado de `shadow_pass.cpp`, que guarda o cache e desenha: aqui fica só o descritor de uma variante. A chave diz
// tudo o que muda o pipeline dentro de um quadro; o formato da profundidade é do passe inteiro.
#pragma once

#include <webgpu/webgpu.h>

#include <cstdint>

#include "shadow_math.h"
#include "shadow_pass_shaders.h"

struct HostGpu;

namespace render {

/** Buffers de vértice do pipeline: posição; posição + matrizes por instância. */
constexpr uint32_t kVertexBuffersSimples = 1;
constexpr uint32_t kVertexBuffersInstanciados = 2;
/** Slot do buffer de matrizes por instância no `setVertexBuffer`. */
constexpr uint32_t kInstanceBufferSlot = 1;
/** Grupo da textura do recorte no `setBindGroup`. */
constexpr uint32_t kGrupoRecorte = 1;

/** O que distingue um pipeline: passo do vértice, cull, instância, recorte (e o passo do UV) e deslocamento. */
struct ShadowPipelineKey {
  uint32_t stride = 0;
  ShadowCull cull = ShadowCull::kFront;
  /** Variante com a matriz por instância (SPEC-0289). */
  bool instanced = false;
  /** Variante com recorte alfa (SPEC-0642) e o passo do buffer de UV dela. */
  bool alphaClip = false;
  uint32_t uvStride = 0;
  /** Deslocamento do vértice: vento instanciado (SPEC-0795) ou água (SPEC-0810). */
  ShadowDisplacement desloc = ShadowDisplacement::kNone;
  bool operator==(const ShadowPipelineKey&) const = default;
};

/**
 * Compila o pipeline da variante `key` no formato de profundidade `profundidade`, com `uniformes` no grupo 0 (e o
 * layout do recorte no grupo 1, quando a variante o usa). `nullptr` = falhou; quem chama não desenha nada.
 */
WGPURenderPipeline createShadowPipeline(HostGpu* gpu, WGPUTextureFormat profundidade, WGPUBindGroupLayout uniformes,
                                        const ShadowPipelineKey& key);

}  // namespace render
