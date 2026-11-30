import { DataTexture, RedFormat, UnsignedByteType, NearestFilter, LinearFilter, type Texture } from 'three';

/**
 * **Rampas de tom do preset `toon`** (SPEC-0196), compartilhadas por chave
 * (`cel` ou `bands:N`). Extraído de `Materials.ts` (SPEC-0781).
 */

/** Nº de bandas do toon quando a config não especifica. */
const DEFAULT_GRADIENT_STEPS = 3;
const MIN_STEPS = 2;
const MAX_STEPS = 8;
const BYTE_MAX = 255;
const CEL_SIZE = 256;
/** Centro e largura da transição do cel (fração da rampa). */
const CEL_EDGE = 0.5;
const CEL_WIDTH = 0.06;
/** Tom da sombra do cel (fração do branco). */
const CEL_SHADOW = 0.22;
const SMOOTHSTEP_A = 3;
const SMOOTHSTEP_B = 2;

/**
 * Rampas de tom por chave de config. Sem isto, cada material toon ganhava uma
 * `DataTexture` PRÓPRIA — numa cena inteira autorada em cel, centenas de
 * texturas idênticas, cada uma ocupando uma entrada de bind group.
 */
const _gradients = new Map<string, Texture>();

/** As rampas compartilhadas, pra o `disposePreset` não destruí-las. */
const _sharedGradients = new Set<Texture>();

/**
 * Rampa compartilhada de um preset toon (`cel` ou `bands:N`). Marcada residente
 * (`userData.cortexCached`): o `Scene.disposeAll` não a destrói na troca de fase.
 */
export function sharedGradient(shading: 'bands' | 'cel' | undefined, gradientSteps: number | undefined): Texture {
  const steps = gradientSteps ?? DEFAULT_GRADIENT_STEPS;
  const key = shading === 'cel' ? 'cel' : `bands:${steps}`;
  let tex = _gradients.get(key);
  if (!tex) {
    tex = shading === 'cel' ? makeCelGradient() : makeGradient(steps);
    tex.userData['cortexCached'] = true;
    _gradients.set(key, tex);
    _sharedGradients.add(tex);
  }
  return tex;
}

/** Rampa de tom (gradientMap) com `steps` bandas — o que dá o look cel/toon. */
function makeGradient(steps: number): Texture {
  const n = Math.max(MIN_STEPS, Math.min(MAX_STEPS, Math.floor(steps)));
  const data = new Uint8Array(n);
  for (let i = 0; i < n; i++) data[i] = Math.round((i / (n - 1)) * BYTE_MAX);
  const tex = new DataTexture(data, n, 1, RedFormat, UnsignedByteType);
  tex.magFilter = NearestFilter;
  tex.minFilter = NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Two broad tones; filtering softens only the terminator, not the whole surface. */
function makeCelGradient(): Texture {
  const data = new Uint8Array(CEL_SIZE);
  for (let i = 0; i < CEL_SIZE; i++) {
    const t = Math.max(0, Math.min(1, (i / (CEL_SIZE - 1) - CEL_EDGE) / CEL_WIDTH));
    const blend = t * t * (SMOOTHSTEP_A - SMOOTHSTEP_B * t);
    data[i] = Math.round((CEL_SHADOW + (1 - CEL_SHADOW) * blend) * BYTE_MAX);
  }
  const tex = new DataTexture(data, CEL_SIZE, 1, RedFormat, UnsignedByteType);
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** `true` se a textura é uma rampa compartilhada (não pode ser disposta por um preset). */
export function isSharedGradient(texture: Texture): boolean {
  return _sharedGradients.has(texture);
}

/** Despeja as rampas compartilhadas (junto do cache de presets). */
export function clearToonGradients(): void {
  for (const tex of _gradients.values()) tex.dispose();
  _gradients.clear();
  _sharedGradients.clear();
}
