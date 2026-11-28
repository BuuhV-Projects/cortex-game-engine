// compute_pass — o GPUComputePassEncoder (beginComputePass do command
// encoder). Saiu do commands.cpp, que passava de 500 linhas (SPEC-0761); sem
// mudança de comportamento.

#include <cstdint>

#include "../napi/napi_util.h"
#include "internal.h"

namespace webgpu {
namespace {

napi_value computeSetPipeline(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value args[1];
  auto* pass = static_cast<WGPUComputePassEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (pass && argc >= 1) {
    auto* pipeline =
        static_cast<WGPUComputePipeline>(njs::unwrapValue(env, args[0]));
    if (pipeline) wgpuComputePassEncoderSetPipeline(pass, pipeline);
  }
  return njs::undefined(env);
}

napi_value computeSetBindGroup(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value args[2];
  auto* pass = static_cast<WGPUComputePassEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (pass && argc >= 2) {
    double index = 0;
    napi_get_value_double(env, args[0], &index);
    auto* group = static_cast<WGPUBindGroup>(njs::unwrapValue(env, args[1]));
    if (group) {
      wgpuComputePassEncoderSetBindGroup(pass, static_cast<uint32_t>(index),
                                         group, 0, nullptr);
    }
  }
  return njs::undefined(env);
}

napi_value computeDispatch(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value args[3];
  auto* pass = static_cast<WGPUComputePassEncoder>(
      njs::unwrapThis(env, info, &argc, args));
  if (!pass || argc < 1) return njs::undefined(env);
  double v[3] = {1, 1, 1};
  for (size_t i = 0; i < argc && i < 3; ++i)
    napi_get_value_double(env, args[i], &v[i]);
  wgpuComputePassEncoderDispatchWorkgroups(
      pass, static_cast<uint32_t>(v[0]), static_cast<uint32_t>(v[1]),
      static_cast<uint32_t>(v[2]));
  return njs::undefined(env);
}

napi_value computeEnd(napi_env env, napi_callback_info info) {
  size_t argc = 0;
  auto* pass = static_cast<WGPUComputePassEncoder>(
      njs::unwrapThis(env, info, &argc, nullptr));
  if (pass) wgpuComputePassEncoderEnd(pass);
  return njs::undefined(env);
}

}  // namespace

napi_value encoderBeginComputePass(napi_env env, napi_callback_info info) {
  size_t argc = 0;
  auto* encoder = static_cast<WGPUCommandEncoder>(
      njs::unwrapThis(env, info, &argc, nullptr));
  if (!encoder) return njs::undefined(env);
  WGPUComputePassEncoder pass =
      wgpuCommandEncoderBeginComputePass(encoder, nullptr);
  napi_value obj = njs::wrapHandle(env, pass, [](napi_env, void* d, void*) {
    if (d) wgpuComputePassEncoderRelease(static_cast<WGPUComputePassEncoder>(d));
  });
  njs::setMethod(env, obj, "setPipeline", computeSetPipeline);
  njs::setMethod(env, obj, "setBindGroup", computeSetBindGroup);
  njs::setMethod(env, obj, "dispatchWorkgroups", computeDispatch);
  njs::setMethod(env, obj, "end", computeEnd);
  return obj;
}

}  // namespace webgpu
