// Gotas na lente no composite (SPEC-0842, ADR-0841). A mesma conta do navegador
// (`lensDropsNode.ts`): mudou uma, mude a outra. Devolve (uv, sombra, brilho); a
// cena toda é lida por essa UV, então a gota mostra a imagem já com neblina e desfoque.
#include "post_shaders.h"

namespace webgpu {

const char* const kLensDropsWgsl = R"WGSL(
const LENS_SPREAD : f32 = 0.16;

fn lensDrops(uv : vec2f) -> vec4f {
  var out = vec4f(uv, 1.0, 0.0);
  let count = i32(pfx.lensCount.x);
  let size = vec2f(textureDimensions(src));
  let aspect = vec2f(size.x / size.y, 1.0);
  for (var i = 0; i < count; i++) {
    let drop = pfx.lens[i];
    let q = (uv - drop.xy) * aspect / drop.z;
    if (dot(q, q) > 1.5) { continue; }
    let around = atan2(q.y, q.x);
    let edge = 1.0 + 0.07 * sin(around * 2.0 + drop.w) + 0.05 * sin(around * 3.0 + drop.w * 1.7);
    let r = length(q) / edge;
    if (r >= 1.0) { continue; }
    let bend = q * LENS_SPREAD * (0.35 + 0.65 * r * r);
    let seen = clamp(drop.xy - bend / aspect, vec2f(0.0), vec2f(1.0));
    let shade = 1.0 - 0.3 * smoothstep(0.55, 1.0, r);
    let shine = 0.28 * (1.0 - smoothstep(0.04, 0.24, length(q + vec2f(0.32, 0.4))));
    out = mix(out, vec4f(seen, shade, shine), 1.0 - smoothstep(0.86, 1.0, r));
  }
  return out;
}
)WGSL";

const char* const kLensAnchor = "let sceneUv = underwaterUv(in.uv);";

}  // namespace webgpu
