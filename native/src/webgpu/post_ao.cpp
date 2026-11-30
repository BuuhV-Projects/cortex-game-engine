#include "post_ao.h"

#include "post_math.h"
#include "post_params.h"
#include "post_pass.h"
#include "post_shaders.h"

namespace webgpu {
namespace {

// AO em 8 bits basta (fator 0..1, borrado depois).
constexpr WGPUTextureFormat kAoFormat = WGPUTextureFormat_RGBA8Unorm;
constexpr int kAoSamplesIndex = 2;
constexpr uint32_t kBindings = 4;

WGPUBindGroupLayout g_layout = nullptr;
WGPURenderPipeline g_aoPipeline = nullptr;
WGPURenderPipeline g_blurPipeline = nullptr;
WGPUBuffer g_kernel = nullptr;
int g_kernelSamples = 0;
PostTarget g_raw;
PostTarget g_blur;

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
  e[2].buffer.type = WGPUBufferBindingType_Uniform;
  e[2].buffer.minBindingSize = sizeof(float[kAoKernelSize][4]);
  e[3].texture.sampleType = WGPUTextureSampleType_Float;
  e[3].texture.viewDimension = WGPUTextureViewDimension_2D;
  WGPUBindGroupLayoutDescriptor ld = WGPU_BIND_GROUP_LAYOUT_DESCRIPTOR_INIT;
  ld.entryCount = kBindings;
  ld.entries = e;
  g_layout = wgpuDeviceCreateBindGroupLayout(gpu->device, &ld);

  WGPUShaderModule module = createPostModule(gpu, buildAoWgsl());
  g_aoPipeline = createPostPipeline(gpu, module, g_layout, "fsAo", kAoFormat);
  g_blurPipeline = createPostPipeline(gpu, module, g_layout, "fsBlur", kAoFormat);
  wgpuShaderModuleRelease(module);

  WGPUBufferDescriptor bd = WGPU_BUFFER_DESCRIPTOR_INIT;
  bd.size = sizeof(float[kAoKernelSize][4]);
  bd.usage = WGPUBufferUsage_Uniform | WGPUBufferUsage_CopyDst;
  g_kernel = wgpuDeviceCreateBuffer(gpu->device, &bd);
}

/** Núcleo reescrito só quando o número de amostras muda. */
void writeKernel(HostGpu* gpu, int samples) {
  if (samples == g_kernelSamples) return;
  float kernel[kAoKernelSize][4];
  buildAoKernel(samples, kernel);
  wgpuQueueWriteBuffer(gpu->queue, g_kernel, 0, kernel, sizeof(kernel));
  g_kernelSamples = samples;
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
  bg[2].buffer = g_kernel;
  bg[2].size = sizeof(float[kAoKernelSize][4]);
  bg[3].textureView = src;
  WGPUBindGroupDescriptor bgd = WGPU_BIND_GROUP_DESCRIPTOR_INIT;
  bgd.layout = g_layout;
  bgd.entryCount = kBindings;
  bgd.entries = bg;
  return wgpuDeviceCreateBindGroup(gpu->device, &bgd);
}

}  // namespace

WGPUTextureView renderAo(HostGpu* gpu, WGPUTextureView depthView, WGPUBuffer postUniform, int sceneW, int sceneH) {
  if (!gpu->device || !depthView || !postUniform || sceneW <= 0 || sceneH <= 0) return nullptr;
  ensureStatics(gpu);
  writeKernel(gpu, static_cast<int>(gpu->post.ao[kAoSamplesIndex]));
  const uint32_t w = halfSize(sceneW);
  const uint32_t h = halfSize(sceneH);
  ensurePostTarget(gpu, g_raw, w, h, kAoFormat);
  ensurePostTarget(gpu, g_blur, w, h, kAoFormat);

  // pass 1 lê o alvo do blur só para preencher o binding 3 (não o usa); pass 2 lê o bruto
  WGPUBindGroup aoGroup = makeBindGroup(gpu, depthView, postUniform, g_blur.view);
  WGPUBindGroup blurGroup = makeBindGroup(gpu, depthView, postUniform, g_raw.view);
  WGPUCommandEncoder enc = wgpuDeviceCreateCommandEncoder(gpu->device, nullptr);
  encodePostPass(enc, g_raw.view, g_aoPipeline, aoGroup, PassOrigin::Ao);
  encodePostPass(enc, g_blur.view, g_blurPipeline, blurGroup, PassOrigin::Ao);
  WGPUCommandBuffer cmd = wgpuCommandEncoderFinish(enc, nullptr);
  wgpuCommandEncoderRelease(enc);
  wgpuQueueSubmit(gpu->queue, 1, &cmd);
  wgpuCommandBufferRelease(cmd);
  wgpuBindGroupRelease(aoGroup);
  wgpuBindGroupRelease(blurGroup);
  return g_blur.view;
}

void destroyAo() {
  releasePostTarget(g_raw);
  releasePostTarget(g_blur);
}

}  // namespace webgpu
