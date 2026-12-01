// Água Gerstner na sombra nativa (SPEC-0810, ADR-0809).
//
// O passe principal desenha a água pelo modelo `cortexWaterSurface` (SPEC-0808); para a sombra nativa deslocar o
// vértice do mesmo jeito, o host precisa das linhas `waves`, `shape` e da direção do vento de cada nó, mais o tempo do
// quadro. É o que este store guarda, no molde do `WindStore`: só números, mandados pelo `ShadowWaterSync.ts`.
#pragma once

#include <cstdint>
#include <iterator>
#include <unordered_map>

namespace render {

/** Floats de uma linha `vec4` da água. */
constexpr int kWaterRowFloats = 4;

/** Parâmetros de um nó: `waves` = (nº, frequência, amplitude, choppy); `shape` = (spread, freqMul, ampMul, velocidade). */
struct WaterParams {
  float waves[kWaterRowFloats] = {};
  float shape[kWaterRowFloats] = {};
  float dirX = 1.0f;
  float dirZ = 0.0f;
};

/** Nó do espelho → água; mais o `shaderTime` do quadro (s). */
class WaterStore {
 public:
  void set(int32_t node, const WaterParams& params) { nodes_[node] = params; }

  /** A água do nó, ou `nullptr`. O ponteiro vale até o próximo `erase`/`clear` do nó. */
  const WaterParams* find(int32_t node) const {
    const auto it = nodes_.find(node);
    return it == nodes_.end() ? nullptr : &it->second;
  }

  void erase(int32_t node) { nodes_.erase(node); }

  /** Libera os nós para os quais `removed(node)` é verdadeiro (slot virou lápide). */
  template <typename Removed>
  void eraseIf(Removed removed) {
    for (auto it = nodes_.begin(); it != nodes_.end();) {
      it = removed(it->first) ? nodes_.erase(it) : std::next(it);
    }
  }

  /** Esquece os nós (espelho reconstruído); o tempo fica. */
  void clear() { nodes_.clear(); }

  void setTime(float time) { time_ = time; }
  float time() const { return time_; }

 private:
  std::unordered_map<int32_t, WaterParams> nodes_;
  float time_ = 0.0f;
};

/** O store do processo (um runtime, uma cena), como o `windStore()`. */
WaterStore& waterStore();

}  // namespace render
