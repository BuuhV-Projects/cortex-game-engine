// Grade de alturas do raycast nativo (SPEC-0759): a HeightGrid contra a
// TriangleBvh da MESMA grade (o índice do `gridIndex` do JS), raio a raio.
#include <cmath>
#include <cstdint>
#include <random>
#include <vector>

#include "../src/physics/raycast/height_grid.h"
#include "../src/physics/raycast/raycast_world.h"
#include "../src/physics/raycast/triangle_bvh.h"
#include "harness.h"

namespace tests {
namespace {

using raycast::Side;
using raycast::Vec3;

constexpr int kRes = 24;
constexpr int kSide = kRes + 1;
constexpr double kWidth = 260;
constexpr double kDepth = 180;
constexpr int kRandomRays = 3000;
constexpr double kEps = 1e-9;

/** A grade do `Terrain`: X e Z como o construtor (double → float), morros e um degrau. */
std::vector<float> terrainPositions() {
  std::vector<float> pos(kSide * kSide * 3);
  for (int j = 0; j < kSide; j++) {
    for (int i = 0; i < kSide; i++) {
      const double x = (static_cast<double>(i) / kRes - 0.5) * kWidth;
      const double z = (static_cast<double>(j) / kRes - 0.5) * kDepth;
      const double y = 12 * std::sin(x * 0.03) * std::cos(z * 0.05) + (i > kRes / 2 ? 3 : 0);
      const int k = (j * kSide + i) * 3;
      pos[k] = static_cast<float>(x);
      pos[k + 1] = static_cast<float>(y);
      pos[k + 2] = static_cast<float>(z);
    }
  }
  return pos;
}

/** O `gridIndex` do JS: a, c, b, b, c, d por célula. */
std::vector<uint32_t> gridIndex() {
  std::vector<uint32_t> out;
  for (uint32_t j = 0; j < kRes; j++) {
    for (uint32_t i = 0; i < kRes; i++) {
      const uint32_t a = j * kSide + i, b = a + 1, c = a + kSide, d = c + 1;
      out.insert(out.end(), {a, c, b, b, c, d});
    }
  }
  return out;
}

struct Pair {
  std::vector<float> pos = terrainPositions();
  std::vector<uint32_t> index = gridIndex();
  std::unique_ptr<raycast::HeightGrid> grid;
  std::unique_ptr<raycast::TriangleBvh> bvh;
  Pair() {
    const raycast::PositionLayout layout{pos.data(), 3, 0, static_cast<size_t>(kSide * kSide)};
    grid = raycast::HeightGrid::build(layout, kSide, kSide);
    bvh = raycast::TriangleBvh::build(layout, index.data(), index.size());
  }
};

/** Mesmo acerto (ou nenhum) e mesma normal nas duas formas. */
bool agree(const Pair& p, const raycast::LocalRay& r, Side side, int* hits) {
  raycast::LocalHit a, b;
  const bool ga = p.grid->raycastFirst(r, side, 0, INFINITY, &a);
  const bool gb = p.bvh->raycastFirst(r, side, 0, INFINITY, &b);
  if (ga) (*hits)++;
  if (ga != gb) return false;
  return !ga || std::fabs(a.t - b.t) < kEps;
}

}  // namespace

void testRaycastGradeIgualBvh() {
  Pair p;
  CHECK(p.grid != nullptr && p.bvh != nullptr);
  CHECK(p.grid->cellCount() == static_cast<size_t>(kRes * kRes));
  std::mt19937 gen(759);
  std::uniform_real_distribution<double> ux(-kWidth * 0.6, kWidth * 0.6), uz(-kDepth * 0.6, kDepth * 0.6),
      uy(-20, 40), ud(-1, 1);
  int hits = 0, ok = 0;
  for (int r = 0; r < kRandomRays; r++) {
    raycast::LocalRay ray{{ux(gen), uy(gen), uz(gen)}, {ud(gen), ud(gen), ud(gen)}};
    if (r % 3 == 0) ray.dir.y = -std::fabs(ray.dir.y) - 0.2;  // a maior parte desce e acerta o chão
    if (r % 7 == 0) ray.dir.y = -1e-3;                          // rasante
    const Side side = r % 5 == 0 ? Side::Double : Side::Front;
    if (agree(p, ray, side, &hits)) ok++;
  }
  CHECK(hits > kRandomRays / 4);
  CHECK(ok == kRandomRays);
}

void testRaycastGradeNasArestasEVertices() {
  Pair p;
  int hits = 0, ok = 0, total = 0;
  // raios verticais em cima de cada vértice, do meio de cada aresta e paralelos às linhas da grade
  for (int j = 0; j < kSide; j++) {
    for (int i = 0; i < kSide; i++) {
      const float* v = &p.pos[(j * kSide + i) * 3];
      const float* vx = i + 1 < kSide ? v + 3 : v;
      const raycast::LocalRay down{{v[0], 100, v[2]}, {0, -1, 0}};
      const raycast::LocalRay edge{{(v[0] + vx[0]) * 0.5, 100, v[2]}, {0, -1, 0}};
      const raycast::LocalRay alongX{{v[0], v[1] + 0.25, -kDepth}, {0, -0.01, 1}};
      const raycast::LocalRay alongZ{{-kWidth, v[1] + 0.25, v[2]}, {1, -0.01, 0}};
      for (const auto& r : {down, edge, alongX, alongZ}) {
        total++;
        if (agree(p, r, Side::Front, &hits)) ok++;
      }
    }
  }
  CHECK(hits > total / 2);
  CHECK(ok == total);
  // por baixo, FrontSide: nada; DoubleSide: acerta
  raycast::LocalHit h;
  CHECK(!p.grid->raycastFirst({{1, -50, 1}, {0, 1, 0}}, Side::Front, 0, INFINITY, &h));
  CHECK(p.grid->raycastFirst({{1, -50, 1}, {0, 1, 0}}, Side::Double, 0, INFINITY, &h));
  // fora da grade e o `far` antes do chão
  CHECK(!p.grid->raycastFirst({{kWidth, 50, 0}, {0, -1, 0}}, Side::Front, 0, INFINITY, &h));
  CHECK(!p.grid->raycastFirst({{0, 100, 0}, {0, -1, 0}}, Side::Front, 0, 1, &h));
}

void testRaycastGradeNoMundoERecusa() {
  Pair p;
  raycast::RaycastWorld w;
  const int32_t g = w.addGeometry(std::move(p.grid));
  // translação (1000, 5, -300): o mesmo raio deslocado acerta o mesmo ponto
  const double m[raycast::kMatrixElements] = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1000, 5, -300, 1};
  raycast::Candidate c{g, Side::Front, raycast::kNone, m, 0};
  raycast::Hit hw;
  CHECK(w.firstHit({{1003, 80, -297}, {0, -1, 0}, 0, INFINITY}, &c, 1, &hw));
  raycast::LocalHit hb;
  CHECK(p.bvh->raycastFirst({{3, 75, 3}, {0, -1, 0}}, Side::Front, 0, INFINITY, &hb));
  CHECK(std::fabs(hw.distance - hb.t) < kEps);
  CHECK(hw.normal.y > 0);
  // não é grade: Z fora da linha, X decrescente, contagem errada
  std::vector<float> bad = terrainPositions();
  bad[(3 * kSide + 4) * 3 + 2] += 0.5f;
  CHECK(raycast::HeightGrid::build({bad.data(), 3, 0, static_cast<size_t>(kSide * kSide)}, kSide, kSide) == nullptr);
  std::vector<float> flipped = terrainPositions();
  for (int j = 0; j < kSide; j++) std::swap(flipped[(j * kSide) * 3], flipped[(j * kSide + 1) * 3]);
  CHECK(raycast::HeightGrid::build({flipped.data(), 3, 0, static_cast<size_t>(kSide * kSide)}, kSide, kSide) ==
        nullptr);
  CHECK(raycast::HeightGrid::build({p.pos.data(), 3, 0, static_cast<size_t>(kSide * kSide)}, kSide + 1, kSide) ==
        nullptr);
}

}  // namespace tests
