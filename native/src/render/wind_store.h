// Vento da vegetação na sombra nativa (SPEC-0795, ADR-0794).
//
// O passe principal (JS/WGSL) e o `three` balançam a vegetação pela fórmula única do vento; para a sombra nativa
// fazer o mesmo, o host precisa dos parâmetros de cada nó (força, curvatura e a altura normalizada do modelo) e das
// globais do quadro (direção, frequência, rajada, tempo). É o que este store guarda — no molde do `AlphaClipStore`,
// mas sem recurso de GPU: são só números, mandados pelo `ShadowWindSync.ts` antes do passe.
#pragma once

#include <cstdint>
#include <unordered_map>

namespace render {

/** Parâmetros de vento de um nó: o `userData.cortexWind` do material dele. */
struct WindParams {
  float strength = 0.0f;
  float flex = 0.0f;
  float yScale = 0.0f;
  float yOffset = 0.0f;
};

/** Globais do quadro: direção (x, z) já normalizada, frequência (rad/s), rajada e o `shaderTime` (s). */
struct WindGlobals {
  float dirX = 1.0f;
  float dirZ = 0.0f;
  float frequency = 0.0f;
  float gust = 0.0f;
  float time = 0.0f;
};

/** Nó do espelho → vento; mais as globais do quadro. */
class WindStore {
 public:
  void set(int32_t node, const WindParams& params) { nodes_[node] = params; }

  /** O vento do nó, ou `nullptr` (sem vento). O ponteiro vale até o próximo `erase`/`clear` do nó. */
  const WindParams* find(int32_t node) const {
    const auto it = nodes_.find(node);
    return it == nodes_.end() ? nullptr : &it->second;
  }

  void erase(int32_t node) { nodes_.erase(node); }

  /** Libera os nós para os quais `removed(node)` é verdadeiro (slot virou lápide). */
  template <typename Removed>
  void eraseIf(Removed removed) {
    for (auto it = nodes_.begin(); it != nodes_.end();) {
      if (removed(it->first)) {
        it = nodes_.erase(it);
      } else {
        ++it;
      }
    }
  }

  /** Esquece os nós (espelho reconstruído); as globais ficam. */
  void clear() { nodes_.clear(); }

  void setGlobals(const WindGlobals& globals) { globals_ = globals; }
  const WindGlobals& globals() const { return globals_; }

 private:
  std::unordered_map<int32_t, WindParams> nodes_;
  WindGlobals globals_;
};

/** O store do processo (um runtime, uma cena), como o `alphaClipStore()`. */
WindStore& windStore();

}  // namespace render
