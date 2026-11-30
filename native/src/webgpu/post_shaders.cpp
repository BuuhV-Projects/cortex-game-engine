// WGSL do composite com a cadeia de pós atmosférico (ver post_shaders.h).
#include "post_shaders.h"

#include "blit_shaders.h"

namespace webgpu {

// Trecho comum a todos os módulos do pós: o `struct Post` (casa com
// `PostParamsUniform` do post_params.h e POST_PARAMS do postParams.ts) e as
// funções de profundidade. Cada módulo declara os próprios `depthTex` e `pfx`.
// A profundidade é a da RT HDR do JS (Depth32Float, 0 = perto, 1 = céu); a UV é
// a de textura (y para baixo), igual à do composite.
const char* const kPostCommonWgsl = R"WGSL(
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

// Profundidade no texel da UV (a RT HDR pode ter outro tamanho que o alvo).
fn sceneDepth(uv : vec2f) -> f32 {
  let size = vec2i(textureDimensions(depthTex));
  let p = clamp(vec2i(uv * vec2f(size)), vec2i(0), size - vec2i(1));
  return textureLoad(depthTex, p, 0);
}

// Posição no espaço de vista: NDC (z de 0 a 1, WebGPU) → vista.
fn viewFromDepth(uv : vec2f, depth : f32) -> vec3f {
  let ndc = vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, depth, 1.0);
  let v = pfx.invProjection * ndc;
  return v.xyz / v.w;
}

// Posição de mundo do pixel.
fn worldFromDepth(uv : vec2f, depth : f32) -> vec3f {
  return (pfx.cameraWorld * vec4f(viewFromDepth(uv, depth), 1.0)).xyz;
}
)WGSL";

// Trecho do composite: bindings 6..9, neblina de altura (SPEC-0792) e
// `postScene`. A fórmula da neblina é a de `heightFogMath.ts` / `post_math.cpp`.
const char* const kPostWgsl = R"WGSL(
@group(0) @binding(6) var depthTex : texture_depth_2d;
@group(0) @binding(7) var<uniform> pfx : Post;
@group(0) @binding(8) var aoTex : texture_2d<f32>;
@group(0) @binding(9) var shaftsTex : texture_2d<f32>;

const FOG_MAX_EXP : f32 = 80.0;
const FOG_EPS : f32 = 1e-4;
const HG_EXPONENT : f32 = 1.5;

// ∫ density·e^{−falloff·(y−base)} no raio câmera → ponto (analítica).
fn fogIntegral(camY : f32, pointY : f32, dist : f32) -> f32 {
  let falloff = pfx.fog.y;
  let k = clamp(falloff * (pointY - camY), -FOG_MAX_EXP, FOG_MAX_EXP);
  let start = pfx.fogColor.w * exp(clamp(-falloff * (camY - pfx.fog.x), -FOG_MAX_EXP, FOG_MAX_EXP));
  let shape = select(1.0, (1.0 - exp(-k)) / k, abs(k) > FOG_EPS);
  return start * dist * shape;
}

// Lóbulo Henyey-Greenstein normalizado pelo pico (1 olhando para o astro).
fn scatterLobe(cosTheta : f32, g : f32) -> f32 {
  let num = (1.0 - g) * (1.0 - g);
  let den = max(1.0 + g * g - 2.0 * g * cosTheta, FOG_EPS);
  return clamp(pow(num / den, HG_EXPONENT), 0.0, 1.0);
}

// Neblina de altura: o céu (profundidade 1) cai no plano far, pela mesma conta.
fn heightFog(c : vec3f, uv : vec2f) -> vec3f {
  let world = worldFromDepth(uv, sceneDepth(uv));
  let cam = pfx.cameraWorld[3].xyz;
  let ray = world - cam;
  let dist = length(ray);
  let opacity = min(1.0 - exp(-fogIntegral(cam.y, world.y, dist)), pfx.fog.w);
  let cosTheta = dot(ray / max(dist, FOG_EPS), pfx.sunDir.xyz);
  let hasSun = dot(pfx.sunDir.xyz, pfx.sunDir.xyz) > 0.0;
  let lobe = select(0.0, scatterLobe(cosTheta, pfx.fog.z), hasSun);
  let fogC = mix(pfx.fogColor.rgb, pfx.fogScatter.rgb, lobe);
  return mix(c, fogC, opacity);
}

// Cena HDR com a cadeia, na ordem do ADR-0789 (AO → neblina → raios). Cada
// efeito é um ramo UNIFORME: desligado, o bloco dele chega zerado.
fn postScene(scene : vec3f, uv : vec2f) -> vec3f {
  var c = scene;
  if (pfx.fogColor.w > 0.0) { c = heightFog(c, uv); }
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
  return std::string(kUnderwaterWgsl) + kPostCommonWgsl + kPostWgsl + hdr;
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
