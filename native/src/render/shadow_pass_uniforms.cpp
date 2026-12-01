// Ver shadow_pass_uniforms.h (SPEC-0690).
#include "shadow_pass_uniforms.h"

namespace render {

namespace {

/** O vento nos floats livres: `uv0.zw` = direção · força, `uv1.zw` = yScale, yOffset, `uv2.zw` = flex, t · f. */
void escreverVento(ShadowCasterUniforms& u, const WindParams& v, const WindGlobals& g) {
  float* direcao = u.uvTransform + kWindDirectionColumn * kUvColumnFloats;
  float* altura = u.uvTransform + kWindHeightColumn * kUvColumnFloats;
  float* onda = u.uvTransform + kWindWaveColumn * kUvColumnFloats;
  direcao[kWindRowZ] = g.dirX * v.strength;
  direcao[kWindRowW] = g.dirZ * v.strength;
  altura[kWindRowZ] = v.yScale;
  altura[kWindRowW] = v.yOffset;
  onda[kWindRowZ] = v.flex;
  onda[kWindRowW] = g.time * g.frequency;
  u.padding[kWindGustPadding] = g.gust;
}

/** A água nas colunas do `uvTransform` e as matrizes em float, na ordem do `three` (SPEC-0810). */
void escreverAgua(ShadowCasterUniforms& u, const double viewProjection[16], const double* projection, const double* view,
                  const double model[16], const WaterParams& a, float tempo) {
  // Sem `projection`/`view` (CSM), o par vira (viewProj, identidade): o shader compõe `P·(V·(M·p + gerstner))`.
  const double* p = projection ? projection : viewProjection;
  const double* v = view;
  for (int i = 0; i < kShadowMatrixElements; i++) {
    const bool diagonal = i % (kShadowMatrixSide + 1) == 0;
    u.matrices.model[i] = static_cast<float>(model[i]);
    u.matrices.view[i] = v ? static_cast<float>(v[i]) : (diagonal ? 1.0f : 0.0f);
    u.matrices.projection[i] = static_cast<float>(p[i]);
  }
  float* waves = u.uvTransform + kWaterWavesColumn * kUvColumnFloats;
  float* shape = u.uvTransform + kWaterShapeColumn * kUvColumnFloats;
  float* extra = u.uvTransform + kWaterExtraColumn * kUvColumnFloats;
  for (int i = 0; i < kWaterRowFloats; i++) {
    waves[i] = a.waves[i];
    shape[i] = a.shape[i];
  }
  extra[0] = a.dirX;
  extra[1] = a.dirZ;
  extra[kWaterTimeRow] = tempo;
}

}  // namespace

void composeShadowUniform(ShadowCasterUniforms& u, const double viewProjection[16], const double* projection,
                          const double* view, const double model[16], const AlphaClipEntry* recorte,
                          const WindParams* vento, const WindGlobals* globais, const WaterParams* agua,
                          float tempoAgua) {
  u = {};
  if (agua) {
    escreverAgua(u, viewProjection, projection, view, model, *agua, tempoAgua);
    return;
  }
  shadowCasterMatrices(viewProjection, projection, view, model, u.matrices);
  u.alphaTest = recorte ? recorte->alphaTest : 0.0f;
  for (uint32_t c = 0; c < kUvColumns; ++c) {
    for (uint32_t l = 0; l < kUvRows; ++l) {
      u.uvTransform[c * kUvColumnFloats + l] = recorte ? recorte->uvTransform[c * kUvRows + l] : 0.0f;
    }
  }
  if (vento && globais) escreverVento(u, *vento, *globais);
}

ShadowCasterUniforms& ShadowUniformStaging::at(uint32_t slot) {
  if (slot >= slots_.size()) slots_.resize(static_cast<size_t>(slot) + 1);
  if (slot >= used_) used_ = slot + 1;
  return slots_[slot];
}

}  // namespace render
