// Ponte da água Gerstner no passe de sombra nativo (SPEC-0810).
#pragma once

#include <node_api.h>

namespace shims {

/**
 * Registra `__cortexShadowWater` no global:
 *
 * - `set(no, wavesX, wavesY, wavesZ, wavesW, shapeX, shapeY, shapeZ, shapeW, dirX, dirZ)` → `boolean` — guarda a
 *   água do nó do espelho; `false` = nó que não existe (ou lápide): o gate exclui o nó marcado com água.
 * - `erase(no)` — o nó não é mais água.
 * - `time(t)` — o `shaderTime` do quadro.
 *
 * O JS só chama quando o espelho tem nó de água (`ShadowWaterSync.ts`).
 */
void registerShadowWater(napi_env env);

}  // namespace shims
