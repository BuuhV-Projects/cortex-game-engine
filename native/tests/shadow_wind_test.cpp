// Testes do vento da vegetação no passe de sombra nativo (SPEC-0795).
//
// Três garantias: o gate não recusa o nó com vento quando o host tem os parâmetros dele (e o tira da
// lista quando não tem — nunca a sombra parada de uma árvore que balança, ADR-0809); o uniforme do caster sem vento
// é byte a byte o de antes; e com vento os parâmetros caem nos floats que o recorte não lê.
#include <cstring>
#include <vector>

#include "../src/render/shadow_pass_uniforms.h"
#include "../src/render/wind_store.h"
#include "../src/scene/shadow_caster_enumerator.h"
#include "../src/scene/shadow_pass_gate.h"
#include "harness.h"

namespace {

using render::composeShadowUniform;
using render::ShadowCasterUniforms;
using render::WindGlobals;
using render::WindParams;
using scene::ShadowGateRefusal;

constexpr double kIdentity[16] = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1};
float identidade[16] = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1};
constexpr int32_t kGeometria = 7;
constexpr float kAlphaTest = 0.5f;
constexpr float kUvScale = 2.0f;
constexpr int32_t kNoComVento = 0;
constexpr int32_t kNoSemVento = 3;

WindParams parametros() {
  WindParams p;
  p.strength = 0.4f;
  p.flex = 2.0f;
  p.yScale = 0.25f;
  p.yOffset = 0.125f;
  return p;
}

WindGlobals globais() {
  WindGlobals g;
  g.dirX = 0.6f;
  g.dirZ = 0.8f;
  g.frequency = 1.5f;
  g.gust = 0.35f;
  g.time = 2.0f;
  return g;
}

bool geometriaPresente(int32_t geometryId, void*) { return geometryId == kGeometria; }
bool instanciasPresentes(int32_t, void*) { return true; }
bool ventoPresente(int32_t node, void*) { return node == kNoComVento; }

std::vector<float> planosAmplos() {
  std::vector<float> planos(scene::kFrustumPlanes * 4, 0.0f);
  for (int i = 0; i < scene::kFrustumPlanes; i++) {
    planos[static_cast<size_t>(i) * 4 + 1] = 1.0f;
    planos[static_cast<size_t>(i) * 4 + 3] = 1.0e6f;
  }
  return planos;
}

/** Um `InstancedMesh` desenhável com sombra e as flags extras dadas. */
scene::ShadowGateResult avaliar(uint16_t extras, scene::WindPresence vento) {
  scene::NodeDesc no;
  no.parent = scene::kNoParent;
  no.flags = scene::kNodeDrawable | scene::kNodeCastShadow | scene::kNodeInstanced | scene::kNodeSkipAngularCull | extras;
  no.geometryId = kGeometria;
  no.bounds = scene::Bounds{0, 0, 0, 1};
  scene::SceneMirror espelho;
  CHECK(espelho.build({no}));
  const auto planos = planosAmplos();
  espelho.updateAndCull(identidade, planos.data());
  scene::ShadowCasterEnumerator enumerador;
  scene::ShadowCasterParams params;
  enumerador.enumerate(espelho, params, planos.data());
  scene::ShadowGateFrame frame;
  frame.sceneNodeCount = 1;
  return scene::evaluateShadowPassGate(espelho, enumerador.casters(), frame, geometriaPresente, nullptr,
                                       instanciasPresentes, nullptr, nullptr, nullptr, vento);
}

}  // namespace

namespace tests {

void testShadowGateVentoComParametrosAceitaSemRecusa() {
  // Com os parâmetros no host, o nó com vento passa (não é mais `position-node`).
  CHECK(avaliar(scene::kNodeWind, ventoPresente).accepted);
  // Sem a consulta (ou sem os parâmetros), o nó sai da lista sem recusar a cascata (SPEC-0810, ADR-0809).
  const scene::ShadowGateResult sem = avaliar(scene::kNodeWind, nullptr);
  CHECK(sem.accepted);
  CHECK(sem.excludedCasters == 1);
  // `positionNode` comum também sai, mesmo com a consulta do vento.
  const scene::ShadowGateResult outro = avaliar(scene::kNodePositionNode, ventoPresente);
  CHECK(outro.accepted);
  CHECK(outro.excludedCasters == 1);
  // Sem nenhuma das duas flags, o vento não muda nada.
  CHECK(avaliar(0, nullptr).accepted);
}

void testShadowUniformSemVentoIgualAoDeAntes() {
  render::AlphaClipEntry recorte;
  recorte.alphaTest = kAlphaTest;
  recorte.uvTransform[0] = kUvScale;
  ShadowCasterUniforms antes;
  ShadowCasterUniforms semVento;
  ShadowCasterUniforms soParametros;
  composeShadowUniform(antes, kIdentity, nullptr, nullptr, kIdentity, &recorte);
  composeShadowUniform(semVento, kIdentity, nullptr, nullptr, kIdentity, &recorte, nullptr, nullptr);
  const WindParams p = parametros();
  composeShadowUniform(soParametros, kIdentity, nullptr, nullptr, kIdentity, &recorte, &p, nullptr);
  CHECK(std::memcmp(&antes, &semVento, sizeof(antes)) == 0);
  CHECK(std::memcmp(&antes, &soParametros, sizeof(antes)) == 0);
}

void testShadowUniformComVentoNoPreenchimento() {
  render::AlphaClipEntry recorte;
  recorte.alphaTest = kAlphaTest;
  recorte.uvTransform[0] = kUvScale;
  ShadowCasterUniforms antes;
  ShadowCasterUniforms comVento;
  const WindParams p = parametros();
  const WindGlobals g = globais();
  composeShadowUniform(antes, kIdentity, nullptr, nullptr, kIdentity, &recorte);
  composeShadowUniform(comVento, kIdentity, nullptr, nullptr, kIdentity, &recorte, &p, &g);
  // Matrizes, alphaTest e as linhas .xy do uvTransform (o que o recorte lê) ficam iguais.
  CHECK(std::memcmp(&antes.matrices, &comVento.matrices, sizeof(antes.matrices)) == 0);
  CHECK(comVento.alphaTest == kAlphaTest);
  for (uint32_t c = 0; c < render::kUvColumns; ++c) {
    CHECK(comVento.uvTransform[c * render::kUvColumnFloats] == antes.uvTransform[c * render::kUvColumnFloats]);
    CHECK(comVento.uvTransform[c * render::kUvColumnFloats + 1] == antes.uvTransform[c * render::kUvColumnFloats + 1]);
  }
  // uv0.zw = direção · força, uv1.zw = yScale, yOffset, uv2.zw = flex, t · f; gust no preenchimento.
  CHECK(comVento.uvTransform[2] == g.dirX * p.strength);
  CHECK(comVento.uvTransform[3] == g.dirZ * p.strength);
  CHECK(comVento.uvTransform[6] == p.yScale);
  CHECK(comVento.uvTransform[7] == p.yOffset);
  CHECK(comVento.uvTransform[10] == p.flex);
  CHECK(comVento.uvTransform[11] == g.time * g.frequency);
  CHECK(comVento.padding[0] == g.gust);
}

void testWindStoreGuardaEsqueceELapide() {
  render::WindStore store;
  store.set(kNoComVento, parametros());
  store.set(kNoSemVento, parametros());
  CHECK(store.find(kNoComVento) != nullptr);
  CHECK(store.find(kNoComVento)->strength == parametros().strength);
  store.eraseIf([](int32_t node) { return node == kNoSemVento; });
  CHECK(store.find(kNoSemVento) == nullptr);
  CHECK(store.find(kNoComVento) != nullptr);
  store.erase(kNoComVento);
  CHECK(store.find(kNoComVento) == nullptr);
  store.setGlobals(globais());
  store.clear();
  CHECK(store.globals().gust == globais().gust);  // limpar os nós não apaga as globais
}

}  // namespace tests
