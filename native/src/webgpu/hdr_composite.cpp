#include "hdr_composite.h"

#include <string>

#include "post_shaders.h"
#include "underwater_params.h"

namespace webgpu {
namespace {

// Uniform do composite HDR (2×vec4 = 32 B, alinhado). Casa com `Params` do kHdrBlitShader.
struct HdrParams {
  float strength;
  float exposure;
  float vignetteIntensity;
  float vignetteInner;
  float vignetteOuter;
  float pad0;
  float pad1;
  float pad2;
};

// Bindings do composite HDR (os da cadeia vêm do post_shaders.h).
constexpr uint32_t kSceneBinding = 0;
constexpr uint32_t kSamplerBinding = 1;
constexpr uint32_t kUiBinding = 2;
constexpr uint32_t kBloomBinding = 3;
constexpr uint32_t kParamsBinding = 4;
constexpr uint32_t kUnderwaterBinding = 5;
constexpr uint32_t kBaseEntries = 6;
constexpr uint32_t kPostEntries = 12;

/** Uma variante do composite: sem a cadeia (a de antes) ou com ela. */
struct Variant {
  WGPURenderPipeline pipeline = nullptr;
  WGPUBindGroupLayout layout = nullptr;
  WGPUTextureFormat format = WGPUTextureFormat_Undefined;
};

Variant g_base;
Variant g_post;
WGPUBuffer g_params = nullptr;
WGPUTexture g_empty = nullptr;
WGPUTextureView g_emptyView = nullptr;

WGPUBindGroupLayoutEntry textureEntry(uint32_t binding, WGPUTextureSampleType type) {
  WGPUBindGroupLayoutEntry e = WGPU_BIND_GROUP_LAYOUT_ENTRY_INIT;
  e.binding = binding;
  e.visibility = WGPUShaderStage_Fragment;
  e.texture.sampleType = type;
  e.texture.viewDimension = WGPUTextureViewDimension_2D;
  return e;
}

WGPUBindGroupLayoutEntry uniformEntry(uint32_t binding, uint64_t size) {
  WGPUBindGroupLayoutEntry e = WGPU_BIND_GROUP_LAYOUT_ENTRY_INIT;
  e.binding = binding;
  e.visibility = WGPUShaderStage_Fragment;
  e.buffer.type = WGPUBufferBindingType_Uniform;
  e.buffer.minBindingSize = size;
  return e;
}

WGPUBindGroupLayout createLayout(HostGpu* gpu, bool post) {
  WGPUBindGroupLayoutEntry entries[kPostEntries] = {};
  entries[0] = textureEntry(kSceneBinding, WGPUTextureSampleType_Float);  // cena HDR
  entries[1] = WGPU_BIND_GROUP_LAYOUT_ENTRY_INIT;
  entries[1].binding = kSamplerBinding;
  entries[1].visibility = WGPUShaderStage_Fragment;
  entries[1].sampler.type = WGPUSamplerBindingType_Filtering;
  entries[2] = textureEntry(kUiBinding, WGPUTextureSampleType_Float);
  entries[3] = textureEntry(kBloomBinding, WGPUTextureSampleType_Float);
  entries[4] = uniformEntry(kParamsBinding, sizeof(HdrParams));
  entries[5] = uniformEntry(kUnderwaterBinding, sizeof(UnderwaterUniform));  // SPEC-0726
  if (post) {
    entries[6] = textureEntry(kPostDepthBinding, WGPUTextureSampleType_Depth);
    entries[7] = uniformEntry(kPostUniformBinding, sizeof(PostParamsUniform));
    entries[8] = textureEntry(kPostAoBinding, WGPUTextureSampleType_Float);
    entries[9] = textureEntry(kPostShaftsBinding, WGPUTextureSampleType_Float);
    entries[10] = textureEntry(kPostDofFarBinding, WGPUTextureSampleType_Float);
    entries[11] = textureEntry(kPostDofNearBinding, WGPUTextureSampleType_Float);
  }
  WGPUBindGroupLayoutDescriptor ld = WGPU_BIND_GROUP_LAYOUT_DESCRIPTOR_INIT;
  ld.entryCount = post ? kPostEntries : kBaseEntries;
  ld.entries = entries;
  return wgpuDeviceCreateBindGroupLayout(gpu->device, &ld);
}

void ensureVariant(HostGpu* gpu, Variant& v, bool post, WGPUTextureFormat format) {
  if (v.pipeline && v.format == format) return;
  if (v.pipeline) wgpuRenderPipelineRelease(v.pipeline);
  if (!v.layout) v.layout = createLayout(gpu, post);
  const std::string code = post ? buildPostCompositeWgsl() : buildHdrCompositeWgsl();
  WGPUShaderSourceWGSL wgsl = WGPU_SHADER_SOURCE_WGSL_INIT;
  wgsl.code = {code.c_str(), code.size()};
  WGPUShaderModuleDescriptor smd = WGPU_SHADER_MODULE_DESCRIPTOR_INIT;
  smd.nextInChain = &wgsl.chain;
  WGPUShaderModule module = wgpuDeviceCreateShaderModule(gpu->device, &smd);

  WGPUPipelineLayoutDescriptor pld = WGPU_PIPELINE_LAYOUT_DESCRIPTOR_INIT;
  pld.bindGroupLayoutCount = 1;
  pld.bindGroupLayouts = &v.layout;
  WGPUPipelineLayout layout = wgpuDeviceCreatePipelineLayout(gpu->device, &pld);

  WGPUColorTargetState target = WGPU_COLOR_TARGET_STATE_INIT;
  target.format = format;
  WGPUFragmentState fragment = WGPU_FRAGMENT_STATE_INIT;
  fragment.module = module;
  fragment.entryPoint = {"fs", WGPU_STRLEN};
  fragment.targetCount = 1;
  fragment.targets = &target;

  WGPURenderPipelineDescriptor pd = WGPU_RENDER_PIPELINE_DESCRIPTOR_INIT;
  pd.layout = layout;
  pd.vertex.module = module;
  pd.vertex.entryPoint = {"vs", WGPU_STRLEN};
  pd.primitive.topology = WGPUPrimitiveTopology_TriangleList;
  pd.fragment = &fragment;
  v.pipeline = wgpuDeviceCreateRenderPipeline(gpu->device, &pd);
  v.format = format;
  wgpuPipelineLayoutRelease(layout);
  wgpuShaderModuleRelease(module);
}

void writeParams(HostGpu* gpu) {
  if (!g_params) {
    WGPUBufferDescriptor bd = WGPU_BUFFER_DESCRIPTOR_INIT;
    bd.size = sizeof(HdrParams);
    bd.usage = WGPUBufferUsage_Uniform | WGPUBufferUsage_CopyDst;
    g_params = wgpuDeviceCreateBuffer(gpu->device, &bd);
  }
  HdrParams p{};
  p.strength = gpu->bloom.strength;
  p.exposure = gpu->bloom.exposure;
  p.vignetteIntensity = gpu->bloom.vignette ? gpu->bloom.vignetteIntensity : 0.0f;
  p.vignetteInner = gpu->bloom.vignetteInner;
  p.vignetteOuter = gpu->bloom.vignetteOuter;
  wgpuQueueWriteBuffer(gpu->queue, g_params, 0, &p, sizeof(p));
}

}  // namespace

WGPUTextureView emptyTextureView(HostGpu* gpu) {
  if (g_emptyView) return g_emptyView;
  WGPUTextureDescriptor td = WGPU_TEXTURE_DESCRIPTOR_INIT;
  td.size = {1, 1, 1};
  td.format = WGPUTextureFormat_RGBA8Unorm;
  td.usage = WGPUTextureUsage_TextureBinding | WGPUTextureUsage_CopyDst;
  td.dimension = WGPUTextureDimension_2D;
  g_empty = wgpuDeviceCreateTexture(gpu->device, &td);
  constexpr uint32_t kRgba8Bytes = 4;
  const uint8_t zero[kRgba8Bytes] = {0, 0, 0, 0};
  WGPUTexelCopyTextureInfo dst = WGPU_TEXEL_COPY_TEXTURE_INFO_INIT;
  dst.texture = g_empty;
  WGPUTexelCopyBufferLayout layout = WGPU_TEXEL_COPY_BUFFER_LAYOUT_INIT;
  layout.bytesPerRow = kRgba8Bytes;
  layout.rowsPerImage = 1;
  WGPUExtent3D ext = {1, 1, 1};
  wgpuQueueWriteTexture(gpu->queue, &dst, zero, kRgba8Bytes, &layout, &ext);
  g_emptyView = wgpuTextureCreateView(g_empty, nullptr);
  return g_emptyView;
}

WGPURenderPipeline prepareHdrComposite(HostGpu* gpu, WGPUTextureFormat format, const HdrCompositeInputs& in,
                                       WGPUBindGroup* outBindGroup) {
  const bool post = in.post != nullptr && in.depth != nullptr;
  Variant& v = post ? g_post : g_base;
  ensureVariant(gpu, v, post, format);
  writeParams(gpu);

  WGPUBindGroupEntry bg[kPostEntries] = {};
  for (uint32_t i = 0; i < kPostEntries; i++) {
    bg[i] = WGPU_BIND_GROUP_ENTRY_INIT;
    bg[i].binding = i;
  }
  bg[kSceneBinding].textureView = in.scene;
  bg[kSamplerBinding].sampler = in.sampler;
  bg[kUiBinding].textureView = in.ui;
  bg[kBloomBinding].textureView = in.bloom;
  bg[kParamsBinding].buffer = g_params;
  bg[kParamsBinding].size = sizeof(HdrParams);
  bg[kUnderwaterBinding].buffer = in.underwater;
  bg[kUnderwaterBinding].size = in.underwaterSize;
  if (post) {
    bg[kPostDepthBinding].textureView = in.depth;
    bg[kPostUniformBinding].buffer = in.post;
    bg[kPostUniformBinding].size = sizeof(PostParamsUniform);
    bg[kPostAoBinding].textureView = in.ao ? in.ao : emptyTextureView(gpu);
    bg[kPostShaftsBinding].textureView = in.shafts ? in.shafts : emptyTextureView(gpu);
    bg[kPostDofFarBinding].textureView = in.dofFar ? in.dofFar : emptyTextureView(gpu);
    bg[kPostDofNearBinding].textureView = in.dofNear ? in.dofNear : emptyTextureView(gpu);
  }
  WGPUBindGroupDescriptor bgd = WGPU_BIND_GROUP_DESCRIPTOR_INIT;
  bgd.layout = v.layout;
  bgd.entryCount = post ? kPostEntries : kBaseEntries;
  bgd.entries = bg;
  *outBindGroup = wgpuDeviceCreateBindGroup(gpu->device, &bgd);
  return v.pipeline;
}

}  // namespace webgpu
