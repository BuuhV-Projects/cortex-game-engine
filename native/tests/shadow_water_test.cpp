// Testes da água Gerstner no passe de sombra nativo (SPEC-0810, ADR-0809).
//
// Três garantias: o gate deixa a água com parâmetros no host seguir para o desenho e tira da lista (sem recusar a
// cascata) a que não tem parâmetros ou é instanciada; o uniforme da água leva as linhas e o tempo nas colunas certas
// com as matrizes separadas em float nas duas rotas; e o store guarda, esquece e poda como o do vento.
#include <vector>

#include "../src/render/shadow_pass_uniforms.h"
#include "../src/render/water_store.h"
#include "../src/scene/shadow_caster_enumerator.h"
#include "../src/scene/shadow_pass_gate.h"
#include "harness.h"

namespace {

using render::composeShadowUniform;
using render::ShadowCasterUniforms;
using render::WaterParams;

float identidade[16] = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1};
constexpr int32_t kGeometria = 7;
constexpr int32_t kNoComAgua = 1;
constexpr int32_t kNoSemAgua = 4;
constexpr float kTempo = 3.5f;
/** Matrizes com valores distintos por elemento, para conferir qual foi parar onde. */
constexpr double kModel[16] = {2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 10, 1, -5, 1};
constexpr double kViewProj[16] = {0.5, 0, 0, 0, 0, 0.25, 0, 0, 0, 0, -0.1, 0, 0, 0, 0.3, 1};
constexpr double kView[16] = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -2, -8, 1};

WaterParams parametros() {
  WaterParams p;
  const float waves[] = {16.0f, 0.05f, 0.7f, 0.3f};
  const float shape[] = {0.6f, 1.18f, 0.82f, 1.0f};
  for (int i = 0; i < render::kWaterRowFloats; i++) {
    p.waves[i] = waves[i];
    p.shape[i] = shape[i];
  }
  p.dirX = 0.8f;
  p.dirZ = 0.6f;
  return p;
}

bool geometriaPresente(int32_t geometryId, void*) { return geometryId == kGeometria; }
bool instanciasPresentes(int32_t, void*) { return true; }
bool aguaPresente(int32_t node, void*) { return node == kNoComAgua; }

std::vector<float> planosAmplos() {
  std::vector<float> planos(scene::kFrustumPlanes * 4, 0.0f);
  for (int i = 0; i < scene::kFrustumPlanes; i++) {
    planos[static_cast<size_t>(i) * 4 + 1] = 1.0f;
    planos[static_cast<size_t>(i) * 4 + 3] = 1.0e6f;
  }
  return planos;
}

scene::NodeDesc caster(uint16_t extras) {
  scene::NodeDesc no;
  no.parent = scene::kNoParent;
  no.flags = static_cast<uint16_t>(scene::kNodeDrawable | scene::kNodeCastShadow | scene::kNodeSkipAngularCull | extras);
  no.geometryId = kGeometria;
  no.bounds = scene::Bounds{0, 0, 0, 1};
  return no;
}

/** Espelho com os nós dados, enumerado e passado pelo gate com a consulta da água. */
scene::ShadowGateResult avaliar(const std::vector<scene::NodeDesc>& nos, std::vector<scene::NodeIndex>& lista) {
  scene::SceneMirror espelho;
  CHECK(espelho.build(nos));
  const auto planos = planosAmplos();
  espelho.updateAndCull(identidade, planos.data());
  scene::ShadowCasterEnumerator enumerador;
  enumerador.enumerate(espelho, scene::ShadowCasterParams{}, planos.data());
  scene::ShadowGateFrame frame;
  frame.sceneNodeCount = static_cast<int32_t>(nos.size());
  return scene::evaluateShadowPassGate(espelho, enumerador.casters(), frame, geometriaPresente, nullptr,
                                       instanciasPresentes, nullptr, &lista, nullptr, nullptr, aguaPresente);
}

}  // namespace

namespace tests {

void testShadowGateAguaComParametrosDesenhaSemParametrosSai() {
  // nó 0 comum, nó 1 água com parâmetros, nó 2 comum, nó 3 água instanciada (com parâmetros não: só o nó 1 tem),
  // nó 4 água sem parâmetros: só as duas águas sem suporte saem, e a cascata segue no C++.
  std::vector<scene::NodeDesc> nos{caster(0), caster(scene::kNodeWater), caster(0),
                                   caster(scene::kNodeWater | scene::kNodeInstanced), caster(scene::kNodeWater)};
  std::vector<scene::NodeIndex> lista;
  const scene::ShadowGateResult r = avaliar(nos, lista);
  CHECK(r.accepted);
  CHECK(r.excludedCasters == 2);
  CHECK(lista.size() == 3);
  CHECK(lista[0] == 0 && lista[1] == kNoComAgua && lista[2] == 2);
  CHECK(r.counts[static_cast<size_t>(scene::ShadowGateRefusal::kPositionNode)] == 0);
  (void)kNoSemAgua;
}

void testShadowUniformAguaNasColunasEMatrizesEmFloat() {
  const WaterParams p = parametros();
  // Rota do CSM (sem `projection`/`view`): model, identidade e viewProj, em float.
  ShadowCasterUniforms csm;
  composeShadowUniform(csm, kViewProj, nullptr, nullptr, kModel, nullptr, nullptr, nullptr, &p, kTempo);
  for (int i = 0; i < render::kShadowMatrixElements; i++) {
    CHECK(csm.matrices.model[i] == static_cast<float>(kModel[i]));
    CHECK(csm.matrices.view[i] == identidade[i]);
    CHECK(csm.matrices.projection[i] == static_cast<float>(kViewProj[i]));
  }
  for (int i = 0; i < render::kWaterRowFloats; i++) {
    CHECK(csm.uvTransform[render::kWaterWavesColumn * render::kUvColumnFloats + i] == p.waves[i]);
    CHECK(csm.uvTransform[render::kWaterShapeColumn * render::kUvColumnFloats + i] == p.shape[i]);
  }
  const float* extra = csm.uvTransform + render::kWaterExtraColumn * render::kUvColumnFloats;
  CHECK(extra[0] == p.dirX);
  CHECK(extra[1] == p.dirZ);
  CHECK(extra[render::kWaterTimeRow] == kTempo);
  CHECK(csm.alphaTest == 0.0f);
  // Rota do mapa do sol: `view` e `projection` passam como vieram.
  ShadowCasterUniforms sol;
  composeShadowUniform(sol, kViewProj, kViewProj, kView, kModel, nullptr, nullptr, nullptr, &p, kTempo);
  for (int i = 0; i < render::kShadowMatrixElements; i++) {
    CHECK(sol.matrices.view[i] == static_cast<float>(kView[i]));
  }
}

void testWaterStoreGuardaEsqueceELapide() {
  render::WaterStore store;
  store.set(kNoComAgua, parametros());
  store.set(kNoSemAgua, parametros());
  CHECK(store.find(kNoComAgua) != nullptr);
  CHECK(store.find(kNoComAgua)->dirX == parametros().dirX);
  store.eraseIf([](int32_t node) { return node == kNoSemAgua; });
  CHECK(store.find(kNoSemAgua) == nullptr);
  CHECK(store.find(kNoComAgua) != nullptr);
  store.setTime(kTempo);
  store.clear();
  CHECK(store.find(kNoComAgua) == nullptr);
  CHECK(store.time() == kTempo);  // limpar os nós não apaga o tempo
}

}  // namespace tests
