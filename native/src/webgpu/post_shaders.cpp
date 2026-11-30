// WGSL do composite com a cadeia de pós atmosférico (ver post_shaders.h).
#include "post_shaders.h"

#include "blit_shaders.h"

namespace webgpu {

// Casa com `PostParamsUniform` (post_params.h) e POST_PARAMS (postParams.ts).
// A profundidade é a da RT HDR do JS (Depth32Float, 0 = perto, 1 = céu); a UV é
// a de textura (y para baixo), igual à do composite.
const char* const kPostWgsl = R"WGSL(
struct Post {
  invProjection : mat4x4f,
  cameraWorld : mat4x4f,
  camera : vec4f,       // near, far, fator do astro na tela, -
  sunDir : vec4f,       // direção para o astro (mundo)
  sunUv : vec4f,        // UV de tela do astro
  ao : vec4f,           // intensidade, raio, amostras, -
  fogColor : vec4f,     // rgb, densidade
  fog : vec4f,          // altura-base, queda, g, opacidade máxima
  fogScatter : vec4f,   // rgb da dispersão
  shafts : vec4f,       // intensidade, decaimento, peso, amostras
  shaftsColor : vec4f,  // rgb
  projection : mat4x4f,
};
@group(0) @binding(6) var depthTex : texture_depth_2d;
@group(0) @binding(7) var<uniform> pfx : Post;
@group(0) @binding(8) var aoTex : texture_2d<f32>;
@group(0) @binding(9) var shaftsTex : texture_2d<f32>;

// Profundidade no texel da UV (a RT HDR pode ter outro tamanho que o alvo).
fn sceneDepth(uv : vec2f) -> f32 {
  let size = vec2i(textureDimensions(depthTex));
  let p = clamp(vec2i(uv * vec2f(size)), vec2i(0), size - vec2i(1));
  return textureLoad(depthTex, p, 0);
}

// Posição de mundo do pixel: NDC (z de 0 a 1, WebGPU) → vista → mundo.
fn worldFromDepth(uv : vec2f, depth : f32) -> vec3f {
  let ndc = vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, depth, 1.0);
  let v = pfx.invProjection * ndc;
  return (pfx.cameraWorld * vec4f(v.xyz / v.w, 1.0)).xyz;
}

// Cena HDR com a cadeia, na ordem do ADR-0789 (AO → neblina → raios). Cada
// efeito é um ramo UNIFORME: desligado, o bloco dele chega zerado.
fn postScene(scene : vec3f, uv : vec2f) -> vec3f {
  var c = scene;
  return c;
}
)WGSL";

const char* const kPostAnchor = "var hdr = scene + bloomC * params.strength;";

namespace {

constexpr const char* kPostReplacement = "var hdr = postScene(scene, sceneUv) + bloomC * params.strength;";

}  // namespace

std::string buildHdrCompositeWgsl() { return std::string(kUnderwaterWgsl) + kHdrBlitShader; }

std::string buildPostCompositeWgsl() {
  std::string hdr = kHdrBlitShader;
  const std::string anchor = kPostAnchor;
  const size_t at = hdr.find(anchor);
  if (at == std::string::npos || hdr.find(anchor, at + 1) != std::string::npos) return {};
  hdr.replace(at, anchor.size(), kPostReplacement);
  return std::string(kUnderwaterWgsl) + kPostWgsl + hdr;
}

unsigned long long fnv1a64(const std::string& text) {
  constexpr unsigned long long kOffset = 0xcbf29ce484222325ULL;
  constexpr unsigned long long kPrime = 0x100000001b3ULL;
  unsigned long long h = kOffset;
  for (unsigned char c : text) {
    h ^= c;
    h *= kPrime;
  }
  return h;
}

}  // namespace webgpu
