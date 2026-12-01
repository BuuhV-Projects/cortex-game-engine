/**
 * Variante de tela da água (ADR-0811, SPEC-0812): reflexo da cena (SSR) e refração do fundo sobre a cópia de cor e
 * profundidade (`SceneCopy`). Fonte única, como `waterSurfaceWgsl.ts`: o navegador usa por `wgslFn` e o modelo nativo
 * concatena no seu módulo.
 *
 * `waterShadeScreen` não é uma cópia do `waterShade`: sai do {@link WATER_SHADE_WGSL} por troca de três trechos, com
 * âncora conferida. Assim o texto da variante padrão fica intocado (sem a opção, a imagem é a de antes) e a matemática
 * das duas variantes não diverge.
 */
import { WATER_SHADE_WGSL } from './waterSurfaceWgsl.js';

/**
 * Tipo WGSL da profundidade copiada, o mesmo que o three declara: com MSAA (navegador com antialias) a cópia herda as
 * amostras do alvo; em modo de compatibilidade (o host nativo) a profundidade é declarada como textura `f32` comum.
 */
export type WaterDepthType =
  | 'texture_depth_2d' | 'texture_depth_multisampled_2d' | 'texture_2d<f32>' | 'texture_multisampled_2d<f32>';

/** Leitura da profundidade num pixel: `f32` direto na textura de profundidade, o canal `x` na textura comum. */
const depthAt = (depth: WaterDepthType, coords: string): string =>
  `textureLoad(sceneDepth, ${coords}, 0)${depth.startsWith('texture_depth') ? '' : '.x'}`;

/** Profundidade da cópia → Z no espaço da câmera (negativo à frente), da projeção perspectiva do three. */
export const WATER_VIEW_Z_WGSL = /* wgsl */ `fn waterViewZ(d: f32, proj: mat4x4<f32>) -> f32 {
  return -proj[3][2] / (d + proj[2][2]);
}`;

/** Passos da marcha do reflexo (uniformes na tela) e alcance do raio (m). */
const REFLECT_STEPS = 48;
const REFLECT_DISTANCE = 200;

/**
 * Reflexo da cena: marcha o raio refletido `R` em passos UNIFORMES NA TELA (a profundidade é interpolada em
 * perspectiva, por 1/w), então cada passo anda alguns pixels e um tronco fino não escapa entre dois passos. É acerto
 * quando a cena está à frente do raio por menos que uma espessura que cresce com a distância. Devolve `vec4(cor, peso)`;
 * peso 0 = sem dado (raio para baixo, fora da tela ou sem acerto): vale o gradiente. Raio que termina sobre o céu pega a
 * cor do céu copiado.
 */
export function waterSceneReflectWgsl(depth: WaterDepthType): string {
  return /* wgsl */ `fn waterSceneReflect(pos: vec3<f32>, R: vec3<f32>, viewM: mat4x4<f32>, proj: mat4x4<f32>, sceneColor: texture_2d<f32>, sceneDepth: ${depth}, screen: vec4<f32>) -> vec4<f32> {
  if (screen.x <= 0.0 || screen.z < 0.5 || R.y <= 0.0) { return vec4<f32>(0.0, 0.0, 0.0, 0.0); }
  let size = vec2<f32>(textureDimensions(sceneDepth));
  let o = (viewM * vec4<f32>(pos, 1.0)).xyz;
  let d = normalize((viewM * vec4<f32>(R, 0.0)).xyz);
  // o fim do raio para antes do plano perto (a projeção de um ponto atrás da câmera inverte)
  let nearZ = -proj[3][2] / proj[2][2];
  var reach = ${REFLECT_DISTANCE}.0;
  if (d.z > 0.0) { reach = min(reach, (nearZ * 1.01 - o.z) / d.z); }
  let h0 = proj * vec4<f32>(o, 1.0);
  let h1 = proj * vec4<f32>(o + d * reach, 1.0);
  let k0 = 1.0 / h0.w;
  let k1 = 1.0 / h1.w;
  var last = vec2<i32>(-1, -1);
  for (var i = 1; i <= ${REFLECT_STEPS}; i = i + 1) {
    let f = f32(i) / ${REFLECT_STEPS}.0;
    let k = mix(k0, k1, f);
    let ndc = mix(h0.xy * k0, h1.xy * k1, f);
    let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { break; }
    let px = vec2<i32>(uv * size);
    last = px;
    let raw = ${depthAt(depth, 'px')};
    if (raw < 0.99999) {
      let rayZ = mix(o.z * k0, (o.z + d.z * reach) * k1, f) / k;
      let gap = waterViewZ(raw, proj) - rayZ;
      if (gap > 0.0 && gap < 0.3 - rayZ * 0.03) {
        let edge = smoothstep(0.0, 0.08, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
        return vec4<f32>(textureLoad(sceneColor, px, 0).rgb, screen.x * edge);
      }
    }
  }
  if (last.x >= 0 && ${depthAt(depth, 'last')} >= 0.99999) {
    return vec4<f32>(textureLoad(sceneColor, last, 0).rgb, screen.x);
  }
  return vec4<f32>(0.0, 0.0, 0.0, 0.0);
}`;
}

/** Comprimento (m) do raio de visão dentro da água: da lâmina ao fundo copiado. Sem profundidade válida, "infinito". */
export function waterSceneBehindWgsl(depth: WaterDepthType): string {
  return /* wgsl */ `fn waterSceneBehind(frag: vec2<f32>, pos: vec3<f32>, cam: vec3<f32>, viewM: mat4x4<f32>, proj: mat4x4<f32>, sceneDepth: ${depth}, screen: vec4<f32>) -> f32 {
  if (screen.z < 0.5) { return 1.0e6; }
  let surfZ = (viewM * vec4<f32>(pos, 1.0)).z;
  let below = max(surfZ - waterViewZ(${depthAt(depth, 'vec2<i32>(frag)')}, proj), 0.0);
  return below * length(cam - pos) / max(-surfZ, 0.0001);
}`;
}

/**
 * Fundo refratado: a cor da cópia deslocada pela normal no plano da tela, mais com mais água embaixo, menos longe. O
 * que está à frente da lâmina não entra (volta ao pixel sem deslocamento). Só é chamada com a profundidade válida.
 */
export function waterSceneRefractWgsl(depth: WaterDepthType): string {
  return /* wgsl */ `fn waterSceneRefract(frag: vec2<f32>, N: vec3<f32>, pos: vec3<f32>, behind: f32, viewM: mat4x4<f32>, proj: mat4x4<f32>, sceneColor: texture_2d<f32>, sceneDepth: ${depth}, screen: vec4<f32>) -> vec3<f32> {
  let base = vec2<i32>(frag);
  let size = vec2<f32>(textureDimensions(sceneColor));
  let surfZ = (viewM * vec4<f32>(pos, 1.0)).z;
  let nv = (viewM * vec4<f32>(N, 0.0)).xy;
  let shift = nv * screen.y * size.y * min(behind, 1.0) / max(-surfZ, 1.0);
  var px = vec2<i32>(clamp(frag + vec2<f32>(shift.x, -shift.y), vec2<f32>(0.0, 0.0), size - 1.0));
  if (waterViewZ(${depthAt(depth, 'px')}, proj) > surfZ) { px = base; }
  return textureLoad(sceneColor, px, 0).rgb;
}`;
}

/** Troca um trecho que tem de existir exatamente uma vez (a âncora some = o `waterShade` mudou: atualize aqui). */
function swapOnce(source: string, from: string, to: string): string {
  const at = source.indexOf(from);
  if (at < 0 || source.indexOf(from, at + from.length) >= 0) throw new Error(`waterShadeScreen: âncora ausente ou repetida: ${from.trim()}`);
  return source.slice(0, at) + to + source.slice(at + from.length);
}

/** Parâmetros que a variante de tela acrescenta ao `waterShade`. */
const SCREEN_PARAMS = (depth: WaterDepthType): string =>
  `frag: vec2<f32>, viewM: mat4x4<f32>, proj: mat4x4<f32>, sceneColor: texture_2d<f32>, sceneDepth: ${depth}, screen: vec4<f32>`;

/**
 * `waterShade` com reflexo e refração (SPEC-0812 §Shader): mesmos parâmetros, mais `frag`, `viewM`, `proj`, as duas
 * texturas da cópia e `screen` = (reflection, refraction, profundidade válida, 0).
 */
export function waterShadeScreenWgsl(depth: WaterDepthType): string {
  let s = swapOnce(WATER_SHADE_WGSL, 'fn waterShade(', 'fn waterShadeScreen(');
  s = swapOnce(s, 'horizon: vec4<f32>) -> vec4<f32> {', `horizon: vec4<f32>, ${SCREEN_PARAMS(depth)}) -> vec4<f32> {`);
  s = swapOnce(
    s,
    '  let skyCol = mix(horizon.rgb, sky.rgb, sqrt(abs(R.y)));\n',
    '  let ssr = waterSceneReflect(pos, R, viewM, proj, sceneColor, sceneDepth, screen);\n' +
      '  let skyCol = mix(mix(horizon.rgb, sky.rgb, sqrt(abs(R.y))), ssr.rgb, ssr.a);\n',
  );
  s = swapOnce(
    s,
    '  let thickness = body.w * (1.0 - clamp(shore, 0.0, 1.0));\n',
    '  let shoreThickness = body.w * (1.0 - clamp(shore, 0.0, 1.0));\n' +
      '  let behind = waterSceneBehind(frag, pos, cam, viewM, proj, sceneDepth, screen);\n' +
      '  // com refração, a espessura é a real (o raio dentro da água): a borda rasa se dissolve\n' +
      '  let thickness = select(shoreThickness, min(shoreThickness, behind), screen.y > 0.0 && screen.z > 0.5);\n',
  );
  s = swapOnce(
    s,
    '  var alpha = 1.0 - tAvg * (1.0 - fres);\n',
    '  var alpha = 1.0 - tAvg * (1.0 - fres);\n' +
      '  if (screen.y > 0.0 && screen.z > 0.5) {\n' +
      '    // composição no shader: o fundo refratado passa com a transmissão POR CANAL, no lugar do blend por alfa\n' +
      '    rgb = rgb + waterSceneRefract(frag, N, pos, behind, viewM, proj, sceneColor, sceneDepth, screen) * T * (1.0 - fres);\n' +
      '    alpha = 1.0;\n' +
      '  }\n',
  );
  return s;
}

/** As funções da variante de tela em ordem de dependência (o modelo nativo concatena depois do `WATER_WGSL`). */
export function waterScreenWgsl(depth: WaterDepthType): string {
  return [
    WATER_VIEW_Z_WGSL, waterSceneReflectWgsl(depth), waterSceneBehindWgsl(depth), waterSceneRefractWgsl(depth),
    waterShadeScreenWgsl(depth),
  ].join('\n\n');
}
