// Grade de alturas do Terrain pro raycast nativo (SPEC-0759, ADR-0760): guarda
// o X de cada coluna, o Z de cada linha e um Y por vértice (os floats do
// atributo `position`, sem conta nova) em vez dos 9 floats por triângulo e da
// árvore da TriangleBvh. O raio anda célula a célula (DDA pelas fronteiras
// reais) e testa os dois triângulos da célula na ordem do `gridIndex` do JS
// (a, c, b e b, c, d), com o mesmo teste e a mesma normal da BVH. Pura.
#pragma once

#include <cstddef>
#include <memory>
#include <vector>

#include "raycast_shape.h"

namespace raycast {

/**
 * Folga (fração do lado da célula) em que o trecho do raio perto da borda
 * também testa a célula vizinha: o arredondamento pode pôr o acerto do outro
 * lado da fronteira que o DDA cruzou.
 */
constexpr double kGridEdgeSlack = 1e-4;

class HeightGrid final : public RaycastShape {
 public:
  /**
   * Monta a grade de `columns × rows` vértices (vértice `j·columns + i`, `i` em
   * X e `j` em Z). Devolve `nullptr` se o buffer não for essa grade: X igual em
   * cada coluna, Z igual em cada linha, os dois crescentes.
   */
  static std::unique_ptr<HeightGrid> build(const PositionLayout& positions, size_t columns, size_t rows);

  bool raycastFirst(const LocalRay& ray, Side side, double near, double far, LocalHit* out) const override;
  const Sphere& sphere() const override { return sphere_; }
  size_t cellCount() const { return (xs_.size() - 1) * (zs_.size() - 1); }

 private:
  /** O melhor acerto até aqui na travessia. */
  struct Best {
    double t = 0;
    bool found = false;
    size_t i = 0;
    size_t j = 0;
    bool second = false;  // o triângulo b, c, d da célula
  };

  Vec3 vertex(size_t i, size_t j) const;
  /** Testa a célula (i, j) e, se o trecho [ta, tb] passa perto da borda, as vizinhas. */
  void testAround(const LocalRay& ray, Side side, double near, size_t i, size_t j, double ta, double tb,
                  Best* best) const;
  void testCell(const LocalRay& ray, Side side, double near, size_t i, size_t j, Best* best) const;
  /** `false` quando o trecho [ta, tb] do raio passa todo acima ou abaixo da célula. */
  bool mayHitCell(const LocalRay& ray, size_t i, size_t j, double ta, double tb) const;

  std::vector<float> xs_;
  std::vector<float> zs_;
  std::vector<float> heights_;  // j·colunas + i
  float minY_ = 0;
  float maxY_ = 0;
  Sphere sphere_;
};

}  // namespace raycast
