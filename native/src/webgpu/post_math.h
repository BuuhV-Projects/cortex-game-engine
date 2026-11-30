// Matemática do pós atmosférico (ADR-0789) em C++ puro, espelho do WGSL do host
// (post_shaders.cpp, post_ao.cpp, post_godrays.cpp) e da referência em JS
// (`src/core/postfx/*Math.ts`). Testada no cortex_host_tests com os mesmos casos
// do vitest: é a paridade de fórmula entre os alvos.
#pragma once

namespace webgpu {

// ── Neblina de altura (SPEC-0792) ───────────────────────────────────────────

/** Teto do expoente (o `exp` do f32 estoura acima). Igual a FOG_MAX_EXPONENT do JS. */
constexpr float kFogMaxExponent = 80.0f;
/** Abaixo disso `(1 − e^{−k})/k` vale o limite 1. Igual a FOG_EPSILON do JS. */
constexpr float kFogEpsilon = 1e-4f;

/** Integral da densidade `density·e^{−falloff·(y−base)}` no raio de `camY` a `pointY`. */
float heightFogIntegral(float camY, float pointY, float distance, float density, float baseHeight, float falloff);

/** Opacidade `min(1 − e^{−∫}, maxOpacity)`. */
float heightFogOpacity(float camY, float pointY, float distance, float density, float baseHeight, float falloff,
                       float maxOpacity);

/** Lóbulo Henyey-Greenstein normalizado pelo pico, em [0, 1]. */
float scatterLobe(float cosTheta, float g);

}  // namespace webgpu
