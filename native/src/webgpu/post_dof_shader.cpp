// WGSL do desfoque de profundidade (SPEC-0826, ADR-0825). É a mesma conta, passo a
// passo, do `src/core/postfx/depthOfFieldNode.ts`: mudou aqui, mude lá.
#include "post_shaders.h"

namespace webgpu {

// Raio do círculo de confusão, em fração da altura da tela; negativo = na frente do
// foco (= `dofRadius` do post_math.h e do dofMath.ts). Usa `pfx` e as funções comuns.
const char* const kDofRadiusWgsl = R"WGSL(
const DOF_MIN_DISTANCE : f32 = 1e-3;
const DOF_FADE_START : f32 = 0.5;
const DOF_FADE_END : f32 = 1.5;
const DOF_EPS : f32 = 1e-4;

fn dofRadius(uv : vec2f) -> f32 {
  let d = max(-viewFromDepth(uv, sceneDepth(uv)).z, DOF_MIN_DISTANCE);
  let off = d - pfx.dof.x;
  let radius = min(pfx.dof.z * max(abs(off) - pfx.dof.y * 0.5, 0.0) / d, pfx.dof.w);
  return select(radius, -radius, off < 0.0);
}

// Quanto o raio (px dos passes) já é desfoque: 0 nítido, 1 desfocado.
fn dofAmount(radiusPx : f32) -> f32 {
  return smoothstep(DOF_FADE_START, DOF_FADE_END, radiusPx);
}
)WGSL";

// Mistura no composite (resolução cheia), depois da neblina e antes dos raios.
const char* const kDofCompositeWgsl = R"WGSL(
@group(0) @binding(10) var dofFarTex : texture_2d<f32>;
@group(0) @binding(11) var dofNearTex : texture_2d<f32>;

const DOF_FAR_ALPHA_GAIN : f32 = 4.0;

fn depthOfField(c : vec3f, uv : vec2f) -> vec3f {
  let size = vec2f(textureDimensions(depthTex));
  let px = vec2f(1.0) / size;
  // o vizinho de um pixel da frente conta como frente: a cor dele já veio misturada na silhueta
  let front4 = min(min(dofRadius(uv + vec2f(px.x, 0.0)), dofRadius(uv - vec2f(px.x, 0.0))),
                   min(dofRadius(uv + vec2f(0.0, px.y)), dofRadius(uv - vec2f(0.0, px.y))));
  let own = max(abs(dofRadius(uv)), -front4) * f32(textureDimensions(dofFarTex).y);
  let back = textureSampleLevel(dofFarTex, samp, uv, 0.0);
  let front = textureSampleLevel(dofNearTex, samp, uv, 0.0);
  let amount = dofAmount(own) * clamp(back.a * DOF_FAR_ALPHA_GAIN, 0.0, 1.0);
  let base = mix(c, back.rgb / max(back.a, DOF_EPS), amount);
  return base * (1.0 - front.a) + front.rgb;
}
)WGSL";

const char* const kDofWgsl = R"WGSL(
@group(0) @binding(0) var depthTex : texture_depth_2d;
@group(0) @binding(1) var<uniform> pfx : Post;
@group(0) @binding(2) var srcTex : texture_2d<f32>;
@group(0) @binding(3) var samp : sampler;
@group(0) @binding(4) var aoTex : texture_2d<f32>;
@group(0) @binding(5) var tilesTex : texture_2d<f32>;

const DOF_SAMPLES : i32 = 48;
const DOF_NEAR_SAMPLES : i32 = 32;
const DOF_TILE : i32 = 32;
const DOF_TILE_FINE : i32 = 8;
// cosseno e seno do ângulo áureo: cada amostra da espiral gira isto
const GOLDEN : mat2x2f = mat2x2f(-0.7373688, 0.6754903, -0.6754903, -0.7373688);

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

fn spiralRadius(i : i32, count : i32, radius : f32) -> f32 {
  return sqrt((f32(i) + 0.5) / f32(count)) * radius;
}

// Cor (com AO e neblina) e, no alfa, o menor raio COM sinal dos 4 texels: a frente
// vence, e entre nítido e fundo vence o nítido (senão a silhueta vazava como halo).
@fragment
fn fsPrepare(in : VOut) -> @location(0) vec4f {
  // um quarto do pixel deste alvo em cada diagonal; a cena pode ter 2× ou 4× a resolução dele
  let quarter = vec2f(dpdx(in.uv.x), dpdy(in.uv.y)) * 0.25;
  var color = vec3f(0.0);
  var radius = 1.0;
  for (var i = 0; i < 4; i++) {
    let uv = in.uv + quarter * vec2f(f32(i & 1) * 2.0 - 1.0, f32(i >> 1) * 2.0 - 1.0);
    color += textureSampleLevel(srcTex, samp, uv, 0.0).rgb * 0.25;
    radius = min(radius, dofRadius(uv));
  }
  return vec4f(foggedScene(color, in.uv), radius);
}

// Maior raio da frente no bloco (0 = nada na frente), em dois passos: 8×8 texels do
// preparo e 4×4 do resultado. Num passo só eram 1024 leituras em fila por bloco.
fn tileMax(origin : vec2i, side : i32, weight : vec4f) -> f32 {
  let last = vec2i(textureDimensions(srcTex)) - vec2i(1);
  var most = 0.0;
  for (var y = 0; y < side; y++) {
    for (var x = 0; x < side; x++) {
      most = max(most, dot(textureLoad(srcTex, min(origin + vec2i(x, y), last), 0), weight));
    }
  }
  return most;
}

@fragment
fn fsTileFine(in : VOut) -> @location(0) vec4f {
  return vec4f(tileMax(vec2i(in.pos.xy) * DOF_TILE_FINE, DOF_TILE_FINE, vec4f(0.0, 0.0, 0.0, -1.0)), 0.0, 0.0, 1.0);
}

@fragment
fn fsTile(in : VOut) -> @location(0) vec4f {
  let side = DOF_TILE / DOF_TILE_FINE;
  return vec4f(tileMax(vec2i(in.pos.xy) * side, side, vec4f(1.0, 0.0, 0.0, 0.0)), 0.0, 0.0, 1.0);
}

// Fundo: só entra amostra cujo próprio disco alcança o pixel. Em pixel da frente,
// só o que há ATRÁS, para preencher a borda dela.
@fragment
fn fsFar(in : VOut) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(srcTex));
  let center = textureSampleLevel(srcTex, samp, in.uv, 0.0);
  let own = center.a * size.y;
  let isNear = own < 0.0;
  let radius = abs(own);
  if (radius <= DOF_FADE_START) { return vec4f(0.0); }  // em foco: a mistura não lê este alvo
  var sum = select(vec4f(center.rgb, 1.0), vec4f(0.0), isNear);
  var dir = vec2f(1.0, 0.0);
  for (var i = 0; i < DOF_SAMPLES; i++) {
    let r = spiralRadius(i, DOF_SAMPLES, radius);
    let tap = textureSampleLevel(srcTex, samp, in.uv + dir * r / size, 0.0);
    let px = tap.a * size.y;
    let w = select(clamp(px - r + 1.0, 0.0, 1.0), select(0.0, 1.0, px > -DOF_FADE_START), isNear);
    sum += vec4f(tap.rgb * w, w);
    dir = GOLDEN * dir;
  }
  let alpha = dofAmount(radius) * min(sum.a, 1.0);
  return vec4f(sum.rgb / max(sum.a, DOF_EPS) * alpha, alpha);
}

// Frente: o que está mais à frente que o pixel e o alcança (cobertura por área) e,
// por baixo, a fração do disco do próprio pixel que é objeto.
@fragment
fn fsNear(in : VOut) -> @location(0) vec4f {
  let size = vec2f(textureDimensions(srcTex));
  let center = textureSampleLevel(srcTex, samp, in.uv, 0.0);
  let own = max(-center.a * size.y, 0.0);
  let tile = vec2i(in.pos.xy) / DOF_TILE;
  let lastTile = vec2i(textureDimensions(tilesTex)) - vec2i(1);
  var nearest = 0.0;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      nearest = max(nearest, textureLoad(tilesTex, clamp(tile + vec2i(x, y), vec2i(0), lastTile), 0).r);
    }
  }
  let reach = min(nearest * size.y, f32(DOF_TILE));
  var front = vec4f(0.0);
  if (reach > own + DOF_FADE_START) {
    var dir = vec2f(1.0, 0.0);
    for (var i = 0; i < DOF_NEAR_SAMPLES; i++) {
      let r = spiralRadius(i, DOF_NEAR_SAMPLES, reach);
      let tap = textureSampleLevel(srcTex, samp, in.uv + dir * r / size, 0.0);
      let px = -tap.a * size.y;
      let grow = reach / max(px, 1.0);
      let closer = clamp(px - own - DOF_FADE_START, 0.0, 1.0);
      let w = clamp(px - r + 1.0, 0.0, 1.0) * closer * grow * grow;
      front += vec4f(tap.rgb * w, w);
      dir = GOLDEN * dir;
    }
  }
  let frontCover = min(front.a / f32(DOF_NEAR_SAMPLES), 1.0);
  var result = vec4f(front.rgb / max(front.a, DOF_EPS) * frontCover, frontCover);
  if (own > DOF_FADE_START) {
    var sum = vec4f(center.rgb, 1.0);
    var dir = vec2f(1.0, 0.0);
    for (var i = 0; i < DOF_NEAR_SAMPLES; i++) {
      let r = spiralRadius(i, DOF_NEAR_SAMPLES, own);
      let tap = textureSampleLevel(srcTex, samp, in.uv + dir * r / size, 0.0);
      let w = select(0.0, 1.0, tap.a * size.y < -DOF_FADE_START);
      sum += vec4f(tap.rgb * w, w);
      dir = GOLDEN * dir;
    }
    let cover = sum.a / f32(DOF_NEAR_SAMPLES + 1) * dofAmount(own);
    result += vec4f(sum.rgb / sum.a * cover, cover) * (1.0 - frontCover);
  }
  return result;
}
)WGSL";

std::string buildDofWgsl() {
  return std::string(kPostCommonWgsl) + kDofRadiusWgsl + kPostFogWgsl + kDofWgsl;
}

}  // namespace webgpu
