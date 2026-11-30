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

// ── Oclusão de ambiente (SPEC-0791) ─────────────────────────────────────────

/** Amostras do núcleo do AO no uniform do WGSL (`array<vec4f, 16>`). */
constexpr int kAoKernelSize = 16;
/** Nitidez do blur bilateral: igual a `BLUR_SHARPNESS` do WGSL do AO. */
constexpr float kAoBlurSharpness = 40.0f;

/**
 * Núcleo do AO: `samples` (1..16) pontos no hemisfério +z (espaço tangente),
 * determinísticos (ângulo áureo), mais densos perto do centro. O resto fica zerado.
 */
void buildAoKernel(int samples, float out[kAoKernelSize][4]);

/** Peso do blur bilateral: 1 com a mesma profundidade, cai com a diferença relativa. */
float aoBilateralWeight(float centerZ, float sampleZ);

/** O pixel é céu (sem AO)? Profundidade 1 = plano far. */
bool aoIsSky(float depth);

}  // namespace webgpu
