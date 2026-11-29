/**
 * Pintura de textura (splat) do {@link Terrain}, extraída do `Terrain.ts` (SPEC-0668, 500 linhas): splatmap,
 * camadas, pincel, serialização e o material de splat. SPEC-0780: normal, ARM, normalRough e rugosidade por camada, anisotropia
 * e anti-ladrilho da pintura — opt-in; sem esses campos o material e a serialização são os de antes.
 */
import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType, type Mesh, type MeshStandardMaterial, type Texture } from 'three';
import { debug } from '../core/debug.js';
import type { TerrainPaintData, TerrainPaintInput, TerrainPaintLayer } from './Terrain.js';
import { terrainLayerTexture, type TerrainLayerTextureKind } from './terrainLayerTextures.js';
import {
  TERRAIN_SPLAT_LAYERS, buildTerrainSplatMaterial, normalizeTerrainSplatOptions,
  type TerrainLayerNode, type TerrainSplatMaterial, type TerrainSplatOptions,
} from './terrainSplatMaterial.js';

/** Lado default do splatmap (256² texels — suficiente pra terrenos de ~128u). */
const SPLAT_SIZE = 256;
const RGBA = 4;
const BYTE_MAX = 255;
/** Tiling default de uma camada nova: uma repetição a cada tantas unidades do lado maior. */
const UNITS_PER_REPEAT = 4;
/** Piso do tiling de uma camada. */
const MIN_REPEAT = 0.01;

/** O que a pintura precisa do terreno. */
export interface TerrainPaintHost {
  readonly mesh: Mesh;
  readonly width: number;
  readonly depth: number;
}

/** Campo de textura de uma camada e o tipo de dado dela. */
type LayerField = 'url' | 'normal' | 'arm' | 'normalRough';
const FIELD_KIND: Record<LayerField, TerrainLayerTextureKind> = { url: 'color', normal: 'data', arm: 'data', normalRough: 'data' };

/** A camada com `normalRough` ignora `normal` e `arm` (precedência da SPEC-0780). */
const usesNormalRough = (l: TerrainPaintLayer): boolean => l.normalRough !== undefined;

/** As opções do material que as camadas e a pintura pedem (SPEC-0780). */
function paintOptions(layers: readonly TerrainPaintLayer[], antiTile: boolean): TerrainSplatOptions {
  return normalizeTerrainSplatOptions({
    normal: layers.some((l) => l.normal !== undefined && !usesNormalRough(l)),
    arm: layers.some((l) => l.arm !== undefined && !usesNormalRough(l)),
    normalRough: layers.some(usesNormalRough),
    roughness: layers.some((l) => l.roughness !== undefined),
    antiTile,
  });
}

const sameOptions = (a: TerrainSplatOptions, b: TerrainSplatOptions): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Cópia de uma camada só com os campos presentes (a serialização sem os campos novos é a de antes). */
function copyLayer(l: TerrainPaintLayer): TerrainPaintLayer {
  const out: TerrainPaintLayer = { url: l.url, repeat: l.repeat };
  if (l.normal !== undefined) out.normal = l.normal;
  if (l.arm !== undefined) out.arm = l.arm;
  if (l.normalRough !== undefined) out.normalRough = l.normalRough;
  if (l.roughness !== undefined) out.roughness = l.roughness;
  return out;
}

/** Splat + camadas de um terreno; criado sob demanda no primeiro paint/setPaint. */
export class TerrainPaint {
  private splatData: Uint8Array | null = null;
  private splatTexture: DataTexture | null = null;
  private splatSize = SPLAT_SIZE;
  private readonly layers: TerrainPaintLayer[] = [];
  private anisotropy: number | undefined;
  private antiTile = false;
  // Nós TSL estáveis do blend (trocar `.value` propaga sem reconstruir o material).
  // O engine renderiza com WebGPURenderer (node-based) — `onBeforeCompile` NÃO
  // existe nesse pipeline; o blend de splat é um `colorNode` de NodeMaterial.
  private built: TerrainSplatMaterial | null = null;

  constructor(private readonly host: TerrainPaintHost) {}

  /** Nós de textura das camadas (cor), na ordem dos canais. */
  get layerTexNodes(): readonly TerrainLayerNode[] {
    return this.built?.layers ?? [];
  }

  getLayers(): TerrainPaintLayer[] {
    return this.layers.map(copyLayer);
  }

  layerFor(url: string, repeat?: number): number {
    const existing = this.layers.findIndex((l) => l.url === url);
    if (existing >= 0) return existing;
    if (this.layers.length >= TERRAIN_SPLAT_LAYERS) return -1;
    const index = this.layers.length;
    const { width, depth } = this.host;
    this.layers.push({ url, repeat: repeat ?? Math.max(1, Math.round(Math.max(width, depth) / UNITS_PER_REPEAT)) });
    this.ensurePaint();
    this.loadLayerTextures(index);
    return index;
  }

  setLayerRepeat(index: number, repeat: number): void {
    const layer = this.layers[index];
    if (!layer) return;
    layer.repeat = Math.max(MIN_REPEAT, repeat);
    this.syncUniforms();
  }

  paint(localX: number, localZ: number, radius: number, amount: number, layer: number): boolean {
    if (radius <= 0 || amount === 0 || layer < 0 || layer >= this.layers.length) return false;
    this.ensurePaint();
    const data = this.splatData!;
    const size = this.splatSize;
    const { width, depth } = this.host;
    const r2 = radius * radius;
    // Faixa de texels que o círculo cobre (texel k ↔ local ((k/(size-1))-0.5)*width).
    const toLocalX = (i: number): number => (i / (size - 1) - 0.5) * width;
    const toLocalZ = (j: number): number => (j / (size - 1) - 0.5) * depth;
    const i0 = Math.max(0, Math.floor(((localX - radius) / width + 0.5) * (size - 1)));
    const i1 = Math.min(size - 1, Math.ceil(((localX + radius) / width + 0.5) * (size - 1)));
    const j0 = Math.max(0, Math.floor(((localZ - radius) / depth + 0.5) * (size - 1)));
    const j1 = Math.min(size - 1, Math.ceil(((localZ + radius) / depth + 0.5) * (size - 1)));
    let changed = false;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = toLocalX(i) - localX;
        const dz = toLocalZ(j) - localZ;
        const d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        const tdist = 1 - Math.sqrt(d2) / radius;
        const w = tdist * tdist * (3 - 2 * tdist); // smoothstep (igual ao sculpt)
        const base = (j * size + i) * RGBA;
        const cur = data[base + layer]!;
        const next = Math.max(0, Math.min(BYTE_MAX, Math.round(cur + amount * BYTE_MAX * w)));
        if (next === cur) continue;
        data[base + layer] = next;
        // Soma > 255 = camadas disputando o texel: reduz as OUTRAS proporcionalmente
        // (pintar por cima substitui; onde nada foi pintado a cor base aparece).
        let others = 0;
        for (let c = 0; c < RGBA; c++) if (c !== layer) others += data[base + c]!;
        if (next + others > BYTE_MAX && others > 0) {
          const scale = (BYTE_MAX - next) / others;
          for (let c = 0; c < RGBA; c++) if (c !== layer) data[base + c] = Math.floor(data[base + c]! * scale);
        }
        changed = true;
      }
    }
    if (changed && this.splatTexture) this.splatTexture.needsUpdate = true;
    return changed;
  }

  getPaint(): TerrainPaintData | null {
    if (!this.splatData || this.layers.length === 0) return null;
    const out: TerrainPaintData = { layers: this.getLayers(), size: this.splatSize, splat: bytesToBase64(this.splatData) };
    if (this.anisotropy !== undefined) out.anisotropy = this.anisotropy;
    if (this.antiTile) out.antiTile = true;
    return out;
  }

  setPaint(data: TerrainPaintInput): void {
    if (!data.layers.length || data.splat.length === 0) return;
    if (!this.splatTexture) {
      this.splatSize = data.size;
      this.ensurePaint();
    } else if (this.splatSize !== data.size) {
      // Recria o splatmap no tamanho salvo e troca no nó (sem reconstruir o material).
      this.splatSize = data.size;
      this.splatTexture.dispose();
      this.splatTexture = this.createSplatTexture();
      this.built!.splat.value = this.splatTexture;
      this.markMaterial(); // o renderer nativo relê as texturas pela versão
    }
    this.layers.length = 0;
    for (const l of data.layers.slice(0, TERRAIN_SPLAT_LAYERS)) this.layers.push(copyLayer(l));
    this.anisotropy = data.anisotropy;
    this.antiTile = data.antiTile === true;
    const bytes = typeof data.splat === 'string' ? base64ToBytes(data.splat) : data.splat;
    this.splatData!.set(bytes.subarray(0, this.splatData!.length));
    this.splatTexture!.needsUpdate = true;
    this.syncMaterial();
    for (let i = 0; i < this.layers.length; i++) this.loadLayerTextures(i);
  }

  /** Cria o `DataTexture` RGBA de pesos (`splatSize²`) apontando pro `splatData`. */
  private createSplatTexture(): DataTexture {
    const size = this.splatSize;
    this.splatData = new Uint8Array(size * size * RGBA);
    const tex = new DataTexture(this.splatData, size, size, RGBAFormat, UnsignedByteType);
    tex.magFilter = LinearFilter;
    tex.minFilter = LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  /**
   * Liga a infra de pintura uma única vez: cria o splatmap e troca o material por
   * um `MeshStandardNodeMaterial` cujo `colorNode` faz o blend das camadas (TSL).
   * ⚠️ O engine renderiza com **WebGPURenderer** (node-based) — `onBeforeCompile`
   * é silenciosamente ignorado nesse pipeline; o blend TEM que ser via nós. A
   * iluminação/sombra do material padrão continua valendo (só a cor é substituída).
   */
  private ensurePaint(): void {
    if (this.splatTexture) return;
    this.splatTexture = this.createSplatTexture();
    this.rebuildMaterial(paintOptions(this.layers, this.antiTile));
  }

  /** Remonta o material quando as opções pedidas mudaram (SPEC-0780); igual = nada muda. */
  private syncMaterial(): void {
    const options = paintOptions(this.layers, this.antiTile);
    if (this.built && sameOptions(this.built.options, options)) {
      this.syncUniforms();
      return;
    }
    this.rebuildMaterial(options);
  }

  /** O mesmo material no Studio (TSL) e no export (modelo nativo terrainSplat, SPEC-0662). */
  private rebuildMaterial(options: TerrainSplatOptions): void {
    const old = this.host.mesh.material as MeshStandardMaterial;
    this.built = buildTerrainSplatMaterial(this.splatTexture!, options);
    const { material } = this.built;
    material.color.copy(old.color);
    material.roughness = old.roughness;
    material.metalness = old.metalness;
    this.host.mesh.material = material;
    old.dispose();
    this.syncUniforms();
  }

  /** Carrega as texturas (cor, normal, ARM) da camada `index` e as põe nos nós (browser; no-op sem DOM). */
  private loadLayerTextures(index: number): void {
    const layer = this.layers[index];
    if (!layer || !this.built) return;
    this.syncUniforms();
    if (typeof document === 'undefined') return; // testes/SSR: sem ImageLoader
    this.loadInto(index, 'url', this.built.layers);
    if (usesNormalRough(layer)) {
      this.loadInto(index, 'normalRough', this.built.normalRoughs); // normal e arm desta camada ficam neutros
      return;
    }
    if (layer.normal !== undefined) this.loadInto(index, 'normal', this.built.normals);
    if (layer.arm !== undefined) this.loadInto(index, 'arm', this.built.arms);
  }

  /** Uma textura da camada (compartilhada por URL, SPEC-0652) no nó dela. */
  private loadInto(index: number, field: LayerField, nodes: readonly TerrainLayerNode[]): void {
    const url = this.layers[index]?.[field];
    const node = nodes[index];
    if (url === undefined || !node) return;
    void terrainLayerTexture(url, { kind: FIELD_KIND[field], anisotropy: this.anisotropy })
      .then((texture) => this.setLayerTexture(index, field, node, url, texture))
      .catch((e: unknown) => debug('terrain', 'textura da camada falhou:', url, e));
  }

  /** Põe no nó a textura que chegou, se a camada ainda for a mesma. */
  private setLayerTexture(index: number, field: LayerField, node: TerrainLayerNode, url: string, texture: Texture): void {
    // a camada trocou (ou o material foi refeito) antes da carga chegar: a textura velha não entra
    const nodes = { url: this.built?.layers, normal: this.built?.normals, arm: this.built?.arms, normalRough: this.built?.normalRoughs }[field];
    if (this.layers[index]?.[field] !== url || nodes?.[index] !== node) return;
    if (node.value === texture) return;
    node.value = texture;
    // o renderer nativo relê as texturas pela versão do material (SPEC-0662); só quando a camada muda
    this.markMaterial();
  }

  private markMaterial(): void {
    (this.host.mesh.material as MeshStandardMaterial).needsUpdate = true;
  }

  /** Espelha `repeat` e `roughness` das camadas nos uniforms (ao vivo, sem rebuild). */
  private syncUniforms(): void {
    const built = this.built;
    if (!built) return;
    for (let i = 0; i < built.repeats.length; i++) built.repeats[i]!.value = this.layers[i]?.repeat ?? 1;
    for (let i = 0; i < built.roughness.length; i++) built.roughness[i]!.value = this.layers[i]?.roughness ?? 1;
  }
}

/** Bytes → base64 (Node usa Buffer; browser, btoa em blocos pra não estourar a pilha). */
function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

/** Base64 → bytes (inverso de {@link bytesToBase64}). */
function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
