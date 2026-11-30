#include "pipeline_fallback.h"

#include <vector>

#include "../core/crash_handler.h"
#include "error_scope_stack.h"
#include "internal.h"

namespace webgpu {
namespace {

// Vértice fora do clip (x = 2·w): nada rasteriza. Fragmento sem saída: os
// alvos vão com writeMask 0.
constexpr char kSafeWgsl[] = R"(
@vertex fn vs() -> @builtin(position) vec4<f32> { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
@fragment fn fs() {}
)";
constexpr char kVertexEntry[] = "vs";
constexpr char kFragmentEntry[] = "fs";

struct SafeParts {
  WGPUShaderModule module = nullptr;
  WGPUPipelineLayout layout = nullptr;  // vazio: não valida bind group nenhum
};

// Criados uma vez (o host tem um device por processo) e mantidos até o fim.
const SafeParts& safeParts(WGPUDevice device) {
  static SafeParts parts;
  if (parts.module) return parts;
  WGPUShaderSourceWGSL wgsl = WGPU_SHADER_SOURCE_WGSL_INIT;
  wgsl.code = {kSafeWgsl, sizeof(kSafeWgsl) - 1};
  WGPUShaderModuleDescriptor moduleDesc = WGPU_SHADER_MODULE_DESCRIPTOR_INIT;
  moduleDesc.nextInChain = &wgsl.chain;
  parts.module = wgpuDeviceCreateShaderModule(device, &moduleDesc);
  WGPUPipelineLayoutDescriptor layoutDesc = WGPU_PIPELINE_LAYOUT_DESCRIPTOR_INIT;
  parts.layout = wgpuDeviceCreatePipelineLayout(device, &layoutDesc);
  return parts;
}

WGPUStencilFaceState inertStencil() {
  WGPUStencilFaceState s = WGPU_STENCIL_FACE_STATE_INIT;
  s.compare = WGPUCompareFunction_Always;
  s.failOp = s.depthFailOp = s.passOp = WGPUStencilOperation_Keep;
  return s;
}

// Mesmo passe que o original (primitive, formatos, amostras), sem desenhar.
WGPURenderPipeline createSafePipeline(WGPUDevice device,
                                      const WGPURenderPipelineDescriptor& original) {
  const SafeParts& parts = safeParts(device);
  WGPURenderPipelineDescriptor desc = WGPU_RENDER_PIPELINE_DESCRIPTOR_INIT;
  desc.label = {"cortex.safePipeline", WGPU_STRLEN};
  desc.layout = parts.layout;
  desc.primitive = original.primitive;
  desc.multisample = original.multisample;
  desc.multisample.alphaToCoverageEnabled = false;
  desc.vertex.module = parts.module;
  desc.vertex.entryPoint = {kVertexEntry, WGPU_STRLEN};

  WGPUDepthStencilState depth = WGPU_DEPTH_STENCIL_STATE_INIT;
  if (original.depthStencil) {
    depth.format = original.depthStencil->format;
    depth.depthWriteEnabled = WGPUOptionalBool_False;
    depth.depthCompare = WGPUCompareFunction_Always;
    depth.stencilFront = depth.stencilBack = inertStencil();
    depth.stencilReadMask = depth.stencilWriteMask = 0;
    desc.depthStencil = &depth;
  }

  WGPUFragmentState fragment = WGPU_FRAGMENT_STATE_INIT;
  std::vector<WGPUColorTargetState> targets;
  if (original.fragment) {
    for (size_t i = 0; i < original.fragment->targetCount; ++i) {
      WGPUColorTargetState t = WGPU_COLOR_TARGET_STATE_INIT;
      t.format = original.fragment->targets[i].format;
      t.writeMask = WGPUColorWriteMask_None;
      targets.push_back(t);
    }
    fragment.module = parts.module;
    fragment.entryPoint = {kFragmentEntry, WGPU_STRLEN};
    fragment.targetCount = targets.size();
    fragment.targets = targets.data();
    desc.fragment = &fragment;
  }
  return wgpuDeviceCreateRenderPipeline(device, &desc);
}

}  // namespace

WGPURenderPipeline createRenderPipelineOrSafe(WGPUDevice device,
                                              const WGPURenderPipelineDescriptor& desc) {
  wgpuDevicePushErrorScope(device, WGPUErrorFilter_Validation);
  WGPURenderPipeline pipeline = wgpuDeviceCreateRenderPipeline(device, &desc);
  std::string error;
  if (!popErrorScopeSync(device, &error)) return pipeline;
  core::appendErrorLog("[pipeline seguro] %s", error.c_str());
  hostErrorScopes().record(error);
  if (pipeline) wgpuRenderPipelineRelease(pipeline);
  return createSafePipeline(device, desc);
}

}  // namespace webgpu
