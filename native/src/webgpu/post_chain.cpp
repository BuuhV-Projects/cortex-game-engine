#include "post_chain.h"

#include "bloom.h"
#include "post_ao.h"
#include "post_dof.h"
#include "post_godrays.h"

namespace webgpu {
namespace {

// Uniform da cadeia (o `Post` do WGSL), escrito por quadro com a cadeia ligada.
WGPUBuffer g_postUniform = nullptr;

void writePostUniform(HostGpu* gpu, const PostParamsUniform& u) {
  if (!g_postUniform) {
    WGPUBufferDescriptor bd = WGPU_BUFFER_DESCRIPTOR_INIT;
    bd.size = sizeof(PostParamsUniform);
    bd.usage = WGPUBufferUsage_Uniform | WGPUBufferUsage_CopyDst;
    g_postUniform = wgpuDeviceCreateBuffer(gpu->device, &bd);
  }
  wgpuQueueWriteBuffer(gpu->queue, g_postUniform, 0, &u, sizeof(u));
}

/** View só da profundidade (o WGSL lê `texture_depth_2d`). */
WGPUTextureView createDepthView(WGPUTexture depth) {
  WGPUTextureViewDescriptor vd = WGPU_TEXTURE_VIEW_DESCRIPTOR_INIT;
  vd.aspect = WGPUTextureAspect_DepthOnly;
  return wgpuTextureCreateView(depth, &vd);
}

}  // namespace

PostChainResult runPostChain(HostGpu* gpu, WGPUTextureView sceneView, int sceneW, int sceneH,
                             HdrCompositeInputs& inputs) {
  PostChainResult result;
  result.plan = planPostChain(gpu->sceneDepthTexture != nullptr, gpu->postValid, gpu->post, gpu->bloom.strength);
  const PostChainPlan& plan = result.plan;

  // Efeito desligado na config (não só o astro fora da tela): os alvos em meia
  // resolução dele saem; voltam no próximo quadro em que o efeito ligar.
  if (!plan.ao) destroyAo();
  if (!plan.post || gpu->post.shafts[0] <= 0.0f) destroyGodrays();
  if (!plan.dof) destroyDof();

  // Bloom em HDR ANTES do composite: a pirâmide roda sobre a cena linear e o
  // composite soma + ACES. Com força 0 E a cadeia ligada a pirâmide nem roda: o
  // composite soma a 1×1 vazia × 0, o mesmo resultado sem as ~9 passadas. Sem a
  // cadeia ela roda como antes, mesmo com força 0 (opt-in estrito, SPEC-0790).
  if (plan.bloom) {
    renderBloom(gpu, sceneView, sceneW, sceneH);
    inputs.bloom = bloomResultView();
    if (!inputs.bloom) {
      result.ok = false;
      return result;
    }
  } else {
    inputs.bloom = emptyTextureView(gpu);
  }
  if (!plan.post) return result;

  // Bloco de efeito que o plano pulou vai zerado: o ramo do WGSL casa com o plano.
  PostParamsUniform u = gpu->post;
  if (!plan.ao) u.ao[0] = 0.0f;
  if (!plan.fog) u.fogColor[kFogDensityIndex] = 0.0f;
  if (!plan.shafts) u.shafts[0] = 0.0f;
  if (!plan.dof) u.dof[kDofBlurIndex] = 0.0f;
  writePostUniform(gpu, u);
  inputs.post = g_postUniform;
  inputs.depth = createDepthView(gpu->sceneDepthTexture);
  // AO (SPEC-0791): dois passes em meia resolução, antes do composite
  if (plan.ao) {
    inputs.ao = renderAo(gpu, inputs.depth, g_postUniform, sceneW, sceneH);
    if (!inputs.ao) {
      // sem o AO, o bloco vai zerado (a 1×1 vazia escureceria a cena inteira)
      u.ao[0] = 0.0f;
      writePostUniform(gpu, u);
    }
  }
  // Desfoque (SPEC-0826): depois do AO, que entra na cor que ele espalha
  if (plan.dof) {
    const DofViews dof = renderDof(gpu, sceneView, inputs.depth, inputs.ao ? inputs.ao : emptyTextureView(gpu),
                                   g_postUniform, sceneW, sceneH);
    inputs.dofFar = dof.far;
    inputs.dofNear = dof.near;
    if (!dof.far || !dof.near) {
      u.dof[kDofBlurIndex] = 0.0f;
      writePostUniform(gpu, u);
    }
  }
  // Raios (SPEC-0793): máscara + desfoque radial em meia resolução
  if (plan.shafts) {
    inputs.shafts = renderGodrays(gpu, sceneView, inputs.depth, g_postUniform, sceneW, sceneH);
    if (!inputs.shafts) {
      u.shafts[0] = 0.0f;
      writePostUniform(gpu, u);
    }
  }
  return result;
}

void releasePostTargets() {
  destroyAo();
  destroyGodrays();
  destroyDof();
}

void releasePostChain(HdrCompositeInputs& inputs) {
  if (inputs.depth) wgpuTextureViewRelease(inputs.depth);
  inputs.depth = nullptr;
}

}  // namespace webgpu
