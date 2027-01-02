// Params por quadro do pós atmosférico (SPEC-0790, ADR-0789): layout do
// `Float32Array` que chega em `__cortexSceneHdr(cor, profundidade, params)` e o
// plano da cadeia (quais passes rodam). PURO (sem wgpu nem NAPI), testado no
// cortex_host_tests.
//
// O layout casa float a float com `src/core/postfx/postParams.ts` (POST_PARAMS)
// e com o `struct Post` do WGSL do composite (post_shaders.cpp). Blocos vec4.
// Efeito desligado = bloco zerado; sem profundidade nem params o host faz
// exatamente o de antes (composite sem a cadeia).
#pragma once

#include <cstddef>

namespace webgpu {

/** Floats do `Float32Array` de params (= POST_PARAMS.COUNT no JS). */
constexpr size_t kPostParamsFloats = 260;
/** Teto de gotas na lente (= MAX_LENS_DROPS do JS; tamanho do array no WGSL). */
constexpr int kMaxLensDrops = 16;
/** Teto de amostras do AO no host (o núcleo do WGSL tem este tamanho). */
constexpr int kMaxAoSamples = 16;
/** Teto de amostras do desfoque radial dos raios. */
constexpr int kMaxShaftSamples = 64;

/** Índice da densidade no bloco `fogColor` (rgb, densidade). */
constexpr int kFogDensityIndex = 3;
/** Índice do raio no infinito no bloco `dof`. */
constexpr int kDofBlurIndex = 2;

/** Casa com `struct Post` do WGSL: 65 vec4 = 1040 B. Índices = POST_PARAMS do JS. */
struct PostParamsUniform {
  float invProjection[16];  // 0   projeção inversa (coluna)
  float cameraWorld[16];    // 16  camera.matrixWorld (coluna)
  float camera[4];          // 32  near, far, fator do astro na tela, -
  float sunDir[4];          // 36  direção para o astro (mundo), -
  float sunUv[4];           // 40  UV de tela do astro, -, -
  float ao[4];              // 44  intensidade, raio (m), amostras, -
  float fogColor[4];        // 48  cor rgb, densidade
  float fog[4];             // 52  altura-base, queda, g, opacidade máxima
  float fogScatter[4];      // 56  cor da dispersão rgb, -
  float shafts[4];          // 60  intensidade, decaimento, peso, amostras
  float shaftsColor[4];     // 64  cor rgb, teto da luminância na máscara (0 = sem teto)
  float projection[16];     // 68  projeção (coluna): o AO projeta as amostras na tela
  float horizonFog[4];      // 84  névoa do horizonte (SPEC-0815): cor rgb, seno da altura (0 = desligada)
  float dof[4];             // 88  desfoque (SPEC-0826): foco (m), faixa nítida (m), raio (0 = desligado), teto
  float lensCount[4];       // 92  gotas na lente (SPEC-0842): quantas, -
  float lens[kMaxLensDrops * 4];  // 96  centro (u, v), raio (fração da altura), semente
  float lensTail[kMaxLensDrops];  // 160 cauda de cada gota (raios)
  float rainA[4];           // 176 chuva (SPEC-0844): quanto, opacidade (0 = desligada), tempo, inclinação
  float rainB[4];           // 180 velocidade, comprimento, largura, distância do fundo
  float rainC[4];           // 184 perto, longe, cobertura: meia largura, meia profundidade
  float rainD[4];           // 188 cobertura: x, y, z; quanto no fundo
  float rainColor[4];       // 192 cor rgb, -
  float rainZones[64];      // 196 16 zonas: de, até, quanto, -
};
static_assert(sizeof(PostParamsUniform) == kPostParamsFloats * sizeof(float), "params do pós têm 1040 B");

/**
 * Copia `count` floats de `data` para `out`, com NaN/infinito virando 0 e as
 * amostras limitadas aos tetos do WGSL. `false` (e `out` zerado) se o tamanho
 * não é o do layout — o host então trata como sem params.
 */
bool sanitizePostParams(const float* data, size_t count, PostParamsUniform& out);

/** Quais passes a cadeia roda neste quadro. */
struct PostChainPlan {
  bool post = false;    // composite com a cadeia (profundidade + params presentes)
  bool ao = false;      // pass de AO (SPEC-0791)
  bool fog = false;     // neblina de altura no composite (SPEC-0792)
  bool shafts = false;  // passes dos raios (SPEC-0793)
  bool dof = false;     // passes do desfoque (SPEC-0826)
  bool bloom = false;   // pirâmide do bloom (pulada só com força 0 E a cadeia ligada)
};

/**
 * Plano do quadro. Sem profundidade ou sem params, só o bloom roda, sempre
 * (mesmo com `bloomStrength` 0): o composite e o gpu-work são os de antes.
 */
PostChainPlan planPostChain(bool hasDepth, bool hasParams, const PostParamsUniform& p, float bloomStrength);

}  // namespace webgpu
