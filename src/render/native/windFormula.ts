/**
 * Fórmula ÚNICA do vento da vegetação (SPEC-0795, ADR-0794). Escrita uma vez sobre um conjunto mínimo de operações
 * ({@link WindOps}) e instanciada em três "backends": número (referência na CPU e testes), nó TSL (navegador) e texto
 * WGSL (núcleo nativo e, colado, a sombra nativa em C++). Assim as três cópias são a MESMA conta por construção.
 *
 * O deslocamento soma-se à posição JÁ instanciada (no espaço da malha, como o `positionNode` do `three`, que roda
 * depois da instância): `direção · força · escalar`, com
 * `escalar = peso(y) · (sin(t·f + fase) + rajada · sin(2,3·t·f + 1,7·fase))`,
 * `peso(y) = max(y·yScale + yOffset, 0)^flex` (y da geometria levado à altura 0..1 do modelo; a base não se mexe) e
 * `fase = fract(índice da instância · 0,618…) · 2π` (cada instância com a sua, igual em todas as sub-malhas).
 */

/**
 * Chave do `userData` que marca um material com o vento da engine e guarda os parâmetros por material (`strength`,
 * `flex`, `yScale`, `yOffset`): é o que o `RendererClassifier` aceita no lugar de um `positionNode` qualquer.
 */
export const WIND_MATERIAL_KEY = 'cortexWind';

/** Operações de que a fórmula precisa; cada backend as implementa. */
export interface WindOps<T> {
  num(value: number): T;
  add(a: T, b: T): T;
  mul(a: T, b: T): T;
  sin(a: T): T;
  pow(a: T, b: T): T;
  max(a: T, b: T): T;
  fract(a: T): T;
}

/** Entradas da fórmula (nomes de variável no WGSL, nós no TSL, números na CPU). */
export interface WindInputs<T> {
  /** `y` da geometria (posição crua do vértice). */
  y: T;
  /** Leva `y` da sub-malha à altura normalizada do modelo: `y·yScale + yOffset`. */
  yScale: T;
  yOffset: T;
  /** Expoente da curvatura (2 = parábola: a copa mexe, o tronco quase não). */
  flex: T;
  /** Índice da instância (`instance_index`), como float. */
  index: T;
  /** Tempo × frequência (`shaderTime · frequency`). */
  timeFrequency: T;
  /** Rajada global (0 = só a onda principal). */
  gust: T;
}

/** Razão entre a frequência da rajada e a da onda principal. */
export const WIND_GUST_FREQUENCY_RATIO = 2.3;
/** Razão entre a fase da rajada e a da onda principal. */
export const WIND_GUST_PHASE_RATIO = 1.7;
/** Passo da fase por instância (parte fracionária da razão áurea: espalha as fases sem repetir). */
export const WIND_PHASE_STEP = 0.6180339887498949;
/** Uma volta, em radianos. */
export const WIND_TAU = 6.283185307179586;
const ZERO = 0;

/** O escalar do deslocamento (multiplica `direção · força`). */
export function windScalar<T>(o: WindOps<T>, i: WindInputs<T>): T {
  const height = o.max(o.add(o.mul(i.y, i.yScale), i.yOffset), o.num(ZERO));
  const weight = o.pow(height, i.flex);
  const phase = o.mul(o.fract(o.mul(i.index, o.num(WIND_PHASE_STEP))), o.num(WIND_TAU));
  const main = o.sin(o.add(i.timeFrequency, phase));
  const gust = o.sin(o.add(o.mul(o.num(WIND_GUST_FREQUENCY_RATIO), i.timeFrequency), o.mul(o.num(WIND_GUST_PHASE_RATIO), phase)));
  return o.mul(weight, o.add(main, o.mul(i.gust, gust)));
}

/** Backend numérico (referência; `double`). */
export const NUMBER_WIND_OPS: WindOps<number> = {
  num: (v) => v,
  add: (a, b) => a + b,
  mul: (a, b) => a * b,
  sin: Math.sin,
  pow: Math.pow,
  max: Math.max,
  fract: (a) => a - Math.floor(a),
};

/** Literal float do WGSL (sempre com ponto: `2` viraria inteiro abstrato). */
function wgslFloat(v: number): string {
  const s = String(v);
  return s.includes('.') || s.includes('e') ? s : `${s}.0`;
}

/** Backend WGSL: expressão em texto, totalmente entre parênteses (a precedência não depende de nada). */
export const WGSL_WIND_OPS: WindOps<string> = {
  num: wgslFloat,
  add: (a, b) => `(${a} + ${b})`,
  mul: (a, b) => `(${a} * ${b})`,
  sin: (a) => `sin(${a})`,
  pow: (a, b) => `pow(${a}, ${b})`,
  max: (a, b) => `max(${a}, ${b})`,
  fract: (a) => `fract(${a})`,
};

/** A expressão WGSL do escalar, com as entradas pelos nomes dados. */
export function windScalarWgsl(inputs: WindInputs<string>): string {
  return windScalar(WGSL_WIND_OPS, inputs);
}

/**
 * Nomes das entradas na variante instanciada com vento da SOMBRA nativa (`shadow_pass_shaders.h`): o texto gerado com
 * eles está colado lá, e um teste confere que é o mesmo.
 */
export const SHADOW_WIND_INPUTS: WindInputs<string> = {
  y: 'position.y',
  yScale: 'u.uv1.z',
  yOffset: 'u.uv1.w',
  flex: 'u.uv2.z',
  index: 'f32(instancia)',
  timeFrequency: 'u.uv2.w',
  gust: 'u.gust',
};
