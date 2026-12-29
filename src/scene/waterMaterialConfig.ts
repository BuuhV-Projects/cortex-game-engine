/**
 * `material: { type: 'realisticWater' }` num nó (módulo `RealisticWater`) (SPEC-0808 §Rio): a malha do nó vira uma superfície de água Gerstner. Com
 * `flow` (o traçado do rio), a correnteza segue o traçado e a margem fica rasa e com espuma.
 */
import type { ColorRepresentation, Material, Mesh } from 'three';
import { createWaterSurfaceMaterial } from './WaterSurfaceMaterial.js';
import { applyWaterFlow, type FlowPoint } from './waterFlow.js';
import { smoothWaterNormals } from './waterNormals.js';
import { NATIVE_MATERIAL_KEY } from '../render/native/RendererClassifier.js';
import { WATER_FLOW_ATTRIBUTE, WATER_SURFACE_MATERIAL } from '../render/native/models/waterSurface.js';

/** Material de água por objeto (data-driven; ver `WaterSurfaceOptions` para cada campo). */
export interface WaterMaterialConfig {
  type: 'realisticWater';
  color?: ColorRepresentation;
  deepColor?: ColorRepresentation;
  foamColor?: ColorRepresentation;
  /** Profundidade no eixo do rio (m). */
  depth?: number;
  clarity?: number;
  foam?: number;
  waveHeight?: number;
  waveLength?: number;
  waveCount?: number;
  choppy?: number;
  waveSpeed?: number;
  windDirection?: [number, number];
  /** Velocidade da correnteza (m/s), no sentido do traçado. */
  flowSpeed?: number;
  detailScale?: number;
  detailStrength?: number;
  roughness?: number;
  /** Flocos de espuma levados pela correnteza (0–1). */
  flowFoam?: number;
  /** Reflexo da cena (0–1, SPEC-0812); 0 = desligado. */
  reflection?: number;
  /** Refração do fundo (SPEC-0812); 0 = desligado. */
  refraction?: number;
  /** Transição da margem: espessura (m) em que a superfície nasce (SPEC-0812 §Margem); 0 = desligado. */
  shoreFade?: number;
  /** Espuma pela inclinação da malha (0–1, SPEC-0818); 0 = desligado. */
  slopeFoam?: number;
  /** A superfície reage a `touchWater` (SPEC-0838); padrão `false`. */
  touches?: boolean;
  /** Traçado do rio, [x, z] no espaço local da malha, da nascente para a foz. */
  flow?: FlowPoint[];
}

/** Marca de `userData` das malhas de água (fora da fusão estática e do chão do personagem). */
export const WATER_USER_DATA = 'cortexWater';
const MIN_FLOW_POINTS = 2;
/** `userData` com o `castShadow` da malha antes de virar água. */
const CAST_SHADOW = 'cortexWaterCastShadow';

/** O material da água de um config (um por aplicação, compartilhado pelas malhas do objeto). */
export function buildWaterMaterial(config: WaterMaterialConfig): Material {
  const { type: _type, flow, ...surface } = config;
  return createWaterSurfaceMaterial({ ...surface, flow: (flow?.length ?? 0) >= MIN_FLOW_POINTS }).material;
}

/** `userData` da geometria da água com a normal de antes da suavização (`slopeFoam`). */
const ORIGINAL_NORMAL = 'cortexWaterOriginalNormal';
/** Marca de que a geometria não tinha normal (a suavização criou uma; a volta a apaga). */
const NO_NORMAL = 'none';

/** Devolve a normal de antes da suavização (`slopeFoam`), se ela foi trocada. */
function restoreOriginalNormal(geometry: Mesh['geometry']): void {
  const original = geometry.userData[ORIGINAL_NORMAL];
  if (!original) return;
  if (original === NO_NORMAL) geometry.deleteAttribute('normal');
  else geometry.setAttribute('normal', original);
  delete geometry.userData[ORIGINAL_NORMAL];
}

/**
 * A malha deixa de ser água (outro preset no lugar do `realisticWater`): tira a marca, senão ela seguiria fora da fusão
 * estática e do chão do personagem. Só age se o material que sai é o da água (o `Water` tem a marca por outro motivo).
 */
export function releaseWaterMesh(mesh: Mesh): void {
  const material = mesh.material as Material;
  if (material?.userData?.[NATIVE_MATERIAL_KEY] !== WATER_SURFACE_MATERIAL) return;
  delete mesh.userData[WATER_USER_DATA];
  if (CAST_SHADOW in mesh.userData) {
    mesh.castShadow = mesh.userData[CAST_SHADOW] === true;
    delete mesh.userData[CAST_SHADOW];
  }
  // o traçado só serve ao material da água: sem ele, o atributo é peso morto no buffer
  if (mesh.geometry.getAttribute(WATER_FLOW_ATTRIBUTE)) mesh.geometry.deleteAttribute(WATER_FLOW_ATTRIBUTE);
  // a normal suavizada também só serve à água: sem ela, cantos e arestas vivas ficariam macios no material comum
  restoreOriginalNormal(mesh.geometry);
}

/** Marca da geometria que a água copiou para si (o atributo do traçado não vaza para outros clones). */
const OWN_GEOMETRY = 'cortexWaterGeometry';

/**
 * Prepara a malha para a água: marca e, com traçado, grava a correnteza (com `slopeFoam`, também a normal suavizada)
 * numa cópia própria da geometria (a do `.glb`
 * pode ser compartilhada pelo cache entre clones; uma cópia por malha, reaproveitada ao reaplicar).
 */
export function prepareWaterMesh(mesh: Mesh, config: WaterMaterialConfig): void {
  mesh.userData[WATER_USER_DATA] = true;
  // a água não projeta sombra: o passe de sombra em C++ não desenha o vértice deslocado e devolveria o passe INTEIRO
  // ao three em JS a cada quadro (SPEC-0808 §Rio). O valor de antes volta no `releaseWaterMesh`.
  if (!(CAST_SHADOW in mesh.userData)) mesh.userData[CAST_SHADOW] = mesh.castShadow;
  mesh.castShadow = false;
  const flow = (config.flow?.length ?? 0) >= MIN_FLOW_POINTS;
  // espuma pela inclinação (SPEC-0818): normal suavizada, senão a espuma muda de triângulo para triângulo
  const smooth = (config.slopeFoam ?? 0) > 0;
  if (!flow && !smooth && !mesh.geometry.userData[ORIGINAL_NORMAL]) return;
  if (!mesh.geometry.userData[OWN_GEOMETRY]) {
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.userData[OWN_GEOMETRY] = true;
  }
  if (flow) applyWaterFlow(mesh.geometry, config.flow!);
  const geometry = mesh.geometry;
  // a normal original volta se a opção for desligada depois (a suavizada sobrescreveria a do `.glb`)
  if (smooth) {
    if (!geometry.userData[ORIGINAL_NORMAL]) geometry.userData[ORIGINAL_NORMAL] = geometry.getAttribute('normal') ?? NO_NORMAL;
    smoothWaterNormals(geometry);
  } else {
    restoreOriginalNormal(geometry);
  }
}
