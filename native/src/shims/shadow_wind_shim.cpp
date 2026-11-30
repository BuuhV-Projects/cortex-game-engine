// Ver shadow_wind_shim.h (SPEC-0795).
#include "shadow_wind_shim.h"

#include "../napi/napi_util.h"
#include "../render/wind_store.h"
#include "../scene/scene_mirror.h"
#include "scene_mirror_shim.h"

namespace shims {
namespace {

/** Args de `set` e de `globals` (ver o header). */
constexpr size_t kArgsSet = 5;
constexpr size_t kArgsGlobals = 5;
constexpr size_t kArgsErase = 1;

float numero(napi_env env, napi_value valor) {
  double bruto = 0.0;
  napi_get_value_double(env, valor, &bruto);
  return static_cast<float>(bruto);
}

/** O nó existe no espelho e não é lápide? (como no recorte alfa) */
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
      render::WindParams p;
      p.strength = numero(env, args[1]);
      p.flex = numero(env, args[2]);
      p.yScale = numero(env, args[3]);
      p.yOffset = numero(env, args[4]);
      render::windStore().set(node, p);
      ok = true;
    } else {
      render::windStore().erase(node);
    }
  }
  napi_value saida = nullptr;
  napi_get_boolean(env, ok, &saida);
  return saida;
}

napi_value jsErase(napi_env env, napi_callback_info info) {
  size_t argc = kArgsErase;
  napi_value args[kArgsErase];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  if (argc >= kArgsErase) render::windStore().erase(static_cast<int32_t>(numero(env, args[0])));
  return njs::undefined(env);
}

napi_value jsGlobals(napi_env env, napi_callback_info info) {
  size_t argc = kArgsGlobals;
  napi_value args[kArgsGlobals];
  napi_get_cb_info(env, info, &argc, args, nullptr, nullptr);
  if (argc >= kArgsGlobals) {
    render::WindGlobals g;
    g.dirX = numero(env, args[0]);
    g.dirZ = numero(env, args[1]);
    g.frequency = numero(env, args[2]);
    g.gust = numero(env, args[3]);
    g.time = numero(env, args[4]);
    render::windStore().setGlobals(g);
  }
  return njs::undefined(env);
}

}  // namespace

void registerShadowWind(napi_env env) {
  napi_value api = nullptr;
  napi_create_object(env, &api);
  njs::setMethod(env, api, "set", jsSet);
  njs::setMethod(env, api, "erase", jsErase);
  njs::setMethod(env, api, "globals", jsGlobals);
  napi_value global = nullptr;
  napi_get_global(env, &global);
  napi_set_named_property(env, global, "__cortexShadowWind", api);
}

}  // namespace shims
