import { MeshStandardMaterial, type Material, type Texture } from 'three';

/**
 * **Ajuste PBR por objeto e por cena** (SPEC-0781). Campos opcionais de
 * `{ type: 'standard' }` (e do `materialDefaults` da cena) que dosam o PBR do
 * material ORIGINAL do modelo. Ausente = sem mudança.
 */
export interface PbrTuning {
  /** Multiplica a rugosidade original (fator, e portanto o mapa ORM); resultado em [0, 1]. */
  roughness?: number;
  /** Multiplica a metalicidade original; resultado em [0, 1]. */
  metalness?: number;
  /** Multiplica o `normalScale` original (força do relevo). */
  normalScale?: number;
  /** Intensidade do reflexo do ambiente (valor, não multiplicador). */
  envMapIntensity?: number;
  /** Força da oclusão do `aoMap`, quando o modelo tem (valor). */
  aoMapIntensity?: number;
  /** Anisotropia das texturas do material — cor, normal, ORM, emissiva (valor). */
  anisotropy?: number;
}

/** Os campos de {@link PbrTuning}, na ordem do Inspector. */
export const PBR_TUNING_FIELDS = ['roughness', 'metalness', 'normalScale', 'envMapIntensity', 'aoMapIntensity', 'anisotropy'] as const;

/** Chave do `userData` do material ajustado: o {@link PbrTuning} aplicado (o nativo lê, SPEC-0781). */
export const PBR_TUNING_KEY = 'cortexPbrTuning';

const UNIT_MIN = 0;
const UNIT_MAX = 1;

/** Mapas cuja anisotropia o ajuste troca. */
const TEXTURE_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const;

/** Só os campos de ajuste definidos de `config`, ou `null` se nenhum (= material original). */
export function pbrTuningOf(config: PbrTuning): PbrTuning | null {
  const out: PbrTuning = {};
  let any = false;
  for (const key of PBR_TUNING_FIELDS) {
    const v = config[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
      out[key] = v;
      any = true;
    }
  }
  return any ? out : null;
}

/** `true` quando o ajuste se aplica a este material (`MeshStandardMaterial` e `MeshPhysicalMaterial`). */
export function isPbrTunable(material: Material): material is MeshStandardMaterial {
  return material instanceof MeshStandardMaterial;
}

function clampUnit(v: number): number {
  return Math.min(UNIT_MAX, Math.max(UNIT_MIN, v));
}

/** Cópias de textura por anisotropia: a mesma textura de origem (ORM) vira UMA cópia por valor. */
let _anisotropic = new WeakMap<Texture, Map<number, Texture>>();
const _liveTextures = new Set<Texture>();

function withAnisotropy(texture: Texture, anisotropy: number): Texture {
  let byValue = _anisotropic.get(texture);
  if (!byValue) {
    byValue = new Map();
    _anisotropic.set(texture, byValue);
  }
  let copy = byValue.get(anisotropy);
  if (!copy) {
    // ponytail: a cópia é outra textura na GPU (o three não deduplica por `source`); se a VRAM
    // pesar, trocar por sampler próprio no lugar da cópia.
    copy = texture.clone();
    copy.anisotropy = anisotropy;
    copy.userData['cortexCached'] = true;
    byValue.set(anisotropy, copy);
    _liveTextures.add(copy);
  }
  return copy;
}

/**
 * Cópia ajustada de `orig` (nunca muda o original). Rugosidade e metalicidade
 * multiplicam o fator original e ficam em [0, 1]; `normalScale` multiplica;
 * intensidades e anisotropia são valores.
 */
export function buildPbrTuned(orig: MeshStandardMaterial, tuning: PbrTuning): MeshStandardMaterial {
  const tuned = orig.clone();
  if (tuning.roughness !== undefined) tuned.roughness = clampUnit(orig.roughness * tuning.roughness);
  if (tuning.metalness !== undefined) tuned.metalness = clampUnit(orig.metalness * tuning.metalness);
  if (tuning.normalScale !== undefined) tuned.normalScale.copy(orig.normalScale).multiplyScalar(tuning.normalScale);
  if (tuning.envMapIntensity !== undefined) tuned.envMapIntensity = tuning.envMapIntensity;
  if (tuning.aoMapIntensity !== undefined) tuned.aoMapIntensity = tuning.aoMapIntensity;
  const anisotropy = tuning.anisotropy;
  if (anisotropy !== undefined) {
    for (const slot of TEXTURE_SLOTS) {
      const tex = orig[slot];
      if (tex) tuned[slot] = withAnisotropy(tex, anisotropy);
    }
  }
  tuned.userData[PBR_TUNING_KEY] = pbrTuningOf(tuning);
  return tuned;
}

/** Despeja as cópias de textura com anisotropia (junto do cache de presets). */
export function clearPbrTuningCache(): void {
  for (const tex of _liveTextures) tex.dispose();
  _liveTextures.clear();
  _anisotropic = new WeakMap();
}
