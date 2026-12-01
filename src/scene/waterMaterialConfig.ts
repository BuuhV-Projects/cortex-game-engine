/**
 * `material: { type: 'realisticWater' }` num nó (módulo `RealisticWater`) (SPEC-0808 §Rio): a malha do nó vira uma superfície de água Gerstner. Com
 * `flow` (o traçado do rio), a correnteza segue o traçado e a margem fica rasa e com espuma.
 */
import type { ColorRepresentation, Material, Mesh } from 'three';
import { createWaterSurfaceMaterial } from './WaterSurfaceMaterial.js';
import { applyWaterFlow, type FlowPoint } from './waterFlow.js';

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
  /** Traçado do rio, [x, z] no espaço local da malha, da nascente para a foz. */
  flow?: FlowPoint[];
}

/** Marca de `userData` das malhas de água (fora da fusão estática e do chão do personagem). */
export const WATER_USER_DATA = 'cortexWater';
const MIN_FLOW_POINTS = 2;

/** O material da água de um config (um por aplicação, compartilhado pelas malhas do objeto). */
export function buildWaterMaterial(config: WaterMaterialConfig): Material {
  const { type: _type, flow, ...surface } = config;
  return createWaterSurfaceMaterial({ ...surface, flow: (flow?.length ?? 0) >= MIN_FLOW_POINTS }).material;
}

/** Prepara a malha para a água: marca e, com traçado, grava a correnteza na geometria. */
export function prepareWaterMesh(mesh: Mesh, config: WaterMaterialConfig): void {
  mesh.userData[WATER_USER_DATA] = true;
  if ((config.flow?.length ?? 0) >= MIN_FLOW_POINTS) applyWaterFlow(mesh.geometry, config.flow!);
}
