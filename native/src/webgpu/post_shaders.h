// WGSL do composite HDR COM a cadeia de pós atmosférico (SPEC-0790, ADR-0789).
// PURO (só strings), testado no cortex_host_tests.
//
// O composite sem a cadeia continua sendo `kUnderwaterWgsl + kHdrBlitShader`,
// intocado (o teste confere o hash). A variante com a cadeia é DERIVADA dele: o
// trecho da cadeia (bindings 6..11 e as funções) vem na frente e a soma da cena
// com o bloom passa a usar `postScene(scene, uv)` — um único ponto de troca, de
// modo que ACES, vinheta, água e UI continuam sendo os mesmos nos dois.
#pragma once

#include <string>

namespace webgpu {

/** Bindings da cadeia no composite (depois dos 0..5 do composite HDR). */
constexpr unsigned kPostDepthBinding = 6;
constexpr unsigned kPostUniformBinding = 7;
constexpr unsigned kPostAoBinding = 8;
constexpr unsigned kPostShaftsBinding = 9;
constexpr unsigned kPostDofFarBinding = 10;
constexpr unsigned kPostDofNearBinding = 11;

/**
 * Trecho comum aos módulos do pós: `struct Post` e as funções de profundidade
 * (`sceneDepth`, `viewFromDepth`, `worldFromDepth`). O módulo que o inclui declara
 * `depthTex` (texture_depth_2d) e `pfx` (uniform Post).
 */
extern const char* const kPostCommonWgsl;

/** AO e neblina sobre a cor da cena (`foggedScene`): composite e preparo do desfoque. */
extern const char* const kPostFogWgsl;

/** Raio do desfoque por pixel (`dofRadius`) e a rampa dele (SPEC-0826). */
extern const char* const kDofRadiusWgsl;

/** Mistura do desfoque no composite: bindings 10 e 11 e `depthOfField`. */
extern const char* const kDofCompositeWgsl;

/** Chuva (SPEC-0844): `rainOver(cor, uv)`, depois do desfoque. */
extern const char* const kRainWgsl;

/** Gotas na lente (SPEC-0842): `lensDrops(uv)` → uv entortada, sombra, brilho. */
extern const char* const kLensDropsWgsl;

/** Linha do composite HDR que dá a UV da cena (tem que existir uma vez só). */
extern const char* const kLensAnchor;

/** Passes do desfoque: `fsPrepare`, `fsTile`, `fsFar`, `fsNear`, bindings 0..5. */
extern const char* const kDofWgsl;

/** Módulo do desfoque: comum + raio + neblina + passes. */
std::string buildDofWgsl();

/** Passes do AO (SPEC-0791): `fsAo` e `fsBlur`, bindings 0..3 (profundidade, Post, núcleo, AO de origem). */
extern const char* const kAoWgsl;

/** Módulo do AO: `kPostCommonWgsl + kAoWgsl`. */
std::string buildAoWgsl();

/** Passes dos raios (SPEC-0793): `fsMask` e `fsRadial`, bindings 0..3 (profundidade, Post, origem, sampler). */
extern const char* const kGodraysWgsl;

/** Módulo dos raios: `kPostCommonWgsl + kGodraysWgsl`. */
std::string buildGodraysWgsl();

/** Linha do composite HDR que recebe a cadeia (tem que existir uma vez só). */
extern const char* const kPostAnchor;

/**
 * Módulo completo do composite com a cadeia:
 * `kUnderwaterWgsl` + a cadeia + `kHdrBlitShader` com {@link kPostAnchor} e {@link kLensAnchor} trocadas.
 * Vazio se uma âncora não aparece exatamente uma vez (o teste pega).
 */
std::string buildPostCompositeWgsl();

/** Módulo do composite HDR SEM a cadeia (o de antes): `kUnderwaterWgsl + kHdrBlitShader`. */
std::string buildHdrCompositeWgsl();

/** FNV-1a de 64 bits (o teste de igualdade do WGSL). */
unsigned long long fnv1a64(const std::string& text);

}  // namespace webgpu
