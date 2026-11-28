// Ver height_grid.h (SPEC-0759).
#include "height_grid.h"

#include <algorithm>
#include <cmath>
#include <limits>

namespace raycast {
namespace {

constexpr size_t kMinSide = 2;
constexpr int kAxisX = 0;
constexpr int kAxisY = 1;
constexpr int kAxisZ = 2;
constexpr double kInfinity = std::numeric_limits<double>::infinity();

/** Célula de `v` entre as fronteiras `edges` (crescentes), presa à grade. */
size_t cellOf(const std::vector<float>& edges, double v) {
  const auto it = std::upper_bound(edges.begin(), edges.end(), v);
  const auto k = static_cast<size_t>(it - edges.begin());
  const size_t last = edges.size() - kMinSide;
  return k == 0 ? 0 : std::min(k - 1, last);
}

/** Corta [t0, t1] pela faixa [lo, hi] de um eixo; `false` se ficou vazio. */
bool clipAxis(double o, double d, double lo, double hi, double* t0, double* t1) {
  if (d == 0) return o >= lo && o <= hi;
  const double ta = (lo - o) / d;
  const double tb = (hi - o) / d;
  *t0 = std::max(*t0, std::min(ta, tb));
  *t1 = std::min(*t1, std::max(ta, tb));
  return *t0 <= *t1;
}

/** Saída da célula [lo, hi] num eixo (infinito se o raio não anda nele). */
double exitAlong(double o, double d, double lo, double hi) {
  if (d > 0) return (hi - o) / d;
  if (d < 0) return (lo - o) / d;
  return kInfinity;
}

int stepOf(double d) { return d > 0 ? 1 : (d < 0 ? -1 : 0); }

}  // namespace

std::unique_ptr<HeightGrid> HeightGrid::build(const PositionLayout& p, size_t columns, size_t rows) {
  if (p.data == nullptr || columns < kMinSide || rows < kMinSide || p.vertexCount != columns * rows) return nullptr;
  auto grid = std::unique_ptr<HeightGrid>(new HeightGrid());
  grid->xs_.resize(columns);
  grid->zs_.resize(rows);
  grid->heights_.resize(columns * rows);
  auto at = [&](size_t v, int axis) { return p.data[p.offset + v * p.stride + static_cast<size_t>(axis)]; };
  for (size_t i = 0; i < columns; i++) grid->xs_[i] = at(i, kAxisX);
  for (size_t j = 0; j < rows; j++) grid->zs_[j] = at(j * columns, kAxisZ);
  for (size_t i = 1; i < columns; i++) {
    if (!(grid->xs_[i] > grid->xs_[i - 1])) return nullptr;
  }
  for (size_t j = 1; j < rows; j++) {
    if (!(grid->zs_[j] > grid->zs_[j - 1])) return nullptr;
  }
  float minY = std::numeric_limits<float>::infinity();
  float maxY = -std::numeric_limits<float>::infinity();
  for (size_t j = 0; j < rows; j++) {
    for (size_t i = 0; i < columns; i++) {
      const size_t v = j * columns + i;
      if (at(v, kAxisX) != grid->xs_[i] || at(v, kAxisZ) != grid->zs_[j]) return nullptr;
      const float y = at(v, kAxisY);
      if (!std::isfinite(y)) return nullptr;
      grid->heights_[v] = y;
      minY = std::min(minY, y);
      maxY = std::max(maxY, y);
    }
  }
  grid->minY_ = minY;
  grid->maxY_ = maxY;
  grid->sphere_ = boundingSphere(p);
  return grid;
}

Vec3 HeightGrid::vertex(size_t i, size_t j) const {
  return {xs_[i], heights_[j * xs_.size() + i], zs_[j]};
}

bool HeightGrid::mayHitCell(const LocalRay& ray, size_t i, size_t j, double ta, double tb) const {
  const size_t cols = xs_.size();
  const float* row0 = &heights_[j * cols + i];
  const float* row1 = row0 + cols;
  const double lo = std::min(std::min(row0[0], row0[1]), std::min(row1[0], row1[1]));
  const double hi = std::max(std::max(row0[0], row0[1]), std::max(row1[0], row1[1]));
  const double slack = kGridEdgeSlack * std::max(xs_[i + 1] - xs_[i], zs_[j + 1] - zs_[j]);
  const double ya = ray.origin.y + ray.dir.y * ta;
  const double yb = ray.origin.y + ray.dir.y * tb;
  return std::min(ya, yb) <= hi + slack && std::max(ya, yb) >= lo - slack;
}

void HeightGrid::testCell(const LocalRay& ray, Side side, double near, size_t i, size_t j, Best* best) const {
  // a mesma ordem do `gridIndex` (a, c, b e b, c, d): o teste e a normal são os da BVH
  const Vec3 a = vertex(i, j);
  const Vec3 b = vertex(i + 1, j);
  const Vec3 c = vertex(i, j + 1);
  const Vec3 d = vertex(i + 1, j + 1);
  for (int k = 0; k < 2; k++) {
    double t = 0;
    const bool hit = k == 0 ? intersectTriangleSided(ray, a, c, b, side, &t) : intersectTriangleSided(ray, b, c, d, side, &t);
    if (!hit || t < near || t > best->t || (best->found && t == best->t)) continue;
    *best = {t, true, i, j, k == 1};
  }
}

void HeightGrid::testAround(const LocalRay& ray, Side side, double near, size_t i, size_t j, double ta, double tb,
                            Best* best) const {
  const double xa = ray.origin.x + ray.dir.x * ta;
  const double xb = ray.origin.x + ray.dir.x * tb;
  const double za = ray.origin.z + ray.dir.z * ta;
  const double zb = ray.origin.z + ray.dir.z * tb;
  const double slackX = kGridEdgeSlack * (xs_[i + 1] - xs_[i]);
  const double slackZ = kGridEdgeSlack * (zs_[j + 1] - zs_[j]);
  const size_t i0 = i > 0 && std::min(xa, xb) - xs_[i] < slackX ? i - 1 : i;
  const size_t i1 = i + kMinSide < xs_.size() && xs_[i + 1] - std::max(xa, xb) < slackX ? i + 1 : i;
  const size_t j0 = j > 0 && std::min(za, zb) - zs_[j] < slackZ ? j - 1 : j;
  const size_t j1 = j + kMinSide < zs_.size() && zs_[j + 1] - std::max(za, zb) < slackZ ? j + 1 : j;
  if (i0 == i1 && j0 == j1) {
    if (mayHitCell(ray, i, j, ta, tb)) testCell(ray, side, near, i, j, best);
    return;
  }
  // perto da borda: a célula e as vizinhas sem a poda pela altura (o trecho delas não é [ta, tb])
  for (size_t jj = j0; jj <= j1; jj++) {
    for (size_t ii = i0; ii <= i1; ii++) testCell(ray, side, near, ii, jj, best);
  }
}

bool HeightGrid::raycastFirst(const LocalRay& ray, Side side, double near, double far, LocalHit* out) const {
  double t0 = near, t1 = far;
  const Vec3& o = ray.origin;
  const Vec3& d = ray.dir;
  if (!clipAxis(o.x, d.x, xs_.front(), xs_.back(), &t0, &t1) || !clipAxis(o.y, d.y, minY_, maxY_, &t0, &t1) ||
      !clipAxis(o.z, d.z, zs_.front(), zs_.back(), &t0, &t1) || !std::isfinite(t1)) {
    return false;
  }
  size_t i = cellOf(xs_, o.x + d.x * t0);
  size_t j = cellOf(zs_, o.z + d.z * t0);
  const int stepX = stepOf(d.x);
  const int stepZ = stepOf(d.z);
  Best best;
  best.t = far;
  double tEnter = t0;
  for (;;) {
    const double exitX = exitAlong(o.x, d.x, xs_[i], xs_[i + 1]);
    const double exitZ = exitAlong(o.z, d.z, zs_[j], zs_[j + 1]);
    const double tExit = std::max(tEnter, std::min(std::min(exitX, exitZ), t1));
    testAround(ray, side, near, i, j, tEnter, tExit, &best);
    if ((best.found && best.t <= tExit) || tExit >= t1) break;
    if (exitX <= exitZ) {
      if (stepX > 0 ? i + kMinSide >= xs_.size() : i == 0) break;
      i = stepX > 0 ? i + 1 : i - 1;
    }
    if (exitZ <= exitX) {
      if (stepZ > 0 ? j + kMinSide >= zs_.size() : j == 0) break;
      j = stepZ > 0 ? j + 1 : j - 1;
    }
    tEnter = tExit;
  }
  if (!best.found) return false;
  out->t = best.t;
  const Vec3 a = vertex(best.i, best.j);
  const Vec3 b = vertex(best.i + 1, best.j);
  const Vec3 c = vertex(best.i, best.j + 1);
  out->normal = best.second ? faceNormal(b, c, vertex(best.i + 1, best.j + 1)) : faceNormal(a, c, b);
  return true;
}

}  // namespace raycast
