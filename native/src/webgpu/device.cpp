// device — SÓ aquisição do GPUDevice e composição do objeto JS `device`
// (anexa as fábricas implementadas nos outros módulos: pipeline.cpp,
// layouts.cpp, buffers.cpp, textures.cpp, commands.cpp).

#include <webgpu/wgpu.h>

#include <cstdio>

#include "../core/crash_handler.h"
#include "../napi/napi_util.h"
#include <vector>

#include "device_limits.h"
#include "error_scope_stack.h"
#include "internal.h"
#include "pass_timing.h"

namespace webgpu {
namespace {

struct DeviceResult {
  WGPUDevice device = nullptr;
  bool done = false;
};

void logUncapturedError(WGPUDevice const*, WGPUErrorType type,
                        WGPUStringView message, void*, void*) {
  // Também no error_log.txt: num exe sem console é o CONTEXTO que explica o
  // crash/panic do wgpu que costuma vir logo depois.
  core::appendErrorLog("[webgpu erro %d] %.*s", static_cast<int>(type),
                       static_cast<int>(message.length), message.data);
}

// Log INTERNO do wgpu-native: erro de validação FATAL (que vira panic no
// submit/present) imprime aqui ANTES de abortar — é a mensagem "Caused by: …"
// que o uncapturedError não vê. Registrado no acquireDevice (1×).
void wgpuInternalLog(WGPULogLevel level, WGPUStringView message, void*) {
  if (level > WGPULogLevel_Error) return;  // só erro (warn é ruidoso por frame)
  core::appendErrorLog("[wgpu] %.*s", static_cast<int>(message.length), message.data);
}

// Aquisição síncrona (mesmo padrão do acquireAdapter — ver navigator.cpp).
WGPUDevice acquireDevice(HostGpu* gpu, WGPUAdapter adapter) {
  wgpuSetLogLevel(WGPULogLevel_Error);
  wgpuSetLogCallback(wgpuInternalLog, nullptr);
  DeviceResult result;
  WGPUDeviceDescriptor desc = WGPU_DEVICE_DESCRIPTOR_INIT;
  // Erros não capturados (shader inválido, uso errado da API) viram log —
  // essencial pra depurar o que o JS pediu.
  desc.uncapturedErrorCallbackInfo.callback = logUncapturedError;
  // Texturas comprimidas BC (SPEC-0155): o transcode KTX2 do host entrega BC7
  // (4× menos VRAM que RGBA). Todo hardware D3D12 suporta BC1–7 por spec.
  // TimestampQuery entra SO quando a medicao esta ligada E o adapter suporta
  // (SPEC-0254): pedir feature ausente faz o requestDevice FALHAR e o jogo nao
  // abre. Em producao a lista fica exatamente como era.
  std::vector<WGPUFeatureName> features = {WGPUFeatureName_TextureCompressionBC};
  if (adapterSupportsTimestamp(adapter)) features.push_back(WGPUFeatureName_TimestampQuery);
  desc.requiredFeatureCount = features.size();
  desc.requiredFeatures = features.data();
  // Contagens de binding por estágio do adapter (SPEC-0783): o padrão (12
  // uniform buffers) não cabe o material do three com hemisfério + ponto +
  // spot + cascatas, e o pipeline inválido derrubava o host.
  WGPULimits adapterLimits = WGPU_LIMITS_INIT;
  WGPULimits required = WGPU_LIMITS_INIT;
  if (wgpuAdapterGetLimits(adapter, &adapterLimits) == WGPUStatus_Success)
    required = requiredBindingLimits(adapterLimits);
  desc.requiredLimits = &required;
  WGPURequestDeviceCallbackInfo cb = WGPU_REQUEST_DEVICE_CALLBACK_INFO_INIT;
  cb.mode = WGPUCallbackMode_AllowProcessEvents;
  cb.userdata1 = &result;
  cb.callback = [](WGPURequestDeviceStatus status, WGPUDevice device,
                   WGPUStringView message, void* userdata1, void*) {
    auto* r = static_cast<DeviceResult*>(userdata1);
    if (status == WGPURequestDeviceStatus_Success) {
      r->device = device;
    } else {
      std::fprintf(stderr, "requestDevice: %.*s\n",
                   static_cast<int>(message.length), message.data);
    }
    r->done = true;
  };
  wgpuAdapterRequestDevice(adapter, &desc, cb);
  while (!result.done) wgpuInstanceProcessEvents(gpu->instance);
  if (result.device) {
    WGPULimits got = WGPU_LIMITS_INIT;
    wgpuDeviceGetLimits(result.device, &got);
    core::appendPerfLog("device-limits: uniform/estagio=%u texturas=%u samplers=%u storage=%u",
                        got.maxUniformBuffersPerShaderStage, got.maxSampledTexturesPerShaderStage,
                        got.maxSamplersPerShaderStage, got.maxStorageBuffersPerShaderStage);
  }
  return result.device;
}

// ── error scopes (o three embrulha criação de pipeline com eles) ───────────

napi_value devicePushErrorScope(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  auto* device =
      static_cast<WGPUDevice>(njs::unwrapThis(env, info, &argc, args));
  if (!device) return njs::undefined(env);
  std::string filter =
      argc >= 1 ? njs::toString(env, args[0]) : "validation";
  WGPUErrorFilter errorFilter = WGPUErrorFilter_Validation;
  if (filter == "out-of-memory") errorFilter = WGPUErrorFilter_OutOfMemory;
  else if (filter == "internal") errorFilter = WGPUErrorFilter_Internal;
  wgpuDevicePushErrorScope(device, errorFilter);
  hostErrorScopes().push(errorFilter == WGPUErrorFilter_Validation);
  return njs::undefined(env);
}

napi_value devicePopErrorScope(napi_env env, napi_callback_info info) {
  size_t argc = 0;
  auto* device =
      static_cast<WGPUDevice>(njs::unwrapThis(env, info, &argc, nullptr));
  if (!device || !gpuState()) return njs::undefined(env);

  std::string message;
  bool hasError = popErrorScopeSync(device, &message);
  // Erro que o host engoliu num escopo próprio dentro deste (SPEC-0783).
  std::string forwarded = hostErrorScopes().pop();
  if (!hasError && !forwarded.empty()) {
    hasError = true;
    message = forwarded;
  }
  if (hasError) {
    // Também no stderr do host: o three engole/atrasa o log do escopo e
    // ficaríamos sem a causa real de pipelines inválidos.
    std::fprintf(stderr, "[webgpu escopo] %s\n", message.c_str());
  }

  napi_value out = nullptr;
  if (hasError) {
    out = njs::makeObject(env);
    napi_value text = nullptr;
    napi_create_string_utf8(env, message.c_str(), NAPI_AUTO_LENGTH, &text);
    napi_set_named_property(env, out, "message", text);
  } else {
    napi_get_null(env, &out);
  }
  return njs::resolvedPromise(env, out);
}

}  // namespace

bool popErrorScopeSync(WGPUDevice device, std::string* message) {
  struct PopScopeResult {
    bool done = false;
    bool hasError = false;
    std::string message;
  } result;
  HostGpu* gpu = gpuState();
  WGPUPopErrorScopeCallbackInfo cb = WGPU_POP_ERROR_SCOPE_CALLBACK_INFO_INIT;
  cb.mode = WGPUCallbackMode_AllowProcessEvents;
  cb.userdata1 = &result;
  cb.callback = [](WGPUPopErrorScopeStatus, WGPUErrorType type,
                   WGPUStringView text, void* userdata1, void*) {
    auto* r = static_cast<PopScopeResult*>(userdata1);
    if (type != WGPUErrorType_NoError) {
      r->hasError = true;
      r->message.assign(text.data, text.length);
    }
    r->done = true;
  };
  wgpuDevicePopErrorScope(device, cb);
  while (!result.done) wgpuInstanceProcessEvents(gpu->instance);
  if (result.hasError && message) *message = std::move(result.message);
  return result.hasError;
}

napi_value makeDeviceObject(napi_env env, WGPUDevice device) {
  // device vive no HostGpu (o host libera no shutdown) — sem finalizer.
  napi_value obj = njs::wrapHandle(env, device, njs::finalizeNoop);
  // pipeline.cpp
  njs::setMethod(env, obj, "createShaderModule", deviceCreateShaderModule);
  njs::setMethod(env, obj, "createRenderPipeline", deviceCreateRenderPipeline);
  njs::setMethod(env, obj, "createRenderPipelineAsync",
                 deviceCreateRenderPipelineAsync);
  njs::setMethod(env, obj, "createComputePipeline",
                 deviceCreateComputePipeline);
  njs::setMethod(env, obj, "createComputePipelineAsync",
                 deviceCreateComputePipelineAsync);
  // layouts.cpp
  njs::setMethod(env, obj, "createBindGroupLayout",
                 deviceCreateBindGroupLayout);
  njs::setMethod(env, obj, "createPipelineLayout", deviceCreatePipelineLayout);
  // buffers.cpp
  njs::setMethod(env, obj, "createBuffer", deviceCreateBuffer);
  njs::setMethod(env, obj, "createBindGroup", deviceCreateBindGroup);
  // textures.cpp
  njs::setMethod(env, obj, "createTexture", deviceCreateTexture);
  njs::setMethod(env, obj, "createSampler", deviceCreateSampler);
  // commands.cpp
  njs::setMethod(env, obj, "createCommandEncoder", deviceCreateCommandEncoder);
  njs::setMethod(env, obj, "createRenderBundleEncoder",
                 deviceCreateRenderBundleEncoder);
  // error scopes (este arquivo)
  njs::setMethod(env, obj, "pushErrorScope", devicePushErrorScope);
  njs::setMethod(env, obj, "popErrorScope", devicePopErrorScope);

  napi_value queue = njs::makeObject(env);
  njs::setMethod(env, queue, "submit", queueSubmit);
  njs::setMethod(env, queue, "writeBuffer", queueWriteBuffer);
  njs::setMethod(env, queue, "writeTexture", queueWriteTexture);
  njs::setMethod(env, queue, "copyExternalImageToTexture",
                 queueCopyExternalImageToTexture);
  njs::setMethod(env, queue, "onSubmittedWorkDone",
                 queueOnSubmittedWorkDone);
  napi_set_named_property(env, obj, "queue", queue);
  return obj;
}

napi_value adapterRequestDevice(napi_env env, napi_callback_info info) {
  size_t argc = 0;
  auto* adapter =
      static_cast<WGPUAdapter>(njs::unwrapThis(env, info, &argc, nullptr));
  HostGpu* gpu = gpuState();
  if (!adapter || !gpu) {
    njs::throwError(env, "requestDevice: adapter inválido");
    return njs::undefined(env);
  }
  if (!gpu->device) {
    WGPUDevice device = acquireDevice(gpu, adapter);
    if (!device) {
      njs::throwError(env, "requestDevice falhou");
      return njs::undefined(env);
    }
    gpu->device = device;
    setupPassTiming(device);  // SPEC-0254: no-op sem CORTEX_FRAME_TIMING
    gpu->queue = wgpuDeviceGetQueue(device);
  }
  return njs::resolvedPromise(env, makeDeviceObject(env, gpu->device));
}

}  // namespace webgpu
