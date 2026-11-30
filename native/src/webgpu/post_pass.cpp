#include "post_pass.h"

namespace webgpu {

void ensurePostTarget(HostGpu* gpu, PostTarget& t, uint32_t width, uint32_t height, WGPUTextureFormat format) {
  if (t.texture && t.width == width && t.height == height) return;
  releasePostTarget(t);
  WGPUTextureDescriptor td = WGPU_TEXTURE_DESCRIPTOR_INIT;
  td.size = {width, height, 1};
  td.format = format;
  td.usage = WGPUTextureUsage_RenderAttachment | WGPUTextureUsage_TextureBinding;
  td.dimension = WGPUTextureDimension_2D;
  t.texture = wgpuDeviceCreateTexture(gpu->device, &td);
  t.view = wgpuTextureCreateView(t.texture, nullptr);
  t.width = width;
  t.height = height;
}

void releasePostTarget(PostTarget& t) {
  if (t.view) wgpuTextureViewRelease(t.view);
  if (t.texture) wgpuTextureRelease(t.texture);
  t = PostTarget{};
}

WGPUShaderModule createPostModule(HostGpu* gpu, const std::string& code) {
  WGPUShaderSourceWGSL wgsl = WGPU_SHADER_SOURCE_WGSL_INIT;
  wgsl.code = {code.c_str(), code.size()};
  WGPUShaderModuleDescriptor smd = WGPU_SHADER_MODULE_DESCRIPTOR_INIT;
  smd.nextInChain = &wgsl.chain;
  return wgpuDeviceCreateShaderModule(gpu->device, &smd);
}

WGPURenderPipeline createPostPipeline(HostGpu* gpu, WGPUShaderModule module, WGPUBindGroupLayout layout,
                                      const char* entry, WGPUTextureFormat format) {
  WGPUPipelineLayoutDescriptor pld = WGPU_PIPELINE_LAYOUT_DESCRIPTOR_INIT;
  pld.bindGroupLayoutCount = 1;
  pld.bindGroupLayouts = &layout;
  WGPUPipelineLayout pipelineLayout = wgpuDeviceCreatePipelineLayout(gpu->device, &pld);
  WGPUColorTargetState target = WGPU_COLOR_TARGET_STATE_INIT;
  target.format = format;
  WGPUFragmentState fragment = WGPU_FRAGMENT_STATE_INIT;
  fragment.module = module;
  fragment.entryPoint = {entry, WGPU_STRLEN};
  fragment.targetCount = 1;
  fragment.targets = &target;
  WGPURenderPipelineDescriptor pd = WGPU_RENDER_PIPELINE_DESCRIPTOR_INIT;
  pd.layout = pipelineLayout;
  pd.vertex.module = module;
  pd.vertex.entryPoint = {"vs", WGPU_STRLEN};
  pd.primitive.topology = WGPUPrimitiveTopology_TriangleList;
  pd.fragment = &fragment;
  WGPURenderPipeline pipeline = wgpuDeviceCreateRenderPipeline(gpu->device, &pd);
  wgpuPipelineLayoutRelease(pipelineLayout);
  return pipeline;
}

void encodePostPass(WGPUCommandEncoder enc, WGPUTextureView target, WGPURenderPipeline pipeline,
                    WGPUBindGroup bindGroup, PassOrigin origin) {
  constexpr uint32_t kTriangleVertices = 3;
  WGPURenderPassColorAttachment att = WGPU_RENDER_PASS_COLOR_ATTACHMENT_INIT;
  att.view = target;
  att.loadOp = WGPULoadOp_Clear;
  att.storeOp = WGPUStoreOp_Store;
  att.clearValue = {0, 0, 0, 1};
  WGPURenderPassDescriptor rpd = WGPU_RENDER_PASS_DESCRIPTOR_INIT;
  rpd.colorAttachmentCount = 1;
  rpd.colorAttachments = &att;
  rpd.timestampWrites = nextPassTimestampWrites(origin);
  WGPURenderPassEncoder rp = wgpuCommandEncoderBeginRenderPass(enc, &rpd);
  wgpuRenderPassEncoderSetPipeline(rp, pipeline);
  wgpuRenderPassEncoderSetBindGroup(rp, 0, bindGroup, 0, nullptr);
  wgpuRenderPassEncoderDraw(rp, kTriangleVertices, 1, 0, 0);
  wgpuRenderPassEncoderEnd(rp);
  wgpuRenderPassEncoderRelease(rp);
}

}  // namespace webgpu
