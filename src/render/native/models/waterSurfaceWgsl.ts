/**
 * Fonte única da água Gerstner (ADR-0807, SPEC-0808): as funções WGSL que o navegador usa por `wgslFn` (TSL) e o
 * modelo nativo `cortexWaterSurface` concatena no seu módulo. Portadas do WaterThreeJS (MIT, `src/shaders/common.js` e
 * `src/Ocean.js`): ruído com derivada analítica (Inigo Quilez), soma Gerstner procedural com dispersão de água profunda,
 * normal analítica e Jacobiano (GPU Gems 1, cap. 1), Beer–Lambert, Fresnel de Schlick e brilho GGX.
 *
 * Cada função fica numa string própria, porque o `wgslFn` aceita uma função por nó; a ordem de {@link WATER_WGSL}
 * respeita as dependências (WGSL aceita qualquer ordem, mas o leitor agradece).
 */

import { WATER_TOUCH_ROWS_A, WATER_TOUCH_ROWS_B, WATER_TOUCH_WGSL } from './waterTouchWgsl.js';

/** Hash 2D → [0, 1) (o `hash21` da referência). */
export const WATER_HASH_WGSL = /* wgsl */ `fn waterHash(q: vec2<f32>) -> f32 {
  var p = fract(q * vec2<f32>(123.34, 456.21));
  p = p + dot(p, p + 45.32);
  return fract(p.x * p.y);
}`;

/** Ruído de valor com gradiente analítico: valor em `x`, gradiente em `yz`. */
export const WATER_NOISED_WGSL = /* wgsl */ `fn waterNoised(x: vec2<f32>) -> vec3<f32> {
  let p = floor(x);
  let f = fract(x);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  let a = waterHash(p);
  let b = waterHash(p + vec2<f32>(1.0, 0.0));
  let c = waterHash(p + vec2<f32>(0.0, 1.0));
  let d = waterHash(p + vec2<f32>(1.0, 1.0));
  let k1 = b - a;
  let k2 = c - a;
  let k3 = a - b - c + d;
  let g = du * vec2<f32>(k1 + k3 * u.y, k2 + k3 * u.x);
  return vec3<f32>(a + k1 * u.x + k2 * u.y + k3 * u.x * u.y, g.x, g.y);
}`;

/**
 * Deslocamento Gerstner no ponto de repouso `p` (XZ do mundo). `wind.xy` = direção do vento; `waves` = (nº de ondas,
 * frequência da maior, amplitude da maior, choppy); `shape` = (spread, freqMul, ampMul, velocidade).
 */
export const WATER_GERSTNER_WGSL = /* wgsl */ `fn waterGerstner(p: vec2<f32>, t: f32, wind: vec4<f32>, waves: vec4<f32>, shape: vec4<f32>) -> vec3<f32> {
  var disp = vec3<f32>(0.0, 0.0, 0.0);
  let base = atan2(wind.y, wind.x);
  var freq = waves.y;
  var amp = waves.z;
  let count = i32(waves.x);
  for (var i = 0; i < count; i = i + 1) {
    let fi = f32(i);
    let angle = base + (waterHash(vec2<f32>(fi, 1.7)) * 2.0 - 1.0) * shape.x;
    let d = vec2<f32>(cos(angle), sin(angle));
    let q = waves.w / max(freq * amp * waves.x, 0.001);
    let arg = freq * dot(d, p) + t * sqrt(9.81 * freq) * shape.w + waterHash(vec2<f32>(fi, 9.1)) * 6.2831853;
    let c = cos(arg);
    disp = disp + vec3<f32>(q * amp * d.x * c, amp * sin(arg), q * amp * d.y * c);
    freq = freq * shape.y;
    amp = amp * shape.z;
  }
  return disp;
}`;

/** Normal analítica (`xyz`) e determinante do Jacobiano do deslocamento horizontal (`w`, < 0 onde a crista dobra). */
export const WATER_GERSTNER_NORMAL_WGSL = /* wgsl */ `fn waterGerstnerNormal(p: vec2<f32>, t: f32, wind: vec4<f32>, waves: vec4<f32>, shape: vec4<f32>) -> vec4<f32> {
  var n = vec3<f32>(0.0, 1.0, 0.0);
  var jxx = 1.0;
  var jzz = 1.0;
  var jxz = 0.0;
  let base = atan2(wind.y, wind.x);
  var freq = waves.y;
  var amp = waves.z;
  let count = i32(waves.x);
  for (var i = 0; i < count; i = i + 1) {
    let fi = f32(i);
    let angle = base + (waterHash(vec2<f32>(fi, 1.7)) * 2.0 - 1.0) * shape.x;
    let d = vec2<f32>(cos(angle), sin(angle));
    let q = waves.w / max(freq * amp * waves.x, 0.001);
    let arg = freq * dot(d, p) + t * sqrt(9.81 * freq) * shape.w + waterHash(vec2<f32>(fi, 9.1)) * 6.2831853;
    let s = sin(arg);
    let c = cos(arg);
    let wa = freq * amp;
    n = n - vec3<f32>(d.x * wa * c, q * wa * s, d.y * wa * c);
    jxx = jxx - q * d.x * d.x * wa * s;
    jzz = jzz - q * d.y * d.y * wa * s;
    jxz = jxz - q * d.x * d.y * wa * s;
    freq = freq * shape.y;
    amp = amp * shape.z;
  }
  return vec4<f32>(normalize(n), jxx * jzz - jxz * jxz);
}`;

/**
 * Detalhe que a malha não resolve: inclinação de 4 oitavas de ruído (`xy`) e uma textura de espuma (`z`, ruído de 3
 * oitavas mais grosso). `drift` alterna de sentido a cada oitava (o "ferver" da referência); zero no rio.
 */
export const WATER_DETAIL_WGSL = /* wgsl */ `fn waterDetail(p0: vec2<f32>, drift: vec2<f32>) -> vec3<f32> {
  var p = p0;
  var flow = drift;
  var g = vec2<f32>(0.0, 0.0);
  var amp = 1.0;
  let m = mat2x2<f32>(1.7, 1.1, -1.1, 1.7);
  for (var i = 0; i < 4; i = i + 1) {
    let nd = waterNoised(p + flow);
    g = g + amp * nd.yz;
    p = m * p;
    flow = -flow * 0.85;
    amp = amp * 0.55;
  }
  let slope = normalize(vec3<f32>(-g.x, 1.0, -g.y));
  var f = p0 * 1.6;
  var fa = 0.5;
  var foam = 0.0;
  for (var j = 0; j < 3; j = j + 1) {
    foam = foam + fa * waterNoised(f).x;
    f = mat2x2<f32>(1.6, 1.2, -1.2, 1.6) * f;
    fa = fa * 0.5;
  }
  return vec3<f32>(slope.x, slope.z, foam);
}`;

/**
 * Detalhe nas duas cascatas (grossa e média) num ponto já deslocado pela correnteza; a média some com a distância.
 * Devolve a inclinação somada (`xy`) e a textura de espuma (`z`).
 */
export const WATER_DETAIL_PAIR_WGSL = /* wgsl */ `fn waterDetailPair(p: vec2<f32>, drift: vec2<f32>, scale: f32, strength: f32, fade: f32) -> vec3<f32> {
  let a = waterDetail(p * scale, drift);
  let b = waterDetail(p * scale * 3.7 + vec2<f32>(11.0, 11.0), drift * 1.35);
  let slope = a.xy * strength + b.xy * strength * 0.5 * mix(0.35, 1.0, fade);
  return vec3<f32>(slope, a.z);
}`;

/**
 * Textura da espuma da água que cai (SPEC-0818): a MESMA espuma da água (as 3 oitavas do `waterDetail`, na escala do
 * detalhe), amostrada no plano da face (`p` = (horizontal da face, altura)) em vez do plano XZ, que numa face em pé quase
 * não muda e esticava a espuma; rola para baixo com o tempo. Mesma faixa da textura do `waterDetail`.
 */
export const WATER_FALL_FOAM_WGSL = /* wgsl */ `fn waterFallFoam(p: vec2<f32>, t: f32, scale: f32) -> f32 {
  var f = vec2<f32>(p.x, p.y + t * 2.5) * scale * 1.6;
  var fa = 0.5;
  var foam = 0.0;
  for (var j = 0; j < 3; j = j + 1) {
    foam = foam + fa * waterNoised(f).x;
    f = mat2x2<f32>(1.6, 1.2, -1.2, 1.6) * f;
    fa = fa * 0.5;
  }
  return foam;
}`;

/**
 * Sombreamento completo (SPEC-0808 §Sombreamento): devolve `vec4(rgb, alfa)` para blend normal. `wave` = (Jacobiano,
 * altura da onda); `flow` = (direção XZ do traçado, posição na seção) ou zero; `shore` = margem 0–1; as linhas `vec4`
 * são as da tabela da SPEC. `shoreFade` (SPEC-0812 §Margem): espessura (m) em que a superfície nasce na margem; 0 = a
 * água de antes.
 */
export const WATER_SHADE_WGSL = /* wgsl */ `fn waterShade(pos: vec3<f32>, cam: vec3<f32>, baseNormal: vec3<f32>, wave: vec2<f32>, flow: vec3<f32>, shore: f32, t: f32, body: vec4<f32>, deep: vec4<f32>, foamRow: vec4<f32>, wind: vec4<f32>, look: vec4<f32>, sun: vec4<f32>, sunColor: vec4<f32>, sky: vec4<f32>, horizon: vec4<f32>, slope: vec4<f32>, geoN: vec3<f32>, touch: vec3<f32>, shoreFade: f32) -> vec4<f32> {
  let L = normalize(sun.xyz);
  let toCam = cam - pos;
  let dist = max(length(toCam), 0.0001);
  let V = toCam / dist;
  let sunElev = clamp(L.y, 0.0, 1.0);
  let fade = exp(-dist * 0.012);
  let flowLen = length(flow.xy);
  var detail = vec3<f32>(0.0, 0.0, 0.0);
  if (flowLen > 0.001) {
    let dir = flow.xy / flowLen;
    let cycle = 2.0;
    let ph0 = fract(t / cycle);
    let ph1 = fract(t / cycle + 0.5);
    let w0 = 1.0 - abs(2.0 * ph0 - 1.0);
    // cada amostra troca de ruído quando o peso dela é zero: sem isso o padrão repete a cada ciclo
    let k0 = fract(floor(t / cycle) * 0.618034) * 37.0;
    let k1 = fract(floor(t / cycle + 0.5) * 0.618034) * 37.0 + 5.3;
    let d0 = waterDetailPair(pos.xz - dir * wind.z * ph0 * cycle + vec2<f32>(k0, k0 * 0.7), vec2<f32>(0.0, 0.0), wind.w, look.x, fade);
    let d1 = waterDetailPair(pos.xz - dir * wind.z * ph1 * cycle + vec2<f32>(k1, k1 * 0.7), vec2<f32>(0.0, 0.0), wind.w, look.x, fade);
    detail = d0 * w0 + d1 * (1.0 - w0);
  } else {
    let dir = normalize(wind.xy + vec2<f32>(0.00001, 0.0));
    detail = waterDetailPair(pos.xz - dir * wind.z * t, dir * t * 0.6, wind.w, look.x, fade);
  }
  var N = normalize(vec3<f32>(baseNormal.x + detail.x + touch.x, baseNormal.y, baseNormal.z + detail.y + touch.y));
  if (dot(N, V) < 0.0) { N = -N; }
  let R = reflect(-V, N);
  let skyCol = mix(horizon.rgb, sky.rgb, sqrt(abs(R.y)));
  let thickness = body.w * (1.0 - clamp(shore, 0.0, 1.0));
  // a superfície nasce aos poucos na margem: sem isso o resto de reflexo acaba seco na aresta da malha (0 = edge 1)
  let edge = select(1.0, smoothstep(0.0, shoreFade, thickness), shoreFade > 0.0);
  let fres = (0.02 + 0.98 * pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 5.0)) * edge;
  let T = exp(-(vec3<f32>(0.45, 0.09, 0.04) / max(deep.w, 0.01)) * thickness);
  // o blend só escurece o fundo por um escalar: o canal mais absorvido (vermelho) tinge o fundo com a cor da água
  let tAvg = min(T.x, min(T.y, T.z));
  let waterCol = mix(body.rgb, deep.rgb, 1.0 - exp(-thickness * 0.16)) * (0.5 + 0.5 * sunElev);
  let H = normalize(V + L);
  let rough = clamp(look.y + (1.0 - fade) * 0.1, 0.02, 0.6);
  let a2 = rough * rough * rough * rough;
  let nh = max(dot(N, H), 0.0);
  let dd = nh * nh * (a2 - 1.0) + 1.0;
  let D = a2 / (3.14159265 * dd * dd);
  let fh = 0.02 + 0.98 * pow(clamp(1.0 - max(dot(H, V), 0.0), 0.0, 1.0), 5.0);
  let glint = sunColor.rgb * D * fh * max(dot(N, L), 0.0) * 3.0 * sunElev * edge;
  let back = pow(max(dot(V, -L), 0.0), 4.0);
  let crest = smoothstep(0.4, 1.8, wave.y) * max(N.y, 0.0);
  let sss = body.rgb * 0.8 * back * crest * sunElev * look.z * edge;
  var rgb = waterCol * (1.0 - tAvg) * (1.0 - fres) + skyCol * fres + glint + sss;
  var alpha = 1.0 - tAvg * (1.0 - fres);
  let breakE = 1.0 - smoothstep(-0.2, 0.2, wave.x);
  let crestE = smoothstep(1.4, 3.0, wave.y);
  // a margem só semeia a espuma onde o ruído deixa: renda, não faixa chapada
  let shoreE = smoothstep(0.5, 0.95, shore) * (0.35 + 0.65 * smoothstep(0.3, 0.7, detail.z));
  // no rio, flocos levados pela correnteza (look.w): é o que mostra o sentido da água sem reflexo da cena
  let flowE = select(0.0, look.w, flowLen > 0.001);
  // espuma pela inclinação da malha (SPEC-0818): a água que cai espuma sozinha, em fios que descem pela face; com
  // slope.x = 0 o termo soma 0 e a textura é a de sempre
  // "através da face" pelo traçado (contínuo de vértice a vértice); a normal da malha é de cada face e fazia xadrez.
  // Sem traçado, a descida da própria face
  let down = select(normalize(-geoN.xz + vec2<f32>(0.00001, 0.0)), flow.xy / max(flowLen, 0.0001), flowLen > 0.001);
  // com traçado, só a inclinação AO LONGO da correnteza: a lâmina que afunda de lado na margem não é queda
  let tilt = max(dot(geoN.xz, down), 0.0);
  let alongUp = select(geoN.y, sqrt(max(1.0 - tilt * tilt, 0.0)), flowLen > 0.001);
  let steep = smoothstep(slope.y, slope.z, 1.0 - alongUp);
  var foamTex = detail.z;
  if (slope.x > 0.0 && steep > 0.0) {
    // a espuma da água nos dois planos verticais do mundo, misturados pelo lado para onde a face aponta: a coordenada é
    // contínua e não depende do traçado, que nem sempre segue a face da queda (dava faixas horizontais)
    let wx = geoN.x * geoN.x;
    let wz = geoN.z * geoN.z;
    let fall = (waterFallFoam(vec2<f32>(pos.z, pos.y), t, wind.w) * wx + waterFallFoam(vec2<f32>(pos.x, pos.y), t, wind.w) * wz)
      / max(wx + wz, 0.00001);
    foamTex = mix(detail.z, fall, steep);
  }
  let steepE = slope.x * steep;
  let energy = clamp((breakE + crestE * 0.7 + shoreE + flowE) * foamRow.w + steepE, 0.0, 1.2);
  let thr = 1.0 - clamp(energy, 0.0, 1.0);
  // a espuma da água que cai some aos poucos onde a água acaba: na borda da lâmina (shore) e onde o chão chega perto
  // atrás dela (a espessura; com refração é a real, até o chão), que é onde o barranco corta a lâmina. Senão ela fica
  // opaca até o corte e mostra uma linha seca; com steep = 0 nada muda
  let edgeFade = mix(1.0, smoothstep(0.0, 0.3, thickness) * (1.0 - smoothstep(0.45, 1.0, shore)), steep);
  let ownFoam = smoothstep(thr - 0.2, thr + 0.2, foamTex) * smoothstep(0.0, 0.12, energy) * 0.95 * edgeFade;
  // espuma dos toques (SPEC-0838); sem eles, touch e zero
  let foam = max(ownFoam, touch.z * 0.7);
  let foamCol = foamRow.rgb * (0.55 + 0.5 * max(dot(baseNormal, L), 0.0)) * (0.4 + 0.6 * sunElev);
  rgb = mix(rgb, foamCol, foam);
  alpha = mix(alpha, 1.0, foam);
  return vec4<f32>(rgb / max(alpha, 0.001), alpha);
}`;

/** As funções na ordem de dependência: o módulo inteiro que o modelo nativo concatena. */
export const WATER_WGSL = [
  WATER_HASH_WGSL, WATER_NOISED_WGSL, WATER_GERSTNER_WGSL, WATER_GERSTNER_NORMAL_WGSL,
  WATER_DETAIL_WGSL, WATER_DETAIL_PAIR_WGSL, WATER_FALL_FOAM_WGSL, WATER_TOUCH_WGSL, WATER_SHADE_WGSL,
].join('\n\n');

/**
 * Linhas `vec4` dos parâmetros (SPEC-0808, tabela), na ordem do bloco do material nativo. `screen` = (reflection,
 * refraction, profundidade válida, shoreFade) (SPEC-0812): as três primeiras só a variante de tela lê. `slope` =
 * (slopeFoam, desde, até, 0), a espuma pela inclinação (SPEC-0818). `touchA*`/`touchB*` = os toques (SPEC-0838).
 */
export const WATER_ROWS = [
  'body', 'deep', 'foam', 'wind', 'look', 'waves', 'shape', 'sun', 'sunColor', 'sky', 'horizon', 'shoreBounds', 'screen',
  'slope', ...WATER_TOUCH_ROWS_A, ...WATER_TOUCH_ROWS_B,
] as const;
export type WaterRow = (typeof WATER_ROWS)[number];
/** Floats por linha (std140). */
export const WATER_ROW_FLOATS = 4;
/** Floats do bloco de parâmetros do modelo nativo. */
export const WATER_PARAM_FLOATS = WATER_ROWS.length * WATER_ROW_FLOATS;
