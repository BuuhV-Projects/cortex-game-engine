// render_bundles — o GPURenderBundleEncoder (grava comandos reutilizáveis;
// mipmaps do three) e o GPURenderBundle. Saiu do commands.cpp, que passava de
// 500 linhas (SPEC-0761); sem mudança de comportamento.

#include <cstdint>
#include <string>
#include <vector>

#include "../napi/napi_util.h"
#include "enums.h"
#include "internal.h"

namespace webgpu {
namespace {

void finalizeRenderBundle(napi_env, void* data, void*) {
  if (data) wgpuRenderBundleRelease(static_cast<WGPURenderBundle>(data));
}

napi_value bundleFinish(napi_env env, napi_callback_info info) {
  size_t argc = 0;
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, nullptr));
  if (!enc) return njs::undefined(env);
  WGPURenderBundle bundle = wgpuRenderBundleEncoderFinish(enc, nullptr);
  return njs::wrapHandle(env, bundle, finalizeRenderBundle);
}

napi_value bundleSetPipeline(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (enc && argc >= 1) {
    auto* p = static_cast<WGPURenderPipeline>(njs::unwrapValue(env, args[0]));
    if (p) wgpuRenderBundleEncoderSetPipeline(enc, p);
  }
  return njs::undefined(env);
}

napi_value bundleSetBindGroup(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value args[2];
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (enc && argc >= 2) {
    double index = 0;
    napi_get_value_double(env, args[0], &index);
    auto* g = static_cast<WGPUBindGroup>(njs::unwrapValue(env, args[1]));
    if (g)
      wgpuRenderBundleEncoderSetBindGroup(enc, static_cast<uint32_t>(index), g,
                                          0, nullptr);
  }
  return njs::undefined(env);
}

napi_value bundleSetVertexBuffer(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value args[3];
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (enc && argc >= 2) {
    double slot = 0, offset = 0;
    napi_get_value_double(env, args[0], &slot);
    auto* b = static_cast<WGPUBuffer>(njs::unwrapValue(env, args[1]));
    if (argc >= 3) napi_get_value_double(env, args[2], &offset);
    if (b)
      wgpuRenderBundleEncoderSetVertexBuffer(enc, static_cast<uint32_t>(slot),
                                             b, static_cast<uint64_t>(offset),
                                             WGPU_WHOLE_SIZE);
  }
  return njs::undefined(env);
}

napi_value bundleDraw(napi_env env, napi_callback_info info) {
  size_t argc = 4;
  napi_value args[4];
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (!enc || argc < 1) return njs::undefined(env);
  uint32_t c[4] = {0, 1, 0, 0};
  for (size_t i = 0; i < argc && i < 4; ++i) {
    double v = 0;
    napi_get_value_double(env, args[i], &v);
    c[i] = static_cast<uint32_t>(v);
  }
  wgpuRenderBundleEncoderDraw(enc, c[0], c[1], c[2], c[3]);
  return njs::undefined(env);
}

// setIndexBuffer(buffer, format, offset) — geometria INDEXADA dentro do bundle
// (a maioria das malhas do three). Espelha passSetIndexBuffer. Sem isto, um
// BundleGroup com malha indexada quebra a gravação (M-perf-2b, PRD-0005).
napi_value bundleSetIndexBuffer(napi_env env, napi_callback_info info) {
  size_t argc = 4;
  napi_value args[4];
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (!enc || argc < 2) return njs::undefined(env);
  auto* buffer = static_cast<WGPUBuffer>(njs::unwrapValue(env, args[0]));
  WGPUIndexFormat format = indexFormatFromString(njs::toString(env, args[1]));
  double offset = 0;
  if (argc >= 3) napi_get_value_double(env, args[2], &offset);
  if (buffer)
    wgpuRenderBundleEncoderSetIndexBuffer(enc, buffer, format,
                                          static_cast<uint64_t>(offset),
                                          WGPU_WHOLE_SIZE);
  return njs::undefined(env);
}

// drawIndexed(indexCount, instanceCount, firstIndex, baseVertex, firstInstance)
// dentro do bundle. Espelha passDrawIndexed.
napi_value bundleDrawIndexed(napi_env env, napi_callback_info info) {
  size_t argc = 5;
  napi_value args[5];
  auto* enc = static_cast<WGPURenderBundleEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (!enc || argc < 1) return njs::undefined(env);
  double v[5] = {0, 1, 0, 0, 0};
  for (size_t i = 0; i < argc && i < 5; ++i)
    napi_get_value_double(env, args[i], &v[i]);
  wgpuRenderBundleEncoderDrawIndexed(
      enc, static_cast<uint32_t>(v[0]), static_cast<uint32_t>(v[1]),
      static_cast<uint32_t>(v[2]), static_cast<int32_t>(v[3]),
      static_cast<uint32_t>(v[4]));
  return njs::undefined(env);
}

}  // namespace

napi_value deviceCreateRenderBundleEncoder(napi_env env,
                                           napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  auto* device =
      static_cast<WGPUDevice>(njs::unwrapThis(env, info, &argc, args));
  if (!device || argc < 1) {
    njs::throwError(env, "createRenderBundleEncoder: descriptor obrigatório");
    return njs::undefined(env);
  }

  std::vector<WGPUTextureFormat> colorFormats;
  napi_value formatsValue = nullptr;
  if (njs::getNamed(env, args[0], "colorFormats", &formatsValue)) {
    uint32_t count = 0;
    napi_get_array_length(env, formatsValue, &count);
    for (uint32_t i = 0; i < count; ++i) {
      napi_value item = nullptr;
      napi_get_element(env, formatsValue, i, &item);
      colorFormats.push_back(formatFromString(njs::toString(env, item)));
    }
  }

  WGPURenderBundleEncoderDescriptor desc =
      WGPU_RENDER_BUNDLE_ENCODER_DESCRIPTOR_INIT;
  desc.colorFormatCount = colorFormats.size();
  desc.colorFormats = colorFormats.data();
  std::string depthFormat =
      njs::getNamedString(env, args[0], "depthStencilFormat", "");
  if (!depthFormat.empty())
    desc.depthStencilFormat = formatFromString(depthFormat);
  desc.sampleCount = static_cast<uint32_t>(
      njs::getNamedNumber(env, args[0], "sampleCount", 1));

  WGPURenderBundleEncoder enc =
      wgpuDeviceCreateRenderBundleEncoder(device, &desc);
  napi_value obj = njs::wrapHandle(env, enc, [](napi_env, void* d, void*) {
    if (d)
      wgpuRenderBundleEncoderRelease(static_cast<WGPURenderBundleEncoder>(d));
  });
  njs::setMethod(env, obj, "setPipeline", bundleSetPipeline);
  njs::setMethod(env, obj, "setBindGroup", bundleSetBindGroup);
  njs::setMethod(env, obj, "setVertexBuffer", bundleSetVertexBuffer);
  njs::setMethod(env, obj, "setIndexBuffer", bundleSetIndexBuffer);
  njs::setMethod(env, obj, "draw", bundleDraw);
  njs::setMethod(env, obj, "drawIndexed", bundleDrawIndexed);
  njs::setMethod(env, obj, "finish", bundleFinish);
  return obj;
}

}  // namespace webgpu
