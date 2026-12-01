// Ver shadow_pass_pipeline.h.
#include "shadow_pass_pipeline.h"

#include <cstring>

#include "../core/host_gpu.h"
#include "alpha_clip_store.h"
#include "instance_buffer_store.h"

namespace render {
namespace {

/** Passo padrão quando a geometria é densa (3 floats de posição). */
constexpr uint64_t kVertexStridePadrao = 3 * sizeof(float);
/** Uma amostra: o shadow map do `three` não é multiamostrado. */
constexpr uint32_t kAmostras = 1;
/** Colunas da matriz de instância = atributos `vec4f` por instância. */
constexpr uint32_t kInstanceColumns = 4;
/** Bytes de uma coluna (`vec4f`). */
constexpr uint64_t kInstanceColumnBytes = 4 * sizeof(float);
/** Primeiro `@location` das colunas (o 0 é a posição). */
constexpr uint32_t kInstanceFirstLocation = 1;
/** `@location` do UV no recorte alfa (SPEC-0642), depois das colunas da instância. */
constexpr uint32_t kUvLocation = 5;
/** Grupos do pipeline: só o uniforme; uniforme + textura/sampler do recorte. */
constexpr uint32_t kGruposSimples = 1;
constexpr uint32_t kGruposComRecorte = 2;

/** Tradução do enum puro (testável sem wgpu) para o do WebGPU. */
WGPUCullMode paraWgpu(ShadowCull cull) {
  switch (cull) {
    case ShadowCull::kBack: return WGPUCullMode_Back;
    case ShadowCull::kFront: return WGPUCullMode_Front;
    case ShadowCull::kNone: return WGPUCullMode_None;
  }
  return WGPUCullMode_None;
}

}  // namespace

WGPURenderPipeline createShadowPipeline(HostGpu* gpu, WGPUTextureFormat profundidade, WGPUBindGroupLayout uniformes,
                                        const ShadowPipelineKey& key) {
  WGPUBindGroupLayout grupos[kGruposComRecorte] = {uniformes, nullptr};
  if (key.alphaClip) {
    grupos[kGrupoRecorte] = alphaClipStore().layout(gpu);
    if (!grupos[kGrupoRecorte]) return nullptr;
  }

  WGPUPipelineLayoutDescriptor pld = WGPU_PIPELINE_LAYOUT_DESCRIPTOR_INIT;
  pld.bindGroupLayoutCount = key.alphaClip ? kGruposComRecorte : kGruposSimples;
  pld.bindGroupLayouts = grupos;
  WGPUPipelineLayout layout = wgpuDeviceCreatePipelineLayout(gpu->device, &pld);
  if (!layout) return nullptr;

  WGPUShaderSourceWGSL wgsl = WGPU_SHADER_SOURCE_WGSL_INIT;
  const char* fonte = shadowShaderSource(key.instanced, key.alphaClip, key.desloc);
  wgsl.code = WGPUStringView{fonte, std::strlen(fonte)};
  WGPUShaderModuleDescriptor sd = WGPU_SHADER_MODULE_DESCRIPTOR_INIT;
  sd.nextInChain = &wgsl.chain;
  WGPUShaderModule modulo = wgpuDeviceCreateShaderModule(gpu->device, &sd);
  if (!modulo) {
    wgpuPipelineLayoutRelease(layout);
    return nullptr;
  }

  WGPUVertexAttribute atributo = WGPU_VERTEX_ATTRIBUTE_INIT;
  atributo.format = WGPUVertexFormat_Float32x3;
  atributo.offset = 0;
  atributo.shaderLocation = 0;

  WGPUVertexBufferLayout vbl = WGPU_VERTEX_BUFFER_LAYOUT_INIT;
  vbl.arrayStride = key.stride != 0 ? key.stride : kVertexStridePadrao;
  vbl.stepMode = WGPUVertexStepMode_Vertex;
  vbl.attributeCount = 1;
  vbl.attributes = &atributo;

  WGPUVertexAttribute colunas[kInstanceColumns];
  for (uint32_t c = 0; c < kInstanceColumns; ++c) {
    colunas[c] = WGPU_VERTEX_ATTRIBUTE_INIT;
    colunas[c].format = WGPUVertexFormat_Float32x4;
    colunas[c].offset = c * kInstanceColumnBytes;
    colunas[c].shaderLocation = kInstanceFirstLocation + c;
  }
  WGPUVertexBufferLayout layouts[kVertexBuffersInstanciados + 1] = {
      vbl, WGPU_VERTEX_BUFFER_LAYOUT_INIT, WGPU_VERTEX_BUFFER_LAYOUT_INIT};
  layouts[kInstanceBufferSlot].arrayStride = kInstanceStrideBytes;
  layouts[kInstanceBufferSlot].stepMode = WGPUVertexStepMode_Instance;
  layouts[kInstanceBufferSlot].attributeCount = kInstanceColumns;
  layouts[kInstanceBufferSlot].attributes = colunas;
  // UV do recorte (SPEC-0642): buffer próprio, depois da posição e das instâncias.
  // O deslocamento do UV no bloco vai no `setVertexBuffer`, então o atributo fica em 0.
  WGPUVertexAttribute atributoUv = WGPU_VERTEX_ATTRIBUTE_INIT;
  atributoUv.format = WGPUVertexFormat_Float32x2;
  atributoUv.shaderLocation = kUvLocation;
  uint32_t buffers = key.instanced ? kVertexBuffersInstanciados : kVertexBuffersSimples;
  if (key.alphaClip) {
    layouts[buffers].arrayStride = key.uvStride;
    layouts[buffers].stepMode = WGPUVertexStepMode_Vertex;
    layouts[buffers].attributeCount = 1;
    layouts[buffers].attributes = &atributoUv;
    ++buffers;
  }

  WGPUDepthStencilState ds = WGPU_DEPTH_STENCIL_STATE_INIT;
  ds.format = profundidade;
  ds.depthWriteEnabled = WGPUOptionalBool_True;
  ds.depthCompare = WGPUCompareFunction_Less;

  WGPURenderPipelineDescriptor pd = WGPU_RENDER_PIPELINE_DESCRIPTOR_INIT;
  pd.layout = layout;
  pd.vertex.module = modulo;
  pd.vertex.entryPoint = WGPUStringView{"vs", 2};
  pd.vertex.bufferCount = buffers;
  pd.vertex.buffers = layouts;
  pd.primitive.topology = WGPUPrimitiveTopology_TriangleList;
  pd.primitive.frontFace = WGPUFrontFace_CCW;
  // Vem do MATERIAL, já com a inversão do `three` aplicada no JS (ver
  // `shadowCullMode`): `Front` para um caster `FrontSide` (o caso comum, em
  // que a profundidade tem de vir da face de trás, senão dá acne e
  // peter-panning), `Back` para `BackSide` e `None` para `DoubleSide`, que o
  // `three` desenha sem culling nenhum.
  pd.primitive.cullMode = paraWgpu(key.cull);
  // Depth-only: sem fragmento, salvo o recorte alfa, que só descarta (sem alvo de cor).
  WGPUFragmentState fragmento = WGPU_FRAGMENT_STATE_INIT;
  fragmento.module = modulo;
  fragmento.entryPoint = WGPUStringView{"fs", 2};
  fragmento.targetCount = 0;
  pd.fragment = key.alphaClip ? &fragmento : nullptr;
  pd.depthStencil = &ds;
  pd.multisample.count = kAmostras;

  WGPURenderPipeline pipeline = wgpuDeviceCreateRenderPipeline(gpu->device, &pd);
  wgpuShaderModuleRelease(modulo);
  wgpuPipelineLayoutRelease(layout);
  return pipeline;
}

}  // namespace render
