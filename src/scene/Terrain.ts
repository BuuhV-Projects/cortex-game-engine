import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Color,
  type ColorRepresentation,
} from 'three';
import { gridBoundingSphere, gridIndex, gridNormals } from './terrainGrid.js';
import { TerrainPaint } from './terrainPaint.js';
import { TERRAIN_SPLAT_LAYERS } from './terrainSplatMaterial.js';

/** Opções de {@link Terrain}. */
export interface TerrainOptions {
  /** Largura × profundidade em unidades de mundo (XZ). Número = quadrado. Default `50`. */
  size?: number | [number, number];
  /**
   * Segmentos por lado (resolução da grade) — `(resolution+1)²` vértices. Mais =
   * detalhe mais fino, heightmap maior. Default `64`.
   */
  resolution?: number;
  /** Heightmap inicial (row-major, `(res+1)²` alturas) — restaura a autoria; aceita array tipado (SPEC-0728). */
  heights?: ArrayLike<number>;
  /** Cor base do material. Default verde-grama. */
  color?: ColorRepresentation;
}

/** Uma camada de textura pintável do terreno (splat). */
export interface TerrainPaintLayer {
  /** Caminho da textura (relativo ao projeto, ex. `assets/textures/grama.png`). */
  url: string;
  /** Quantas vezes a textura repete ao longo do terreno inteiro (tiling). */
  repeat: number;
  /**
   * Normal map da camada (OpenGL, Y+, linear; SPEC-0780), no mesmo tiling da cor. Ausente = sem normal. O blend
   * entre camadas é a média ponderada pelo splat, depois normalizada.
   */
  normal?: string;
  /** ARM da camada (linear; SPEC-0780): G = rugosidade, B = metalicidade; R é ignorado (sem `aoMap`). */
  arm?: string;
  /**
   * Normal + rugosidade numa textura só (linear; SPEC-0780): R,G = normal XY (OpenGL, [0,1]→[-1,1]), Z reconstruído
   * no shader (`sqrt(max(0, 1 - x² - y²))`), B = rugosidade (× `roughness`). Cabe no orçamento de texturas do host
   * nativo com 4 camadas. **Precedência:** a camada com `normalRough` ignora `normal` e `arm`.
   */
  normalRough?: string;
  /** Rugosidade da camada (SPEC-0780): sem textura, a rugosidade; com `arm`/`normalRough`, multiplica o G/B. Padrão 1. */
  roughness?: number;
}

/**
 * Pintura a aplicar com {@link Terrain.setPaint}: a {@link TerrainPaintData} com o splatmap em base64 ou nos bytes
 * RGBA crus (`size*size*4`), que entram sem base64 (dado assado, SPEC-0728).
 */
export type TerrainPaintInput = Omit<TerrainPaintData, 'splat'> & { splat: string | Uint8Array };

/** Pintura do terreno serializável (camadas + splatmap) — persistência do editor. */
export interface TerrainPaintData {
  /** Camadas em uso (1–4; o índice é o canal RGBA do splatmap). */
  layers: TerrainPaintLayer[];
  /** Lado do splatmap (quadrado, `size×size` texels). */
  size: number;
  /** Pesos RGBA do splatmap (`size*size*4` bytes) em base64. */
  splat: string;
  /** Anisotropia das texturas de camada deste terreno (SPEC-0780). Ausente = sem anisotropia. */
  anisotropy?: number;
  /**
   * Anti-ladrilho (SPEC-0780): segunda amostra de cada camada em escala 0,23× com deslocamento, misturada por um
   * ruído de baixa frequência (cor, normal e ARM). Ausente/`false` = desligado.
   */
  antiTile?: boolean;
}

/** Máximo de camadas pintáveis (1 canal RGBA do splatmap por camada). */
export const TERRAIN_MAX_LAYERS = TERRAIN_SPLAT_LAYERS;

/**
 * **Terreno** estilo Unity: um plano horizontal (no chão, XZ) subdividido numa
 * grade, com um **heightmap** que você **esculpe** ({@link Terrain.sculpt}) —
 * levanta/abaixa a altura (Y) dos vértices com um pincel de falloff suave. Pensado
 * pra jogos top-down/3D (combine com a câmera top-down). O heightmap é serializável
 * ({@link Terrain.getHeights}) — o editor persiste e o {@link buildScene} restaura.
 *
 * O mesh fica em `terrain.mesh` (centrado na origem local; posicione o objeto). O
 * controlador é guardado em `mesh.userData.cortexTerrain` pra o editor esculpir.
 *
 * @example
 * const terrain = new Terrain({ size: 60, resolution: 96 })
 * scene.add(terrain.mesh)
 * terrain.sculpt(0, 0, 8, 2) // levanta um morro de raio 8 no centro
 */
export class Terrain {
  /** O mesh do terreno (adicione à cena). */
  readonly mesh: Mesh;
  /** Segmentos por lado (grade `(resolution+1)²`). */
  readonly resolution: number;
  /** Largura (X) em unidades de mundo. */
  readonly width: number;
  /** Profundidade (Z) em unidades de mundo. */
  readonly depth: number;

  private readonly heights: Float32Array;
  /**
   * Delta de corte e aterro das estradas (SPEC-0631 §3) — **não destrutivo**: malha,
   * colisão e {@link Terrain.heightAt} usam `heights + roadDelta`; {@link Terrain.getHeights}
   * devolve só a base (o corte é recalculado a cada build, nunca salvo).
   */
  private roadDelta: Float32Array | null = null;
  private readonly geometry: BufferGeometry;

  /** Pintura de textura (splat), criada sob demanda no primeiro paint/setPaint (`terrainPaint.ts`). */
  private readonly painter: TerrainPaint;

  constructor(options: TerrainOptions = {}) {
    const size = options.size ?? 50;
    this.width = Array.isArray(size) ? size[0] : size;
    this.depth = Array.isArray(size) ? size[1] : size;
    this.resolution = Math.max(1, Math.floor(options.resolution ?? 64));
    const n = this.resolution + 1;

    this.heights = new Float32Array(n * n);
    if (options.heights) copyHeights(this.heights, options.heights);

    const positions = new Float32Array(n * n * 3);
    const uvs = new Float32Array(n * n * 2);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const idx = j * n + i;
        positions[idx * 3] = (i / this.resolution - 0.5) * this.width;
        positions[idx * 3 + 1] = this.heights[idx]!;
        positions[idx * 3 + 2] = (j / this.resolution - 0.5) * this.depth;
        uvs[idx * 2] = i / this.resolution;
        uvs[idx * 2 + 1] = j / this.resolution;
      }
    }
    // índice, normais e esfera em arrays planos, iguais bit a bit aos do three (SPEC-0729 §2)
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geo.setAttribute('normal', new BufferAttribute(new Float32Array(positions.length), 3));
    geo.setIndex(new BufferAttribute(gridIndex(this.resolution), 1));
    // grade de alturas: o raycast nativo guarda só os Y, sem índice nem BVH (SPEC-0759)
    geo.userData['cortexHeightGrid'] = this.resolution;
    this.geometry = geo;
    this.refreshShading();

    const material = new MeshStandardMaterial({
      color: options.color !== undefined ? new Color(options.color) : new Color(0x6ab04c),
      roughness: 1,
      metalness: 0,
    });
    this.mesh = new Mesh(geo, material);
    this.mesh.receiveShadow = true;
    (this.mesh.userData as Record<string, unknown>)['cortexTerrain'] = this;
    this.painter = new TerrainPaint(this);
  }

  /** Altura X/Z (local) de um vértice da grade — usado internamente e em testes. */
  private vertexXZ(i: number, j: number): [number, number] {
    return [(i / this.resolution - 0.5) * this.width, (j / this.resolution - 0.5) * this.depth];
  }

  /** Altura **efetiva** de um vértice = base autorada + delta das estradas. */
  private effectiveY(idx: number): number {
    return this.heights[idx]! + (this.roadDelta ? this.roadDelta[idx]! : 0);
  }

  /** Reescreve TODO o Y do mesh com a altura efetiva (base+delta) + normais/bounds. */
  private applyHeights(): void {
    const pos = this.geometry.getAttribute('position') as Float32BufferAttribute;
    const array = pos.array as Float32Array;
    for (let k = 0, o = 1; k < this.heights.length; k++, o += 3) array[o] = this.effectiveY(k);
    pos.needsUpdate = true;
    this.refreshShading();
  }

  /** Normais (no atributo existente, `needsUpdate` como o three) e esfera envolvente a partir das posições. */
  private refreshShading(): void {
    const geo = this.geometry;
    const positions = geo.getAttribute('position').array as Float32Array;
    const normal = geo.getAttribute('normal') as BufferAttribute;
    gridNormals(positions, geo.index!.array, normal.array as Float32Array);
    normal.needsUpdate = true;
    geo.boundingSphere = gridBoundingSphere(positions, geo.boundingSphere ?? undefined);
  }

  /**
   * **Molda o terreno às estradas** (SPEC-0631 §3): aplica `delta` (mesmo tamanho do
   * heightmap) por cima da base; `null` remove. A base e a serialização não mudam. O
   * {@link buildScene} e o editor chamam isto via `moldTerrainToRoads`.
   */
  setRoadMolding(delta: Float32Array | null): void {
    const next = delta && delta.length === this.heights.length ? delta : null;
    if (!next && !this.roadDelta) return;
    this.roadDelta = next;
    this.applyHeights();
  }

  /**
   * Altura (Y local) da **base** autorada num ponto, sem o corte das estradas — o greide
   * das estradas parte daqui (não realimenta o próprio corte). `null` fora da área.
   */
  baseHeightAt(localX: number, localZ: number): number | null {
    return this.sampleHeight(localX, localZ, (idx) => this.heights[idx]!);
  }

  /**
   * **Esculpe** o terreno: soma `delta` à altura num círculo de `radius` (em
   * coordenadas LOCAIS do terreno, no plano XZ centrado), com **falloff suave**
   * (cheio no centro → 0 na borda). `delta > 0` levanta, `< 0` abaixa. Recalcula
   * normais (iluminação acompanha). Retorna `true` se algum vértice mudou.
   */
  sculpt(localX: number, localZ: number, radius: number, delta: number): boolean {
    if (radius <= 0 || delta === 0) return false;
    const n = this.resolution + 1;
    const pos = this.geometry.getAttribute('position') as Float32BufferAttribute;
    const r2 = radius * radius;
    let changed = false;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [vx, vz] = this.vertexXZ(i, j);
        const dx = vx - localX;
        const dz = vz - localZ;
        const d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        const tdist = 1 - Math.sqrt(d2) / radius; // 1 centro → 0 borda
        const w = tdist * tdist * (3 - 2 * tdist); // smoothstep
        const idx = j * n + i;
        this.heights[idx]! += delta * w;
        pos.setY(idx, this.effectiveY(idx)); // mesh = base (recém-esculpida) + delta da estrada
        changed = true;
      }
    }
    if (changed) {
      pos.needsUpdate = true;
      this.refreshShading();
    }
    return changed;
  }

  /**
   * Altura (Y **local**) do terreno num ponto `(localX, localZ)` por **interpolação
   * bilinear** do heightmap — pra colisão/ground (o player fica em cima). Inclui o
   * delta de moldagem da estrada (o player anda sobre o terreno moldado). Retorna
   * `null` se o ponto está **fora** da área do terreno. Coords locais (centradas);
   * use `mesh.worldToLocal` antes pra partir de um ponto de mundo.
   */
  heightAt(localX: number, localZ: number): number | null {
    return this.sampleHeight(localX, localZ, (idx) => this.effectiveY(idx));
  }

  /** Interpolação bilinear de `y(idx)` na grade; `null` fora da área. */
  private sampleHeight(localX: number, localZ: number, y: (idx: number) => number): number | null {
    const hw = this.width / 2;
    const hd = this.depth / 2;
    if (localX < -hw || localX > hw || localZ < -hd || localZ > hd) return null;
    const n = this.resolution + 1;
    const gx = (localX / this.width + 0.5) * this.resolution; // 0..resolution
    const gz = (localZ / this.depth + 0.5) * this.resolution;
    const i0 = Math.min(Math.floor(gx), this.resolution - 1);
    const j0 = Math.min(Math.floor(gz), this.resolution - 1);
    const fx = gx - i0;
    const fz = gz - j0;
    const h00 = y(j0 * n + i0);
    const h10 = y(j0 * n + i0 + 1);
    const h01 = y((j0 + 1) * n + i0);
    const h11 = y((j0 + 1) * n + i0 + 1);
    return (h00 * (1 - fx) + h10 * fx) * (1 - fz) + (h01 * (1 - fx) + h11 * fx) * fz;
  }

  /** Heightmap atual (row-major, `(res+1)²`) — serializável pra persistência. */
  getHeights(): number[] {
    return Array.from(this.heights);
  }

  /** Substitui o heightmap **base** inteiro (ex.: restaurar autoria salva) e atualiza
   * o mesh (mantendo o delta de moldagem da estrada por cima, se houver). */
  setHeights(heights: ArrayLike<number>): void {
    copyHeights(this.heights, heights);
    this.applyHeights(); // base + delta da estrada
  }

  // ── Pintura de textura (splat) ────────────────────────────────────────────────

  /** Camadas de textura em uso (cópia; índice = canal RGBA do splatmap). */
  getLayers(): TerrainPaintLayer[] {
    return this.painter.getLayers();
  }

  /**
   * Índice da camada da textura `url` — reusa se já existe, senão **aloca** a
   * próxima livre (carrega a textura e liga o shader de splat). Retorna `-1` se as
   * {@link TERRAIN_MAX_LAYERS} camadas já estão ocupadas por outras texturas.
   */
  layerFor(url: string, repeat?: number): number {
    return this.painter.layerFor(url, repeat);
  }

  /** Ajusta o tiling (repetições ao longo do terreno) de uma camada. */
  setLayerRepeat(index: number, repeat: number): void {
    this.painter.setLayerRepeat(index, repeat);
  }

  /**
   * **Pinta** textura no terreno: soma `amount` (0..1 por pincelada; negativo
   * apaga) ao peso da camada `layer` num círculo de `radius` (coords LOCAIS, como
   * {@link Terrain.sculpt}), com o mesmo falloff smoothstep. Pesos das outras
   * camadas são reduzidos quando a soma estoura (a base aparece onde nada foi
   * pintado). Retorna `true` se algum texel mudou.
   */
  paint(localX: number, localZ: number, radius: number, amount: number, layer: number): boolean {
    return this.painter.paint(localX, localZ, radius, amount, layer);
  }

  /** Pintura atual (camadas + splatmap em base64) — serializável, ou `null` se nunca pintou. */
  getPaint(): TerrainPaintData | null {
    return this.painter.getPaint();
  }

  /**
   * Restaura uma pintura salva ({@link Terrain.getPaint}): camadas + splatmap, em base64 ou nos bytes RGBA crus
   * (copiados; o que passar de `size*size*4` é ignorado). Os campos opcionais da SPEC-0780 (`normal`, `arm`,
   * `roughness` na camada; `anisotropy`, `antiTile` na pintura) remontam o material só quando mudam.
   */
  setPaint(data: TerrainPaintInput): void {
    this.painter.setPaint(data);
  }
}

/**
 * Copia até `dst.length` alturas de `src` (array ou array tipado) sem criar array intermediário; se vier menos, o
 * resto de `dst` fica como estava.
 */
function copyHeights(dst: Float32Array, src: ArrayLike<number>): void {
  if (src.length <= dst.length) dst.set(src);
  else if (ArrayBuffer.isView(src)) dst.set((src as Float32Array | Float64Array).subarray(0, dst.length));
  else dst.set(Array.prototype.slice.call(src, 0, dst.length) as number[]);
}
