// WGSL do passe de sombra nativo (SPEC-0245, SPEC-0289, SPEC-0642).
//
// Quatro variantes: (malha comum | `InstancedMesh`) × (depth-only | recorte alfa), mais as duas
// instanciadas com vento (SPEC-0795).
// Todas leem o MESMO uniforme por caster (os 256 bytes do slot, ver
// `ShadowCasterUniforms` em `shadow_pass.cpp`); as depth-only só usam as matrizes.
#pragma once

namespace render {

/** Uniforme por caster, comum às quatro variantes. */
#define CORTEX_SHADOW_UNIFORMS_WGSL \
  "struct Uniformes {\n"            \
  "  model : mat4x4f,\n"            \
  "  view : mat4x4f,\n"             \
  "  projection : mat4x4f,\n"       \
  "  uvTransform : mat3x3f,\n"      \
  "  alphaTest : f32,\n"            \
  "};\n"                            \
  "@group(0) @binding(0) var<uniform> u : Uniformes;\n"

/**
 * Posição e nada mais. Sem estágio de fragmento: o passe só escreve
 * profundidade, e um fragmento que não escreve nada custaria uma invocação por
 * pixel coberto. Ordem do `three` (SPEC-0545): `clip = P · ((V · M) · p)`.
 */
inline const char* kShaderSombra = CORTEX_SHADOW_UNIFORMS_WGSL R"WGSL(
@vertex
fn vs(@location(0) position : vec3f) -> @builtin(position) vec4f {
  let positionView = ((u.view * u.model) * vec4f(position, 1.0)).xyz;
  return u.projection * vec4f(positionView, 1.0);
}
)WGSL";

/**
 * `InstancedMesh` (SPEC-0289): a matriz da instância chega como atributo POR
 * INSTÂNCIA (4 colunas, coluna-maior como o `instanceMatrix`) e entra entre a
 * `model` e a posição — a ordem do `three`.
 */
inline const char* kShaderSombraInstanciada = CORTEX_SHADOW_UNIFORMS_WGSL R"WGSL(
@vertex
fn vs(@location(0) position : vec3f,
      @location(1) c0 : vec4f, @location(2) c1 : vec4f,
      @location(3) c2 : vec4f, @location(4) c3 : vec4f) -> @builtin(position) vec4f {
  let positionLocal = (mat4x4f(c0, c1, c2, c3) * vec4f(position, 1.0)).xyz;
  let positionView = ((u.view * u.model) * vec4f(positionLocal, 1.0)).xyz;
  return u.projection * vec4f(positionView, 1.0);
}
)WGSL";

/**
 * Fragmento do recorte alfa (SPEC-0642), igual ao do `three`: `map.a` no UV
 * transformado por `map.matrix`, descarte quando `a <= alphaTest`. Sem alvo de
 * cor — só decide se a profundidade do fragmento entra.
 */
#define CORTEX_SHADOW_ALPHA_CLIP_FS_WGSL                                        \
  "struct Saida {\n"                                                           \
  "  @builtin(position) position : vec4f,\n"                                   \
  "  @location(0) uv : vec2f,\n"                                               \
  "};\n"                                                                       \
  "@group(1) @binding(0) var mapa : texture_2d<f32>;\n"                        \
  "@group(1) @binding(1) var amostrador : sampler;\n"                          \
  "@fragment\n"                                                                \
  "fn fs(entrada : Saida) {\n"                                                 \
  "  let alfa = textureSample(mapa, amostrador, entrada.uv).a;\n"              \
  "  if (alfa <= u.alphaTest) { discard; }\n"                                  \
  "}\n"

inline const char* kShaderSombraRecorte = CORTEX_SHADOW_UNIFORMS_WGSL
    CORTEX_SHADOW_ALPHA_CLIP_FS_WGSL R"WGSL(
@vertex
fn vs(@location(0) position : vec3f, @location(5) uv : vec2f) -> Saida {
  var saida : Saida;
  let positionView = ((u.view * u.model) * vec4f(position, 1.0)).xyz;
  saida.position = u.projection * vec4f(positionView, 1.0);
  saida.uv = (u.uvTransform * vec3f(uv, 1.0)).xy;
  return saida;
}
)WGSL";

inline const char* kShaderSombraInstanciadaRecorte = CORTEX_SHADOW_UNIFORMS_WGSL
    CORTEX_SHADOW_ALPHA_CLIP_FS_WGSL R"WGSL(
@vertex
fn vs(@location(0) position : vec3f,
      @location(1) c0 : vec4f, @location(2) c1 : vec4f,
      @location(3) c2 : vec4f, @location(4) c3 : vec4f,
      @location(5) uv : vec2f) -> Saida {
  var saida : Saida;
  let positionLocal = (mat4x4f(c0, c1, c2, c3) * vec4f(position, 1.0)).xyz;
  let positionView = ((u.view * u.model) * vec4f(positionLocal, 1.0)).xyz;
  saida.position = u.projection * vec4f(positionView, 1.0);
  saida.uv = (u.uvTransform * vec3f(uv, 1.0)).xy;
  return saida;
}
)WGSL";

/**
 * Uniforme por caster das variantes com VENTO (SPEC-0795): o MESMO layout de 256 bytes de
 * `ShadowCasterUniforms`, lido com as colunas do `uvTransform` como `vec4f` para alcançar os
 * floats que o recorte não usa (`.zw` de cada coluna) e o 1º float de preenchimento (`gust`):
 * `uv0.zw` = direção · força, `uv1.zw` = yScale, yOffset, `uv2.zw` = flex, tempo · frequência.
 */
#define CORTEX_SHADOW_WIND_UNIFORMS_WGSL R"WGSL(
struct Uniformes {
  model : mat4x4f,
  view : mat4x4f,
  projection : mat4x4f,
  uv0 : vec4f,
  uv1 : vec4f,
  uv2 : vec4f,
  alphaTest : f32,
  gust : f32,
};
@group(0) @binding(0) var<uniform> u : Uniformes;
)WGSL"

/**
 * Deslocamento do vento no espaço da malha, depois da instância: o texto da fórmula única
 * (`src/render/native/windFormula.ts`, gerado com `SHADOW_WIND_INPUTS`; um teste confere a cópia).
 */
#define CORTEX_SHADOW_WIND_FN_WGSL R"WGSL(
fn vento(position : vec3f, instancia : u32) -> vec3f {
  let amount = (pow(max(((position.y * u.uv1.z) + u.uv1.w), 0.0), u.uv2.z) * (sin((u.uv2.w + (fract((f32(instancia) * 0.6180339887498949)) * 6.283185307179586))) + (u.gust * sin(((2.3 * u.uv2.w) + (1.7 * (fract((f32(instancia) * 0.6180339887498949)) * 6.283185307179586)))))));
  return vec3f(u.uv0.z * amount, 0.0, u.uv0.w * amount);
}
)WGSL"

/** `InstancedMesh` com vento, depth-only. */
inline const char* kShaderSombraInstanciadaVento = CORTEX_SHADOW_WIND_UNIFORMS_WGSL
    CORTEX_SHADOW_WIND_FN_WGSL R"WGSL(
@vertex
fn vs(@location(0) position : vec3f,
      @location(1) c0 : vec4f, @location(2) c1 : vec4f,
      @location(3) c2 : vec4f, @location(4) c3 : vec4f,
      @builtin(instance_index) instancia : u32) -> @builtin(position) vec4f {
  let positionLocal = (mat4x4f(c0, c1, c2, c3) * vec4f(position, 1.0)).xyz + vento(position, instancia);
  let positionView = ((u.view * u.model) * vec4f(positionLocal, 1.0)).xyz;
  return u.projection * vec4f(positionView, 1.0);
}
)WGSL";

/** `InstancedMesh` com vento e recorte alfa: o UV é `uvTransform · (uv, 1)` pelas linhas `.xy`. */
inline const char* kShaderSombraInstanciadaVentoRecorte = CORTEX_SHADOW_WIND_UNIFORMS_WGSL
    CORTEX_SHADOW_ALPHA_CLIP_FS_WGSL CORTEX_SHADOW_WIND_FN_WGSL R"WGSL(
@vertex
fn vs(@location(0) position : vec3f,
      @location(1) c0 : vec4f, @location(2) c1 : vec4f,
      @location(3) c2 : vec4f, @location(4) c3 : vec4f,
      @location(5) uv : vec2f,
      @builtin(instance_index) instancia : u32) -> Saida {
  var saida : Saida;
  let positionLocal = (mat4x4f(c0, c1, c2, c3) * vec4f(position, 1.0)).xyz + vento(position, instancia);
  let positionView = ((u.view * u.model) * vec4f(positionLocal, 1.0)).xyz;
  saida.position = u.projection * vec4f(positionView, 1.0);
  saida.uv = u.uv0.xy * uv.x + u.uv1.xy * uv.y + u.uv2.xy;
  return saida;
}
)WGSL";

/** O WGSL da variante: (malha comum | instanciada | instanciada com vento) × (depth-only | recorte). */
inline const char* shadowShaderSource(bool instanced, bool alphaClip, bool wind) {
  if (instanced && wind) return alphaClip ? kShaderSombraInstanciadaVentoRecorte : kShaderSombraInstanciadaVento;
  if (alphaClip) return instanced ? kShaderSombraInstanciadaRecorte : kShaderSombraRecorte;
  return instanced ? kShaderSombraInstanciada : kShaderSombra;
}

#undef CORTEX_SHADOW_WIND_FN_WGSL
#undef CORTEX_SHADOW_WIND_UNIFORMS_WGSL
#undef CORTEX_SHADOW_ALPHA_CLIP_FS_WGSL
#undef CORTEX_SHADOW_UNIFORMS_WGSL

}  // namespace render
