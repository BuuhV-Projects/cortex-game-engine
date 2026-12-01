// Ver shadow_water_shim.h (SPEC-0810).
#include "shadow_water_shim.h"

#include "../napi/napi_util.h"
#include "../render/water_store.h"
#include "../scene/scene_mirror.h"
#include "scene_mirror_shim.h"

namespace shims {
namespace {

/** Args de `set`: nó + `waves` (4) + `shape` (4) + direção (2). */
constexpr size_t kArgsSet = 1 + 2 * render::kWaterRowFloats + 2;
constexpr size_t kArgsOne = 1;
constexpr size_t kWavesArg = 1;
constexpr size_t kShapeArg = kWavesArg + render::kWaterRowFloats;
constexpr size_t kDirArg = kShapeArg + render::kWaterRowFloats;

float numero(napi_env env, napi_value valor) {
  double bruto = 0.0;
  napi_get_value_double(env, valor, &bruto);
  return static_cast<float>(bruto);
}

/** O nó existe no espelho e não é lápide? (como no vento) */
bool noVivo(int32_t node) {
  const scene::SceneMirror* espelho = builtSceneMirror();
  return espelho != nullptr && node >= 0 && static_cast<size_t>(node) < espelho->size() &&
         !espelho->removed(static_cast<scene::NodeIndex>(node));
}

napi_value jsSet(napi_env env, napi_callback_info info) {
  size_t argc = kArgsSet;
  napi_value args[kArgsSet];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  bool ok = false;
  if (argc >= kArgsSet) {
    const auto node = static_cast<int32_t>(numero(env, args[0]));
    if (noVivo(node)) {
      render::WaterParams p;
      for (int i = 0; i < render::kWaterRowFloats; i++) {
        p.waves[i] = numero(env, args[kWavesArg + i]);
        p.shape[i] = numero(env, args[kShapeArg + i]);
      }
      p.dirX = numero(env, args[kDirArg]);
      p.dirZ = numero(env, args[kDirArg + 1]);
      render::waterStore().set(node, p);
      ok = true;
    } else {
      render::waterStore().erase(node);
    }
  }
  napi_value saida = nullptr;
  napi_get_boolean(env, ok, &saida);
  return saida;
}

napi_value jsErase(napi_env env, napi_callback_info info) {
  size_t argc = kArgsOne;
  napi_value args[kArgsOne];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  if (argc >= kArgsOne) render::waterStore().erase(static_cast<int32_t>(numero(env, args[0])));
  return njs::undefined(env);
}

napi_value jsTime(napi_env env, napi_callback_info info) {
  size_t argc = kArgsOne;
  napi_value args[kArgsOne];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  if (argc >= kArgsOne) render::waterStore().setTime(numero(env, args[0]));
  return njs::undefined(env);
}

}  // namespace

void registerShadowWater(napi_env env) {
  napi_value api = nullptr;
  napi_create_object(env, &api);
  njs::setMethod(env, api, "set", jsSet);
  njs::setMethod(env, api, "erase", jsErase);
  njs::setMethod(env, api, "time", jsTime);
  napi_value global = nullptr;
  napi_get_global(env, &global);
  napi_set_named_property(env, global, "__cortexShadowWater", api);
}

}  // namespace shims
