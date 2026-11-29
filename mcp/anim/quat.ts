/**
 * Conta mínima de quaternion e vetor para assar poses-chave (SPEC-0764). Quaternion `[x, y, z, w]`, como no glTF.
 * Sem three: o servidor MCP roda em Node e só precisa disto.
 */

export type Vec3 = [number, number, number]
export type Quat = [number, number, number, number]

const DEG_TO_RAD = Math.PI / 180
const HALF = 0.5
const QUARTER = 0.25
/** Abaixo disto a coluna da matriz é tratada como nula (escala zero). */
const EPSILON = 1e-12

export const IDENTITY: Quat = [0, 0, 0, 1]

/** Euler XYZ em graus (a mesma ordem do `THREE.Euler` padrão) para quaternion. */
export function quatFromEulerDeg([x, y, z]: Vec3): Quat {
  const c1 = Math.cos(x * DEG_TO_RAD * HALF)
  const c2 = Math.cos(y * DEG_TO_RAD * HALF)
  const c3 = Math.cos(z * DEG_TO_RAD * HALF)
  const s1 = Math.sin(x * DEG_TO_RAD * HALF)
  const s2 = Math.sin(y * DEG_TO_RAD * HALF)
  const s3 = Math.sin(z * DEG_TO_RAD * HALF)
  return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3]
}

/** `a · b`: aplica `b` e depois `a`. */
export function quatMul(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a
  const [bx, by, bz, bw] = b
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]
}

export function quatConj([x, y, z, w]: Quat): Quat {
  return [-x, -y, -z, w]
}

export function quatNormalize(q: Quat): Quat {
  const len = Math.hypot(q[0], q[1], q[2], q[3])
  return len < EPSILON ? [...IDENTITY] : [q[0] / len, q[1] / len, q[2] / len, q[3] / len]
}

export function quatDot(a: Quat, b: Quat): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]
}

/** Gira `v` por `q`. */
export function rotateVec(q: Quat, v: Vec3): Vec3 {
  const [qx, qy, qz, qw] = q
  // t = 2 · (q.xyz × v);  v' = v + w·t + q.xyz × t
  const tx = 2 * (qy * v[2] - qz * v[1])
  const ty = 2 * (qz * v[0] - qx * v[2])
  const tz = 2 * (qx * v[1] - qy * v[0])
  return [v[0] + qw * tx + (qy * tz - qz * ty), v[1] + qw * ty + (qz * tx - qx * tz), v[2] + qw * tz + (qx * ty - qy * tx)]
}

/**
 * Resolve `M · x = v` para a parte 3×3 (giro e escala) de uma matriz 4×4 column-major: leva um vetor do espaço de
 * mundo ao local de `M`, com escala desigual e tudo. `null` se a matriz não tem inversa (escala zero).
 */
export function solveLinear(m: readonly number[], v: Vec3): Vec3 | null {
  const a = m[0]!, b = m[4]!, c = m[8]!
  const d = m[1]!, e = m[5]!, f = m[9]!
  const g = m[2]!, h = m[6]!, i = m[10]!
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
  if (Math.abs(det) < EPSILON) return null
  return [
    ((e * i - f * h) * v[0] + (c * h - b * i) * v[1] + (b * f - c * e) * v[2]) / det,
    ((f * g - d * i) * v[0] + (a * i - c * g) * v[1] + (c * d - a * f) * v[2]) / det,
    ((d * h - e * g) * v[0] + (b * g - a * h) * v[1] + (a * e - b * d) * v[2]) / det,
  ]
}

/** Comprimento das três colunas de giro/escala de uma matriz 4×4 column-major. */
export function matScale(m: readonly number[]): Vec3 {
  return [Math.hypot(m[0]!, m[1]!, m[2]!), Math.hypot(m[4]!, m[5]!, m[6]!), Math.hypot(m[8]!, m[9]!, m[10]!)]
}

/** Giro de uma matriz 4×4 column-major (as colunas são normalizadas antes: a escala sai). */
export function quatFromMat(m: readonly number[]): Quat {
  const [sx, sy, sz] = matScale(m)
  if (sx < EPSILON || sy < EPSILON || sz < EPSILON) return [...IDENTITY]
  const m11 = m[0]! / sx
  const m21 = m[1]! / sx
  const m31 = m[2]! / sx
  const m12 = m[4]! / sy
  const m22 = m[5]! / sy
  const m32 = m[6]! / sy
  const m13 = m[8]! / sz
  const m23 = m[9]! / sz
  const m33 = m[10]! / sz
  const trace = m11 + m22 + m33
  if (trace > 0) {
    const s = HALF / Math.sqrt(trace + 1)
    return [(m32 - m23) * s, (m13 - m31) * s, (m21 - m12) * s, QUARTER / s]
  }
  if (m11 > m22 && m11 > m33) {
    const s = 2 * Math.sqrt(1 + m11 - m22 - m33)
    return [QUARTER * s, (m12 + m21) / s, (m13 + m31) / s, (m32 - m23) / s]
  }
  if (m22 > m33) {
    const s = 2 * Math.sqrt(1 + m22 - m11 - m33)
    return [(m12 + m21) / s, QUARTER * s, (m23 + m32) / s, (m13 - m31) / s]
  }
  const s = 2 * Math.sqrt(1 + m33 - m11 - m22)
  return [(m13 + m31) / s, (m23 + m32) / s, QUARTER * s, (m21 - m12) / s]
}
