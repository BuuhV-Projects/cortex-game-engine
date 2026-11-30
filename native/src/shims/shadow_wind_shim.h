// Ponte do vento da vegetação no passe de sombra nativo (SPEC-0795).
#pragma once

#include <node_api.h>

namespace shims {

/**
 * Registra `__cortexShadowWind` no global:
 *
 * - `set(no, strength, flex, yScale, yOffset)` → `boolean` — guarda o vento do nó do espelho; `false` = nó que não
 *   existe (ou lápide): o gate recusa o nó marcado com vento.
 * - `erase(no)` — o nó não tem mais vento.
 * - `globals(dirX, dirZ, frequency, gust, time)` — as globais do quadro.
 *
 * O JS só chama quando existe material com vento (`ShadowWindSync.ts`): sem vento, nada atravessa.
 */
void registerShadowWind(napi_env env);

}  // namespace shims
