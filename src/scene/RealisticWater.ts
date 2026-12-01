/**
 * `RealisticWater` (ADR-0807, SPEC-0808): o oceano com a água do WaterThreeJS — ondas Gerstner, normais de detalhe
 * rolando, reflexo do céu, transmissão com absorção (raso claro, fundo escuro), espuma e brilho do sol —, igual no
 * Studio e no export nativo. Módulo separado do {@link Water} (simples/cartoon), que segue como estava.
 */
import { Mesh, PlaneGeometry, type OrthographicCamera, type PerspectiveCamera, type Object3D } from 'three';
import type { Scene } from '../core/Scene.js';
import { createWaterSurfaceMaterial, type WaterSurface, type WaterSurfaceOptions } from './WaterSurfaceMaterial.js';
import { createShorelineMask } from './WaterShoreline.js';
import { WATER_USER_DATA } from './waterMaterialConfig.js';

/** Opções do {@link RealisticWater}: as da superfície e as do plano. */
export interface RealisticWaterOptions extends WaterSurfaceOptions {
  /** Lado do plano (m). Default `1600`. */
  size?: number;
  /** Subdivisões por lado (a onda é por vértice). Default `200`. */
  segments?: number;
  /** Altura (Y) do nível médio. Default `0`. */
  y?: number;
  /** Câmera que o plano segue (mar "infinito"). Omita para um plano fixo. */
  camera?: PerspectiveCamera | OrthographicCamera;
  /** Seguir a câmera (requer `camera`). Default `true`. */
  follow?: boolean;
  /** Largura da faixa rasa e com espuma no contorno da costa (m). Default `4`. */
  shoreWidth?: number;
}

/** Padrões do oceano (SPEC-0808): mar calmo com ondas longas sobre água funda. */
export const REALISTIC_WATER_DEFAULTS = {
  size: 1600, segments: 200, waveHeight: 0.7, waveLength: 120, depth: 30, shoreWidth: 4,
} as const;
/** Folga do volume de recorte: a soma das amplitudes Gerstner fica abaixo de 6× a maior. */
const BOUNDS_FACTOR = 6;

/**
 * Oceano realista. Chame {@link RealisticWater.update} no loop e {@link RealisticWater.refreshShoreline} depois de
 * montar o cenário (costa rasa e com espuma).
 *
 * @example
 * const sea = new RealisticWater(game.scene, { camera: game.camera, waveHeight: 0.45 });
 * sea.refreshShoreline();
 * game.onUpdate((dt) => sea.update(dt));
 */
export class RealisticWater {
  /** A malha do oceano, já na cena. */
  readonly mesh: Mesh;
  /** O material e as linhas de parâmetro (`rows.*.value` muda ao vivo nos dois alvos). */
  readonly surface: WaterSurface;
  private readonly root: Object3D;
  private readonly camera: PerspectiveCamera | OrthographicCamera | null;
  /** Lado de uma célula: o plano anda em passos dela, para os vértices ficarem presos ao mundo. */
  private readonly cell: number;
  private readonly shoreWidth: number;

  constructor(scene: Scene, options: RealisticWaterOptions = {}) {
    const d = REALISTIC_WATER_DEFAULTS;
    const { size = d.size, segments = d.segments, y = 0, camera, follow = true, shoreWidth = d.shoreWidth, ...surface } = options;
    this.root = scene.getThreeScene();
    this.camera = camera && follow ? camera : null;
    this.cell = size / segments;
    this.shoreWidth = shoreWidth;
    this.surface = createWaterSurfaceMaterial({
      depth: d.depth, waveHeight: d.waveHeight, waveLength: d.waveLength, ...surface,
    });
    const geometry = new PlaneGeometry(size, size, segments, segments);
    geometry.rotateX(-Math.PI / 2);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const swell = (surface.waveHeight ?? d.waveHeight) * BOUNDS_FACTOR;
    geometry.boundingBox!.min.y -= swell;
    geometry.boundingBox!.max.y += swell;
    geometry.boundingSphere!.radius += swell;
    this.mesh = new Mesh(geometry, this.surface.material);
    this.mesh.name = 'RealisticWater';
    this.mesh.position.y = y;
    this.mesh.receiveShadow = true;
    // fora da fusão estática e do chão do personagem, como o `Water`
    this.mesh.userData[WATER_USER_DATA] = true;
    scene.add(this.mesh);
  }

  /** Acompanha a câmera em passos de célula (as ondas andam pelo relógio do jogo, sem precisar do delta). */
  update(_deltaSeconds?: number): void {
    if (!this.camera) return;
    this.mesh.position.x = Math.round(this.camera.position.x / this.cell) * this.cell;
    this.mesh.position.z = Math.round(this.camera.position.z / this.cell) * this.cell;
  }

  /** Recalcula a costa (onde o cenário cruza o nível médio): água rasa e espuma. Não acompanha objetos móveis. */
  refreshShoreline(): void {
    this.surface.setShoreline(createShorelineMask(this.root, this.mesh.position.y, this.shoreWidth));
  }

  /** Remove o oceano e libera geometria e material. */
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.surface.material.dispose();
  }
}
