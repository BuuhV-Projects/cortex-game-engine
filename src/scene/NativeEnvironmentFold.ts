/**
 * Environment aproximado do renderer próprio (ADR-0785, SPEC-0786): a irradiância de um
 * equiretangular projetada em SH de ordem 1 no eixo vertical, para o hemisfério do bloco de luzes.
 *
 * Com `L(ω)` a radiância e `dω` o ângulo sólido do texel: `A = ¼ ∫L dω`, `B = ½ ∫L ω_y dω` e
 * `E(n) = A + B·n_y` (irradiância exata de L1). O hemisfério dá `mix(chão, céu, n_y·½ + ½)`, então
 * `céu = A + B` e `chão = A − B` o reproduzem. Céu uniforme → `π·L` nas duas pontas (SPEC-0645).
 * ponytail: só o eixo Y; os gradientes laterais (X/Z) do céu se perdem. Upgrade: IBL completo (ADR-0785).
 */
import { DataUtils, FloatType, HalfFloatType, SRGBColorSpace, UnsignedByteType, type Texture } from 'three';

/** Chave do `userData` do environment da cena com a dobra (o bloco de luzes nativo lê). */
export const NATIVE_ENVIRONMENT_KEY = 'cortexNativeEnvironment';

/** Irradiância RGB linear das duas pontas do hemisfério, sem a `environmentIntensity`. */
export interface EnvironmentFold {
  sky: [number, number, number];
  ground: [number, number, number];
}

/** Grade máxima de amostragem (texels): o custo é só na carga. */
const MAX_SAMPLE_COLUMNS = 256;
const MAX_SAMPLE_ROWS = 128;
const RGBA = 4;
const RGB = 3;
const BYTE_MAX = 255;
const QUARTER = 0.25;
const HALF = 0.5;

interface EquirectImage {
  data: ArrayLike<number>;
  width: number;
  height: number;
}

/** Curva sRGB → linear do three (`SRGBToLinear`). */
const SRGB_KNEE = 0.04045;
const SRGB_LINEAR_SLOPE = 0.0773993808;
const SRGB_SCALE = 0.9478672986;
const SRGB_OFFSET = 0.0521327014;
const SRGB_GAMMA = 2.4;

function srgbToLinear(c: number): number {
  return c < SRGB_KNEE ? c * SRGB_LINEAR_SLOPE : Math.pow(c * SRGB_SCALE + SRGB_OFFSET, SRGB_GAMMA);
}

/** Leitor do canal `c` do texel `i` em RGB linear, ou `null` para formato que a dobra não lê. */
function channelReader(texture: Texture): ((data: ArrayLike<number>, at: number) => number) | null {
  if (texture.type === HalfFloatType) return (d, at) => DataUtils.fromHalfFloat(d[at]!);
  if (texture.type === FloatType) return (d, at) => d[at]!;
  if (texture.type === UnsignedByteType) {
    const srgb = texture.colorSpace === SRGBColorSpace;
    return (d, at) => (srgb ? srgbToLinear(d[at]! / BYTE_MAX) : d[at]! / BYTE_MAX);
  }
  return null;
}

/**
 * Dobra SH L1 (eixo Y) de um equiretangular RGBA em CPU (`DataTexture` do HDRI/degradê).
 * `null` quando a textura não tem pixels em CPU ou o formato não é lido.
 */
export function environmentHemisphereFold(texture: Texture): EnvironmentFold | null {
  const image = texture.image as EquirectImage | undefined;
  const read = channelReader(texture);
  if (!image?.data || !image.width || !image.height || !read) return null;
  const { data, width, height } = image;
  const columns = Math.min(width, MAX_SAMPLE_COLUMNS);
  const rows = Math.min(height, MAX_SAMPLE_ROWS);
  // equirectUV do three: v = asin(y)/π + ½. Com flipY a 1ª linha do arquivo é o zênite (v = 1).
  const firstRowIsTop = texture.flipY;
  const a = [0, 0, 0];
  const b = [0, 0, 0];
  const dPhi = (2 * Math.PI) / columns;
  const dTheta = Math.PI / rows;
  for (let r = 0; r < rows; r++) {
    const v = (r + HALF) / rows; // 0 = linha 0
    const latitude = (firstRowIsTop ? HALF - v : v - HALF) * Math.PI;
    const y = Math.sin(latitude);
    const solidAngle = Math.cos(latitude) * dPhi * dTheta;
    const row = Math.min(height - 1, Math.floor(v * height));
    for (let c = 0; c < columns; c++) {
      const col = Math.min(width - 1, Math.floor(((c + HALF) / columns) * width));
      const at = (row * width + col) * RGBA;
      for (let k = 0; k < RGB; k++) {
        const radiance = read(data, at + k) * solidAngle;
        a[k]! += radiance;
        b[k]! += radiance * y;
      }
    }
  }
  const sky: [number, number, number] = [0, 0, 0];
  const ground: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < RGB; k++) {
    const constant = a[k]! * QUARTER;
    const linear = b[k]! * HALF;
    sky[k] = Math.max(constant + linear, 0);
    ground[k] = Math.max(constant - linear, 0);
  }
  return { sky, ground };
}

/** Grava a dobra no `userData` do environment (`scene.environment`), ou nada se não der para dobrar. */
export function attachEnvironmentFold(environment: Texture | null, source: Texture): void {
  if (!environment) return;
  const fold = environmentHemisphereFold(source);
  if (fold) environment.userData[NATIVE_ENVIRONMENT_KEY] = fold;
}
