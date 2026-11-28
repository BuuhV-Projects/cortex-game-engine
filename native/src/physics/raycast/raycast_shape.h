// Forma de colisão do raycast nativo (SPEC-0347, SPEC-0759): o que o
// RaycastWorld pede de uma geometria -- o 1º acerto de um raio local e a esfera
// envolvente. A TriangleBvh (malha qualquer) e a HeightGrid (grade de alturas do
// Terrain) são as duas. Puro.
#pragma once

#include <cmath>
#include <cstddef>

#include "ray_triangle.h"

namespace raycast {

/** Onde estão as posições dentro do buffer (em floats). */
struct PositionLayout {
  const float* data = nullptr;
  size_t stride = 0;       // floats entre um vértice e o próximo
  size_t offset = 0;       // floats até o x do 1º vértice
  size_t vertexCount = 0;
};

/** Esfera envolvente local (como o `computeBoundingSphere` do three). */
struct Sphere {
  Vec3 center;
  double radius = 0;
};

/** O 1º acerto local: parâmetro do raio e normal da face (local, a, b, c do three). */
struct LocalHit {
  double t = 0;
  Vec3 normal;
};

class RaycastShape {
 public:
  virtual ~RaycastShape() = default;
  /** 1º acerto com parâmetro em `[near, far]`; `false` se nenhum. */
  virtual bool raycastFirst(const LocalRay& ray, Side side, double near, double far, LocalHit* out) const = 0;
  virtual const Sphere& sphere() const = 0;
};

/** `Triangle.getNormal(a, b, c)` do three: (c − b) × (a − b), normalizada; nula se degenerada. */
inline Vec3 faceNormal(const Vec3& a, const Vec3& b, const Vec3& c) {
  const Vec3 n = cross(sub(c, b), sub(a, b));
  const double lenSq = dot(n, n);
  if (lenSq <= 0) return {};
  const double inv = 1 / std::sqrt(lenSq);
  return {n.x * inv, n.y * inv, n.z * inv};
}

/** A esfera do `computeBoundingSphere` do three: centro da caixa, raio até o vértice mais longe. */
Sphere boundingSphere(const PositionLayout& positions);

}  // namespace raycast
