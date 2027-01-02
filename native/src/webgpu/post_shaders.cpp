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
  shaftsColor : vec4f,  // rgb, teto da luminância na máscara (0 = sem teto)
  projection : mat4x4f,
  horizonFog : vec4f,   // rgb, seno da altura da faixa (0 = desligada)
  dof : vec4f,          // foco (m), faixa nítida (m), raio no infinito (0 = desligado), teto do raio
  lensCount : vec4f,    // gotas na lente, -
  lens : array<vec4f, 16>,  // centro (uv), raio, semente
  lensTail : array<vec4f, 4>,  // cauda de cada gota (raios)
  rainA : vec4f,        // chuva: quanto, opacidade (0 = desligada), tempo, inclinação
  rainB : vec4f,        // velocidade, comprimento, largura, distância do fundo
  rainC : vec4f,        // perto, longe, cobertura: meia largura, meia profundidade
  rainD : vec4f,        // cobertura: x, y, z; quanto no fundo
  rainColor : vec4f,
  rainZones : array<mat4x4f, 4>,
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

// Bindings 6..9 do composite.
static const char* const kPostBindingsWgsl = R"WGSL(
@group(0) @binding(6) var depthTex : texture_depth_2d;
@group(0) @binding(7) var<uniform> pfx : Post;
@group(0) @binding(8) var aoTex : texture_2d<f32>;
@group(0) @binding(9) var shaftsTex : texture_2d<f32>;
)WGSL";

// AO e neblina (SPEC-0791/0792/0815) sobre a cor da cena: `foggedScene`. Comum ao
// composite e ao preparo do desfoque (SPEC-0826); o módulo declara `aoTex` e `samp`.
// A fórmula da neblina é a de `heightFogMath.ts` / `post_math.cpp`.
const char* const kPostFogWgsl = R"WGSL(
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

// Neblina de altura no ponto de mundo `world` (a câmera é a da cena).
fn heightFogAt(c : vec3f, world : vec3f) -> vec3f {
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

// Neblina de altura: o céu (profundidade 1) cai no plano far, pela mesma conta.
fn heightFog(c : vec3f, uv : vec2f) -> vec3f {
  return heightFogAt(c, worldFromDepth(uv, sceneDepth(uv)));
}

// Névoa no pé do céu (SPEC-0815, fórmula de `horizonFogMath.ts`): só no céu
// (profundidade 1), puxa a cor para a do chão enevoado no horizonte: a cor da
// faixa passa pela neblina de altura num ponto virtual na base dela, a `far`
// metros na direção horizontal do pixel.
fn horizonFog(c : vec3f, uv : vec2f) -> vec3f {
  let depth = sceneDepth(uv);
  if (depth < 1.0) { return c; }
  let cam = pfx.cameraWorld[3].xyz;
  let dir = normalize(worldFromDepth(uv, depth) - cam);
  let amount = 1.0 - smoothstep(0.0, pfx.horizonFog.w, dir.y);
  var ground = pfx.horizonFog.rgb;
  if (pfx.fogColor.w > 0.0) {
    let flat = dir.xz / max(length(dir.xz), FOG_EPS);
    ground = heightFogAt(ground, vec3f(cam.x + flat.x * pfx.camera.y, pfx.fog.x, cam.z + flat.y * pfx.camera.y));
  }
  return mix(c, ground, amount);
}

// Cena HDR com AO → neblina → névoa do horizonte. Cada efeito é um ramo UNIFORME:
// desligado, o bloco dele chega zerado.
fn foggedScene(scene : vec3f, uv : vec2f) -> vec3f {
  var c = scene;
  if (pfx.ao.x > 0.0) { c = c * mix(1.0, textureSample(aoTex, samp, uv).r, pfx.ao.x); }
  if (pfx.fogColor.w > 0.0) { c = heightFog(c, uv); }
  if (pfx.horizonFog.w > 0.0) { c = horizonFog(c, uv); }
  return c;
}
)WGSL";

// Cadeia inteira no composite, na ordem do ADR-0789: … → desfoque → raios.
static const char* const kPostSceneWgsl = R"WGSL(
fn postScene(scene : vec3f, uv : vec2f) -> vec3f {
  var c = foggedScene(scene, uv);
  if (pfx.dof.z > 0.0) { c = depthOfField(c, uv); }
  if (pfx.shafts.x > 0.0) {
    c = c + textureSample(shaftsTex, samp, uv).r * pfx.shaftsColor.rgb * (pfx.shafts.x * pfx.camera.z);
  }
  return c;
}
)WGSL";

// Oclusão de ambiente (SPEC-0791), em meia resolução: `fsAo` (SSAO pela
// profundidade, normal reconstruída, núcleo no hemisfério) e `fsBlur` (bilateral
// pela profundidade). Saída em `r`: 1 = sem oclusão. O céu nunca escurece.
const char* const kAoWgsl = R"WGSL(
@group(0) @binding(0) var depthTex : texture_depth_2d;
@group(0) @binding(1) var<uniform> pfx : Post;
@group(0) @binding(2) var<uniform> kernel : array<vec4f, 16>;
@group(0) @binding(3) var aoSrc : texture_2d<f32>;

const SKY_DEPTH : f32 = 1.0;
const AO_BIAS : f32 = 0.025;      // fração do raio: evita a auto-oclusão do plano
// fração da distância: o erro da profundidade cresce com ela, e o chão longe se ocluía em faixas (SPEC-0791)
const AO_DEPTH_BIAS : f32 = 0.002;
const AO_EPS : f32 = 1e-4;
const TWO_PI : f32 = 6.2831853;
const BLUR_RADIUS : i32 = 2;      // 5×5 texels de meia resolução
const BLUR_SHARPNESS : f32 = 40.0;  // = kAoBlurSharpness (post_math.h)

struct VOut {
  @builtin(position) pos : vec4f,
  @location(0) uv : vec2f,
};

@vertex
fn vs(@builtin(vertex_index) i : u32) -> VOut {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var out : VOut;
  out.pos = vec4f(p[i], 0.0, 1.0);
  out.uv = vec2f((p[i].x + 1.0) * 0.5, 1.0 - (p[i].y + 1.0) * 0.5);
  return out;
}

fn hash12(p : vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453);
}

fn projectToUv(v : vec3f) -> vec2f {
  let c = pfx.projection * vec4f(v, 1.0);
  let ndc = c.xy / c.w;
  return vec2f(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
}

fn viewAt(uv : vec2f) -> vec3f {
  return viewFromDepth(uv, sceneDepth(uv));
}

// Texel de profundidade de um pixel de meia resolução (SPEC-0802). O centro do pixel cai no canto de 4 texels e o
// arredondamento da GPU escolhia o texel linha a linha: o centro e um vizinho liam o mesmo texel e a normal degenerava
// na linha inteira (listras horizontais). Meio texel para trás fixa sempre o de cima à esquerda.
fn halfResTexel(uv : vec2f) -> vec2i {
  let size = vec2i(textureDimensions(depthTex));
  return clamp(vec2i(uv * vec2f(size) - vec2f(0.5)), vec2i(0), size - vec2i(1));
}

// Posição de vista do CENTRO de um texel da profundidade (preso na borda).
fn viewAtTexel(q : vec2i) -> vec3f {
  let size = vec2i(textureDimensions(depthTex));
  let c = clamp(q, vec2i(0), size - vec2i(1));
  return viewFromDepth((vec2f(c) + vec2f(0.5)) / vec2f(size), textureLoad(depthTex, c, 0));
}

// Diferença de posição pelo vizinho de MENOR diferença de profundidade; na borda da tela, pelo vizinho que existe.
fn nearestDiff(p : vec3f, plus : vec3f, minus : vec3f, hasPlus : bool, hasMinus : bool) -> vec3f {
  let usePlus = hasPlus && (!hasMinus || abs(plus.z - p.z) < abs(p.z - minus.z));
  return select(p - minus, plus - p, usePlus);
}

@fragment
fn fsAo(in : VOut) -> @location(0) vec4f {
  let size = vec2i(textureDimensions(depthTex));
  let c = halfResTexel(in.uv);
  if (textureLoad(depthTex, c, 0) >= SKY_DEPTH) { return vec4f(1.0); }
  let p = viewAtTexel(c);
  // normal pelo vizinho de MENOR diferença em cada eixo: a diferença de um lado só entortava a normal em ângulo
  // rasante e em borda (faixas no chão plano, SPEC-0791)
  let ddx = nearestDiff(p, viewAtTexel(c + vec2i(1, 0)), viewAtTexel(c - vec2i(1, 0)), c.x + 1 < size.x, c.x > 0);
  let ddy = nearestDiff(p, viewAtTexel(c + vec2i(0, 1)), viewAtTexel(c - vec2i(0, 1)), c.y + 1 < size.y, c.y > 0);
  let nc = cross(ddx, ddy);
  var n = vec3f(0.0, 0.0, 1.0);
  // sem limiar fixo: |nc| é a área de 1 texel na superfície, e perto da câmera ela ficava abaixo de AO_EPS; o chão a
  // menos de ~4,6 m (em 900 linhas) caía na normal de reserva e se ocluía numa faixa que andava com a câmera (SPEC-0802)
  if (dot(nc, nc) > 0.0) { n = normalize(nc); }
  if (dot(n, p) > 0.0) { n = -n; }
  let angle = hash12(in.pos.xy) * TWO_PI;
  let rnd = vec3f(cos(angle), sin(angle), 0.0);
  var t = rnd - n * dot(rnd, n);
  if (dot(t, t) < AO_EPS) { t = vec3f(1.0, 0.0, 0.0) - n * n.x; }
  t = normalize(t);
  let b = cross(n, t);
  let radius = pfx.ao.y;
  let count = i32(pfx.ao.z);
  let bias = AO_BIAS * radius + AO_DEPTH_BIAS * abs(p.z);
  var occ = 0.0;
  for (var i = 0; i < count; i++) {
    let k = kernel[i].xyz;
    let s = p + (t * k.x + b * k.y + n * k.z) * radius;
    let suv = projectToUv(s);
    // fora da tela não há profundidade: o sceneDepth prenderia na borda e a amostra contaria como oculta (SPEC-0802)
    if (any(suv < vec2f(0.0)) || any(suv > vec2f(1.0))) { continue; }
    let sz = viewAt(suv).z;
    let range = smoothstep(0.0, 1.0, radius / max(abs(p.z - sz), AO_EPS));
    occ += select(0.0, 1.0, sz >= s.z + bias) * range;
  }
  return vec4f(vec3f(1.0 - occ / f32(max(count, 1))), 1.0);
}

fn bilateralWeight(centerZ : f32, sampleZ : f32) -> f32 {
  return exp(-abs(centerZ - sampleZ) * BLUR_SHARPNESS / max(abs(centerZ), AO_EPS));
}

@fragment
fn fsBlur(in : VOut) -> @location(0) vec4f {
  let d = textureLoad(depthTex, halfResTexel(in.uv), 0);
  if (d >= SKY_DEPTH) { return vec4f(1.0); }
  let z = viewFromDepth(in.uv, d).z;
  let size = vec2i(textureDimensions(aoSrc));
  let texel = 1.0 / vec2f(size);
  var sum = 0.0;
  var wsum = 0.0;
  for (var y = -BLUR_RADIUS; y <= BLUR_RADIUS; y++) {
    for (var x = -BLUR_RADIUS; x <= BLUR_RADIUS; x++) {
      let uv = in.uv + vec2f(f32(x), f32(y)) * texel;
      let w = bilateralWeight(z, viewFromDepth(uv, textureLoad(depthTex, halfResTexel(uv), 0)).z);
      let q = clamp(vec2i(uv * vec2f(size)), vec2i(0), size - vec2i(1));
      sum += textureLoad(aoSrc, q, 0).r * w;
      wsum += w;
    }
  }
  return vec4f(vec3f(sum / max(wsum, AO_EPS)), 1.0);
}
)WGSL";

// Raios de sol/lua (SPEC-0793), em meia resolução: `fsMask` (céu × disco do
// astro + luminância HDR acima do limiar) e `fsRadial` (desfoque radial em
// direção ao astro, GPU Gems 3, na conta do `radialBlur` do three). Constantes =
// as de post_math.h (kSunDisc*, kShaftLumThreshold, kShaftHalo*, kShaftExposure); o céu
// claro só conta no halo em volta do astro (SPEC-0801), com teto opcional em `pfx.shaftsColor.w` (SPEC-0803).
const char* const kGodraysWgsl = R"WGSL(
@group(0) @binding(0) var depthTex : texture_depth_2d;
@group(0) @binding(1) var<uniform> pfx : Post;
@group(0) @binding(2) var srcTex : texture_2d<f32>;
@group(0) @binding(3) var samp : sampler;

const SKY_DEPTH : f32 = 1.0;
const SUN_DISC_INNER : f32 = 0.02;
const SUN_DISC_OUTER : f32 = 0.08;
const SHAFT_LUM_THRESHOLD : f32 = 1.0;
const SHAFT_HALO_INNER : f32 = 0.15;
const SHAFT_HALO_OUTER : f32 = 0.35;
const SHAFT_EXPOSURE : f32 = 5.0;
const LUMA : vec3f = vec3f(0.2126, 0.7152, 0.0722);

struct VOut {
  @builtin(position) pos : vec4f,
  @location(0) uv : vec2f,
};

@vertex
fn vs(@builtin(vertex_index) i : u32) -> VOut {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var out : VOut;
  out.pos = vec4f(p[i], 0.0, 1.0);
  out.uv = vec2f((p[i].x + 1.0) * 0.5, 1.0 - (p[i].y + 1.0) * 0.5);
  return out;
}

fn shaftMask(depth : f32, distanceToSun : f32, lum : f32, maxLum : f32) -> f32 {
  if (depth < SKY_DEPTH) { return 0.0; }
  let halo = 1.0 - smoothstep(SHAFT_HALO_INNER, SHAFT_HALO_OUTER, distanceToSun);
  let over = max(lum - SHAFT_LUM_THRESHOLD, 0.0);
  let capped = select(over, min(over, maxLum), maxLum > 0.0);
  return 1.0 - smoothstep(SUN_DISC_INNER, SUN_DISC_OUTER, distanceToSun) + capped * halo;
}

@fragment
fn fsMask(in : VOut) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(depthTex));
  let toSun = (in.uv - pfx.sunUv.xy) * vec2f(size.x / size.y, 1.0);
  let lum = dot(textureSampleLevel(srcTex, samp, in.uv, 0.0).rgb, LUMA);
  return vec4f(vec3f(shaftMask(sceneDepth(in.uv), length(toSun), lum, pfx.shaftsColor.w)), 1.0);
}

@fragment
fn fsRadial(in : VOut) -> @location(0) vec4f {
  let count = max(i32(pfx.shafts.w), 1);
  let delta = (pfx.sunUv.xy - in.uv) / f32(count);
  var coord = in.uv;
  var w = pfx.shafts.z;
  var sum = 0.0;
  for (var i = 0; i < count; i++) {
    coord += delta;
    sum += textureSampleLevel(srcTex, samp, coord, 0.0).r * w;
    w *= pfx.shafts.y;
  }
  let base = textureSampleLevel(srcTex, samp, in.uv, 0.0).r;
  return vec4f(vec3f(0.5 * (sum / f32(count)) * SHAFT_EXPOSURE + base), 1.0);
}
)WGSL";

const char* const kPostAnchor = "var hdr = scene + bloomC * params.strength;";

namespace {

constexpr const char* kPostReplacement = "var hdr = rainOver(postScene(scene, sceneUv), sceneUv) + bloomC * params.strength;\n  hdr = hdr * lens.z + lens.w;";
constexpr const char* kLensReplacement = "let lens = lensDrops(in.uv);\n  let sceneUv = underwaterUv(lens.xy);";

/** Troca `anchor` se ela aparece exatamente uma vez. */
bool replaceOnce(std::string& code, const std::string& anchor, const char* replacement) {
  const size_t at = code.find(anchor);
  if (at == std::string::npos || code.find(anchor, at + 1) != std::string::npos) return false;
  code.replace(at, anchor.size(), replacement);
  return true;
}

}  // namespace

std::string buildAoWgsl() { return std::string(kPostCommonWgsl) + kAoWgsl; }

std::string buildGodraysWgsl() { return std::string(kPostCommonWgsl) + kGodraysWgsl; }

std::string buildHdrCompositeWgsl() { return std::string(kUnderwaterWgsl) + kHdrBlitShader; }

std::string buildPostCompositeWgsl() {
  std::string hdr = kHdrBlitShader;
  if (!replaceOnce(hdr, kPostAnchor, kPostReplacement) || !replaceOnce(hdr, kLensAnchor, kLensReplacement)) return {};
  return std::string(kUnderwaterWgsl) + kPostCommonWgsl + kPostBindingsWgsl + kPostFogWgsl + kDofRadiusWgsl +
         kDofCompositeWgsl + kPostSceneWgsl + kRainWgsl + kLensDropsWgsl + hdr;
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
