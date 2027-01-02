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
    let tail = pfx.lensTail[i / 4][i % 4];
    if (abs(q.x) > 1.2 || q.y > 1.2 || q.y < -1.2 * tail) { continue; }
    // acima do centro a gota se estica até a cauda: afina e perde volume; embaixo fica cheia
    let sliding = clamp((tail - 1.0) / 2.0, 0.0, 1.0);
    let back = clamp(-q.y / tail, 0.0, 1.0);
    let thin = smoothstep(0.0, 0.6, back) * sliding;
    let s = vec2f(q.x / mix(1.0, 0.2, thin), select(q.y, q.y / tail, q.y < 0.0));
    let around = atan2(s.y, s.x);
    let twist = 0.07 * sin(around * 2.0 + drop.w) + 0.05 * sin(around * 3.0 + drop.w * 1.7);
    let r = length(s) / (1.0 + twist * (1.0 - sliding));
    if (r >= 1.0) { continue; }
    let volume = 1.0 - 0.8 * sliding * smoothstep(0.1, 0.9, back);
    let bend = s * LENS_SPREAD * (0.35 + 0.65 * r * r);
    let seen = clamp(drop.xy - bend / aspect, vec2f(0.0), vec2f(1.0));
    let shade = 1.0 - 0.3 * smoothstep(0.55, 1.0, r);
    let shine = 0.28 * (1.0 - smoothstep(0.04, 0.24, length(q + vec2f(0.32, 0.4))));
    out = mix(out, vec4f(seen, shade, shine), (1.0 - smoothstep(0.86, 1.0, r)) * volume);
  }
  return out;
}
)WGSL";

const char* const kLensAnchor = "let sceneUv = underwaterUv(in.uv);";

}  // namespace webgpu
