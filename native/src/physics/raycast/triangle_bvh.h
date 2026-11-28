// Árvore de volumes (BVH) de UMA geometria pro raycast nativo (SPEC-0347):
// triângulos copiados dos buffers do three (posição `float`, atributo comum ou
// intercalado), corte pela mediana do eixo mais longo dos centróides. Pura.
#pragma once

#include <cstddef>
#include <cstdint>
#include <memory>
#include <vector>

#include "raycast_shape.h"

namespace raycast {

/** Triângulos por folha da árvore. */
constexpr uint32_t kBvhLeafTriangles = 4;

class TriangleBvh final : public RaycastShape {
 public:
  /**
   * Monta a árvore. `index` nulo = triângulos sequenciais (0,1,2), (3,4,5)…
   * Devolve `nullptr` se algum índice sai do buffer ou não há triângulo.
   */
  static std::unique_ptr<TriangleBvh> build(const PositionLayout& positions, const uint32_t* index,
                                            size_t indexCount);

  /** 1º acerto com parâmetro em `[near, far]`; `false` se nenhum. */
  bool raycastFirst(const LocalRay& ray, Side side, double near, double far, LocalHit* out) const override;

  const Sphere& sphere() const override { return sphere_; }
  size_t triangleCount() const { return tris_.size() / kFloatsPerTriangle; }

 private:
  static constexpr size_t kFloatsPerTriangle = 9;
  struct Node {
    float min[3];
    float max[3];
    uint32_t first;  // folha: 1º triângulo; interno: filho da direita (o da esquerda é o seguinte)
    uint32_t count;  // 0 = nó interno
  };

  void buildNode(std::vector<uint32_t>& order, const std::vector<float>& centroids, uint32_t begin,
                 uint32_t end, const std::vector<float>& source);
  Vec3 vertex(uint32_t tri, int corner) const;

  std::vector<float> tris_;  // 9 floats por triângulo, na ordem das folhas
  std::vector<Node> nodes_;
  Sphere sphere_;
};

}  // namespace raycast
