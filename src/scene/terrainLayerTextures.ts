import { NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { tiledTextureCache, type TiledTextureCache } from './tiledTextures.js';

/**
 * Tipo de dado da textura de camada: `color` (cor, sRGB) ou `data` (normal map e ARM, lineares, SPEC-0780).
 */
export type TerrainLayerTextureKind = 'color' | 'data';

/** Opções de {@link terrainLayerTexture}. */
export interface TerrainLayerTextureOptions {
  /** `color` (padrão, sRGB) ou `data` (linear: normal e ARM). */
  kind?: TerrainLayerTextureKind;
  /** Anisotropia da textura; ausente ou ≤ 1 = a do three (sem anisotropia), como antes da SPEC-0780. */
  anisotropy?: number;
}

/** Abaixo disso a anisotropia não muda nada: a textura fica como sempre foi. */
const NO_ANISOTROPY = 1;

/**
 * Texturas de camada do {@link Terrain} por URL, compartilhadas entre TODOS os terrenos
 * (SPEC-0652): cada terreno pedindo a sua cópia relia e decodificava o mesmo arquivo — os
 * 176 terrenos do Port Hollow × 4 camadas estouravam o heap do host nativo. No host, a
 * imagem da lista `cookTextures` sobe pelo `.ktx2` cozido (SPEC-0757).
 *
 * Um cache por tipo e anisotropia (SPEC-0780): a cor (sRGB) e o dado (linear) não dividem a mesma `Texture`, e a
 * anisotropia de um terreno não vaza para outro que use a mesma URL sem ela.
 */
const caches = new Map<string, TiledTextureCache>();

function cacheFor(kind: TerrainLayerTextureKind, anisotropy: number): TiledTextureCache {
  const key = `${kind}|${anisotropy}`;
  let cache = caches.get(key);
  if (!cache) {
    cache = tiledTextureCache((texture) => {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.colorSpace = kind === 'color' ? SRGBColorSpace : NoColorSpace;
      if (anisotropy > NO_ANISOTROPY) texture.anisotropy = anisotropy;
      texture.userData['cortexCached'] = true; // residente entre fases, como as do loadTexture
    });
    caches.set(key, cache);
  }
  return cache;
}

/**
 * Textura da camada `url` (carrega na 1ª vez; `RepeatWrapping`, sRGB na cor e linear no dado).
 * ponytail: no host, a mesma URL pedida ao mesmo tempo por dois caches divide a carga do `.ktx2` (o `pending` do
 * `cookedTextures`); só importa se a mesma imagem for cor e normal, ou tiver duas anisotropias, na mesma fase.
 */
export function terrainLayerTexture(url: string, options: TerrainLayerTextureOptions = {}): Promise<Texture> {
  const anisotropy = options.anisotropy !== undefined && options.anisotropy > NO_ANISOTROPY ? options.anisotropy : NO_ANISOTROPY;
  return cacheFor(options.kind ?? 'color', anisotropy).get(url);
}

/** Descarta as texturas de camada compartilhadas (chamado pelo `clearSceneAssetCaches`). */
export function clearTerrainLayerTextures(): void {
  for (const cache of caches.values()) cache.clear();
}
