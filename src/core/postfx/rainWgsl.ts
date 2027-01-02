/**
 * Chuva por pixel (SPEC-0844, ADR-0843): fonte única do WGSL. O navegador usa por `wgslFn`; o host leva uma cópia
 * literal em `post_rain_shader.cpp`, conferida por `tests/core/postfx/rain.test.ts`.
 */

/** Sorteio de 0 a 1 por coluna, repetição e camada. */
export const RAIN_HASH_WGSL = /* wgsl */ `fn rainHash(a: f32, b: f32, c: f32) -> f32 {
  var h = bitcast<u32>(i32(a)) * 374761393u + bitcast<u32>(i32(b)) * 668265263u + bitcast<u32>(i32(c)) * 2246822519u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = (h ^ (h >> 16u)) * 2654435769u;
  return f32((h ^ (h >> 15u)) >> 8u) / 16777216.0;
}`;

/** Quanto chove no x do mundo: a primeira zona que o contém, ou o valor de fora. */
export const RAIN_AMOUNT_WGSL = /* wgsl */ `fn rainAmount(x: f32, outside: f32, za: mat4x4<f32>, zb: mat4x4<f32>, zc: mat4x4<f32>, zd: mat4x4<f32>) -> f32 {
  for (var i = 0; i < 4; i++) { if (x > za[i].x && x < za[i].y) { return za[i].z; } }
  for (var i = 0; i < 4; i++) { if (x > zb[i].x && x < zb[i].y) { return zb[i].z; } }
  for (var i = 0; i < 4; i++) { if (x > zc[i].x && x < zc[i].y) { return zc[i].z; } }
  for (var i = 0; i < 4; i++) { if (x > zd[i].x && x < zd[i].y) { return zd[i].z; } }
  return outside;
}`;

/**
 * Cobertura da chuva no pixel. `dir`: raio do pixel no mundo, com 1 m de avanço na câmera; `side`: lateral da câmera;
 * `reach`: distância da cena (m); `pixel`: altura de um pixel a 1 m; `tall`: altura da tela a 1 m.
 * a = quanto, opacidade, tempo, inclinação; b = velocidade, comprimento, largura, distância do fundo;
 * c = perto, longe, cobertura (meia largura, fundo); d = cobertura (x, y, z), quanto no fundo.
 */
export const RAIN_COVERAGE_WGSL = /* wgsl */ `fn rainCoverage(eye: vec3<f32>, dir: vec3<f32>, side: vec3<f32>, reach: f32, pixel: f32, tall: f32, a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, d: vec4<f32>, za: mat4x4<f32>, zb: mat4x4<f32>, zc: mat4x4<f32>, zd: mat4x4<f32>) -> f32 {
  if (a.y <= 0.0) { return 0.0; }
  var clear = 1.0;
  let ratio = pow(c.y / c.x, 1.0 / 12.0);
  var away = c.x;
  for (var i = 0; i < 12; i++) {
    if (away > reach) { break; }
    let layer = f32(i);
    let p = eye + dir * away;
    let across = dot(p, side) + a.w * p.y;
    let column = away * 0.035;
    let n = floor(across / column);
    let h1 = rainHash(n, layer, 1.0);
    let h2 = rainHash(n, layer, 2.0);
    let off = abs(across - (n + 0.2 + 0.6 * h1) * column);
    let half = 0.5 * b.z * tall * away;
    let soft = 0.5 * pixel * away;
    let depth = away * mix(1.0, ratio, h2);
    away = away * ratio;
    if (off > half + soft || depth > reach) { continue; }
    let gap = b.y * (3.0 + 3.0 * h1);
    let fall = (p.y + a.z * b.x * (0.85 + 0.3 * h2)) / gap + h2 * 17.0;
    let turn = floor(fall);
    let up = (fall - turn) * gap;
    let h3 = rainHash(n, turn, layer + 3.0);
    let long = b.y * (0.6 + 0.8 * h3);
    if (up > long) { continue; }
    let under = c.z > 0.0 && abs(p.x - d.x) < c.z && abs(p.z - d.z) < c.w && p.y < d.y;
    if (under) { continue; }
    var amount = d.w;
    if (depth < b.w) { amount = rainAmount(p.x + side.x * a.w * up, a.x, za, zb, zc, zd); }
    if (rainHash(n, turn, layer + 40.0) >= amount) { continue; }
    let edge = 1.0 - smoothstep(half - soft, half + soft, off);
    clear = clear * (1.0 - edge * pow(1.0 - up / long, 1.4) * (0.45 + 0.55 * h3) * (1.0 - 0.045 * layer));
  }
  return (1.0 - clear) * a.y;
}`;
