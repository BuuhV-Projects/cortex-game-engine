#include "post_godrays.h"

#include "post_params.h"
#include "post_pass.h"
#include "post_shaders.h"

namespace webgpu {
namespace {

// HDR: a máscara soma a luminância do céu acima de 1 e os raios passam de 1.
constexpr WGPUTextureFormat kShaftFormat = WGPUTextureFormat_RGBA16Float;
constexpr uint32_t kBindings = 4;

WGPUBindGroupLayout g_layout = nullptr;
WGPURenderPipeline g_maskPipeline = nullptr;
WGPURenderPipeline g_radialPipeline = nullptr;
WGPUSampler g_sampler = nullptr;
PostTarget g_mask;
PostTarget g_shafts;

void ensureStatics(HostGpu* gpu) {
  if (g_layout) return;
  WGPUBindGroupLayoutEntry e[kBindings] = {};
  for (uint32_t i = 0; i < kBindings; i++) {
    e[i] = WGPU_BIND_GROUP_LAYOUT_ENTRY_INIT;
    e[i].binding = i;
    e[i].visibility = WGPUShaderStage_Fragment;
  }
  e[0].texture.sampleType = WGPUTextureSampleType_Depth;
  e[0].texture.viewDimension = WGPUTextureViewDimension_2D;
  e[1].buffer.type = WGPUBufferBindingType_Uniform;
  e[1].buffer.minBindingSize = sizeof(PostParamsUniform);
  e[2].texture.sampleType = WGPUTextureSampleType_Float;
  e[2].texture.viewDimension = WGPUTextureViewDimension_2D;
  e[3].sampler.type = WGPUSamplerBindingType_Filtering;
  WGPUBindGroupLayoutDescriptor ld = WGPU_BIND_GROUP_LAYOUT_DESCRIPTOR_INIT;
  ld.entryCount = kBindings;
  ld.entries = e;
  g_layout = wgpuDeviceCreateBindGroupLayout(gpu->device, &ld);

  WGPUShaderModule module = createPostModule(gpu, buildGodraysWgsl());
  g_maskPipeline = createPostPipeline(gpu, module, g_layout, "fsMask", kShaftFormat);
  g_radialPipeline = createPostPipeline(gpu, module, g_layout, "fsRadial", kShaftFormat);
  wgpuShaderModuleRelease(module);

  // Clamp: as amostras do desfoque perto da borda não podem dar a volta na tela.
  WGPUSamplerDescriptor sd = WGPU_SAMPLER_DESCRIPTOR_INIT;
  sd.magFilter = WGPUFilterMode_Linear;
  sd.minFilter = WGPUFilterMode_Linear;
  sd.addressModeU = WGPUAddressMode_ClampToEdge;
  sd.addressModeV = WGPUAddressMode_ClampToEdge;
  g_sampler = wgpuDeviceCreateSampler(gpu->device, &sd);
}

WGPUBindGroup makeBindGroup(HostGpu* gpu, WGPUTextureView depth, WGPUBuffer post, WGPUTextureView src) {
  WGPUBindGroupEntry bg[kBindings] = {};
  for (uint32_t i = 0; i < kBindings; i++) {
    bg[i] = WGPU_BIND_GROUP_ENTRY_INIT;
    bg[i].binding = i;
  }
  bg[0].textureView = depth;
  bg[1].buffer = post;
  bg[1].size = sizeof(PostParamsUniform);
  bg[2].textureView = src;
  bg[3].sampler = g_sampler;
  WGPUBindGroupDescriptor bgd = WGPU_BIND_GROUP_DESCRIPTOR_INIT;
  bgd.layout = g_layout;
  bgd.entryCount = kBindings;
  bgd.entries = bg;
  return wgpuDeviceCreateBindGroup(gpu->device, &bgd);
}

}  // namespace

WGPUTextureView renderGodrays(HostGpu* gpu, WGPUTextureView sceneView, WGPUTextureView depthView,
                              WGPUBuffer postUniform, int sceneW, int sceneH) {
  if (!gpu->device || !sceneView || !depthView || !postUniform || sceneW <= 0 || sceneH <= 0) return nullptr;
  ensureStatics(gpu);
  const uint32_t w = halfSize(sceneW);
  const uint32_t h = halfSize(sceneH);
  ensurePostTarget(gpu, g_mask, w, h, kShaftFormat);
  ensurePostTarget(gpu, g_shafts, w, h, kShaftFormat);

  WGPUBindGroup maskGroup = makeBindGroup(gpu, depthView, postUniform, sceneView);
  WGPUBindGroup radialGroup = makeBindGroup(gpu, depthView, postUniform, g_mask.view);
  WGPUCommandEncoder enc = wgpuDeviceCreateCommandEncoder(gpu->device, nullptr);
  encodePostPass(enc, g_mask.view, g_maskPipeline, maskGroup, PassOrigin::Shafts);
  encodePostPass(enc, g_shafts.view, g_radialPipeline, radialGroup, PassOrigin::Shafts);
  WGPUCommandBuffer cmd = wgpuCommandEncoderFinish(enc, nullptr);
  wgpuCommandEncoderRelease(enc);
  wgpuQueueSubmit(gpu->queue, 1, &cmd);
  wgpuCommandBufferRelease(cmd);
  wgpuBindGroupRelease(maskGroup);
  wgpuBindGroupRelease(radialGroup);
  return g_shafts.view;
}

void destroyGodrays() {
  releasePostTarget(g_mask);
  releasePostTarget(g_shafts);
}

}  // namespace webgpu
