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

// ── Névoa do horizonte (SPEC-0815) ──────────────────────────────────────────

/**
 * Quanto da cor da névoa entra no céu na elevação de seno `s`: `1 − smoothstep(0, sinHeight, s)`.
 * `sinHeight` ≤ 0 = desligada (0). Igual a `horizonFogAmount` do JS.
 */
float horizonFogAmount(float s, float sinHeight);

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

// ── Raios de sol/lua (SPEC-0793) ────────────────────────────────────────────

/** Raio do disco do astro na máscara (UV corrigida pelo aspecto): cheio até o interno, zero no externo. */
constexpr float kSunDiscInner = 0.02f;
constexpr float kSunDiscOuter = 0.08f;
/** Luminância HDR do céu acima da qual ele também entra na máscara. */
constexpr float kShaftLumThreshold = 1.0f;
/** Halo do céu claro (SPEC-0801): a luminância vale cheia até o interno e some no externo (mesma UV do disco). */
constexpr float kShaftHaloInner = 0.15f;
constexpr float kShaftHaloOuter = 0.35f;
/** Exposição do desfoque radial: a mesma do `radialBlur` do three (paridade com o navegador). */
constexpr float kShaftExposure = 5.0f;

/**
 * Máscara dos raios: só céu; disco do astro + luminância acima do limiar no halo em volta dele. Com
 * `maxLuminance` > 0 o termo da luminância para nesse teto (SPEC-0803); 0 = sem teto.
 */
float shaftMask(float depth, float distanceToSun, float luminance, float maxLuminance = 0.0f);

/** Peso da amostra `i` do desfoque radial: `weight · decay^i` (GPU Gems 3). */
float shaftSampleWeight(int i, float decay, float weight);

/**
 * Valor dos raios num pixel, a partir das amostras da máscara em direção ao
 * astro (`samples[0..count)`, a primeira a um passo do pixel) e da máscara no
 * próprio pixel: `0,5 · (Σ wᵢ·sᵢ / count) · exposição + base` — a conta do
 * `radialBlur` do three.
 */
float shaftValue(const float* samples, int count, float base, float decay, float weight);

// ── Desfoque de profundidade (SPEC-0826) ────────────────────────────────────

/** Lado do bloco (px de meia resolução) do maior raio da frente: igual a `DOF_TILE` do WGSL e do JS. */
constexpr unsigned kDofTile = 32;
/** Lado do passo intermediário dos blocos: igual a `DOF_TILE_FINE`. */
constexpr unsigned kDofTileFine = 8;
/**
 * Teto de linhas dos passes: igual a `DOF_MAX_HEIGHT` do JS. A cena do host é supersampled (até 2×): sem o teto,
 * "meia resolução" era a tela inteira e o efeito custava 5,4 ms numa RX 6600.
 */
constexpr unsigned kDofMaxHeight = 540;
/** Distância mínima à câmera (m): igual a `DOF_MIN_DISTANCE` do WGSL e do JS. */
constexpr float kDofMinDistance = 1e-3f;

/**
 * Raio do círculo de confusão em fração da altura da tela (lente fina); negativo = na
 * frente do foco. Igual a `dofRadius` do dofMath.ts.
 */
float dofRadius(float distance, float focus, float range, float blur, float maxBlur);

}  // namespace webgpu
