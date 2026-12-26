#include "post_dof.h"

#include <algorithm>

#include "hdr_composite.h"
#include "post_math.h"
#include "post_params.h"
#include "post_pass.h"
#include "post_shaders.h"

namespace webgpu {
namespace {

constexpr WGPUTextureFormat kDofFormat = WGPUTextureFormat_RGBA16Float;

constexpr uint32_t kDepthBinding = 0;
constexpr uint32_t kUniformBinding = 1;
constexpr uint32_t kSourceBinding = 2;
constexpr uint32_t kSamplerBinding = 3;
constexpr uint32_t kAoBinding = 4;
constexpr uint32_t kTilesBinding = 5;
constexpr uint32_t kBindings = 6;

WGPUBindGroupLayout g_layout = nullptr;
WGPURenderPipeline g_preparePipeline = nullptr;
WGPURenderPipeline g_tileFinePipeline = nullptr;
WGPURenderPipeline g_tilePipeline = nullptr;
WGPURenderPipeline g_farPipeline = nullptr;
WGPURenderPipeline g_nearPipeline = nullptr;
WGPUSampler g_sampler = nullptr;
PostTarget g_prepared;
PostTarget g_tilesFine;
PostTarget g_tiles;
PostTarget g_far;
PostTarget g_near;

void ensureStatics(HostGpu* gpu) {
  if (g_layout) return;
  WGPUBindGroupLayoutEntry e[kBindings] = {};
  for (uint32_t i = 0; i < kBindings; i++) {
    e[i] = WGPU_BIND_GROUP_LAYOUT_ENTRY_INIT;
    e[i].binding = i;
    e[i].visibility = WGPUShaderStage_Fragment;
  }
  e[kDepthBinding].texture.sampleType = WGPUTextureSampleType_Depth;
  e[kDepthBinding].texture.viewDimension = WGPUTextureViewDimension_2D;
  e[kUniformBinding].buffer.type = WGPUBufferBindingType_Uniform;
  e[kUniformBinding].buffer.minBindingSize = sizeof(PostParamsUniform);
  for (uint32_t i : {kSourceBinding, kAoBinding, kTilesBinding}) {
    e[i].texture.sampleType = WGPUTextureSampleType_Float;
    e[i].texture.viewDimension = WGPUTextureViewDimension_2D;
  }
  e[kSamplerBinding].sampler.type = WGPUSamplerBindingType_Filtering;
  WGPUBindGroupLayoutDescriptor ld = WGPU_BIND_GROUP_LAYOUT_DESCRIPTOR_INIT;
  ld.entryCount = kBindings;
  ld.entries = e;
  g_layout = wgpuDeviceCreateBindGroupLayout(gpu->device, &ld);

  WGPUShaderModule module = createPostModule(gpu, buildDofWgsl());
  g_preparePipeline = createPostPipeline(gpu, module, g_layout, "fsPrepare", kDofFormat);
  g_tileFinePipeline = createPostPipeline(gpu, module, g_layout, "fsTileFine", kDofFormat);
  g_tilePipeline = createPostPipeline(gpu, module, g_layout, "fsTile", kDofFormat);
  g_farPipeline = createPostPipeline(gpu, module, g_layout, "fsFar", kDofFormat);
  g_nearPipeline = createPostPipeline(gpu, module, g_layout, "fsNear", kDofFormat);
  wgpuShaderModuleRelease(module);

  // Clamp: as amostras do disco perto da borda não podem dar a volta na tela.
  WGPUSamplerDescriptor sd = WGPU_SAMPLER_DESCRIPTOR_INIT;
  sd.magFilter = WGPUFilterMode_Linear;
  sd.minFilter = WGPUFilterMode_Linear;
  sd.addressModeU = WGPUAddressMode_ClampToEdge;
  sd.addressModeV = WGPUAddressMode_ClampToEdge;
  g_sampler = wgpuDeviceCreateSampler(gpu->device, &sd);
}

/** Lado em blocos de `tile`, arredondado para cima (o bloco da borda pode ser parcial). */
uint32_t tileCount(uint32_t size, uint32_t tile) { return (size + tile - 1) / tile; }

}  // namespace

DofViews renderDof(HostGpu* gpu, WGPUTextureView sceneView, WGPUTextureView depthView, WGPUTextureView aoView,
                   WGPUBuffer postUniform, int sceneW, int sceneH) {
  if (!gpu->device || !sceneView || !depthView || !aoView || !postUniform || sceneW <= 0 || sceneH <= 0) return {};
  ensureStatics(gpu);
  const uint32_t h = std::min(halfSize(sceneH), kDofMaxHeight);
  const uint32_t w = std::max(static_cast<uint32_t>(static_cast<uint64_t>(sceneW) * h / static_cast<uint32_t>(sceneH)), 1u);
  ensurePostTarget(gpu, g_prepared, w, h, kDofFormat);
  ensurePostTarget(gpu, g_tilesFine, tileCount(w, kDofTileFine), tileCount(h, kDofTileFine), kDofFormat);
  ensurePostTarget(gpu, g_tiles, tileCount(w, kDofTile), tileCount(h, kDofTile), kDofFormat);
  ensurePostTarget(gpu, g_far, w, h, kDofFormat);
  ensurePostTarget(gpu, g_near, w, h, kDofFormat);

  const auto makeGroup = [&](WGPUTextureView source, WGPUTextureView tiles) {
    WGPUBindGroupEntry bg[kBindings] = {};
    for (uint32_t i = 0; i < kBindings; i++) {
      bg[i] = WGPU_BIND_GROUP_ENTRY_INIT;
      bg[i].binding = i;
    }
    bg[kDepthBinding].textureView = depthView;
    bg[kUniformBinding].buffer = postUniform;
    bg[kUniformBinding].size = sizeof(PostParamsUniform);
    bg[kSourceBinding].textureView = source;
    bg[kSamplerBinding].sampler = g_sampler;
    bg[kAoBinding].textureView = aoView;
    bg[kTilesBinding].textureView = tiles;
    WGPUBindGroupDescriptor bgd = WGPU_BIND_GROUP_DESCRIPTOR_INIT;
    bgd.layout = g_layout;
    bgd.entryCount = kBindings;
    bgd.entries = bg;
    return wgpuDeviceCreateBindGroup(gpu->device, &bgd);
  };
  WGPUTextureView empty = emptyTextureView(gpu);
  WGPUBindGroup prepareGroup = makeGroup(sceneView, empty);
  WGPUBindGroup tileFineGroup = makeGroup(g_prepared.view, empty);
  WGPUBindGroup tileGroup = makeGroup(g_tilesFine.view, empty);
  WGPUBindGroup gatherGroup = makeGroup(g_prepared.view, g_tiles.view);

  WGPUCommandEncoder enc = wgpuDeviceCreateCommandEncoder(gpu->device, nullptr);
  encodePostPass(enc, g_prepared.view, g_preparePipeline, prepareGroup, PassOrigin::Dof);
  encodePostPass(enc, g_tilesFine.view, g_tileFinePipeline, tileFineGroup, PassOrigin::Dof);
  encodePostPass(enc, g_tiles.view, g_tilePipeline, tileGroup, PassOrigin::Dof);
  encodePostPass(enc, g_far.view, g_farPipeline, gatherGroup, PassOrigin::Dof);
  encodePostPass(enc, g_near.view, g_nearPipeline, gatherGroup, PassOrigin::Dof);
  WGPUCommandBuffer cmd = wgpuCommandEncoderFinish(enc, nullptr);
  wgpuCommandEncoderRelease(enc);
  wgpuQueueSubmit(gpu->queue, 1, &cmd);
  wgpuCommandBufferRelease(cmd);
  for (WGPUBindGroup group : {prepareGroup, tileFineGroup, tileGroup, gatherGroup}) wgpuBindGroupRelease(group);
  return {g_far.view, g_near.view};
}

void destroyDof() {
  for (PostTarget* target : {&g_prepared, &g_tilesFine, &g_tiles, &g_far, &g_near}) releasePostTarget(*target);
}

}  // namespace webgpu
