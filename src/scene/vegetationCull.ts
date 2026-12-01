/**
 * Corte por distância da vegetação (SPEC-0806, ADR-0805): a compactação das instâncias próximas da câmera, o registro
 * das vegetações com corte ligado e a leitura do campo `cull` dos nós montados pelo `buildScene`. A {@link Vegetation}
 * escreve as matrizes do que sair daqui.
 */
import type { Object3D } from 'three';

/** Corte por distância de um nó de vegetação. */
export interface VegetationCull {
  /** Distância horizontal (m) da câmera até a instância a partir da qual ela some. */
  distance: number;
  /** Faixa (m) antes da borda em que a instância encolhe de 1 a 0. @default 0 (corte seco) */
  fade?: number;
  /**
   * Raio interno (m): só desenha a partir desta distância, sem encolher. Com dois nós da mesma espécie — o modelo
   * completo com `distance: D` e um low-poly com `near: D` — a troca é seca, um LOD sem árvore crescendo.
   * @default 0
   */
  near?: number;
}

/** Quanto a câmera precisa andar (m) para a vegetação refazer o corte. */
export const VEGETATION_CULL_STEP = 0.5;
/** Números por instância no formato plano (`[x,y,z,rotY,scale]`). */
const STRIDE = 5;
const SCALE = 4;

/** Corte válido (distância > 0 e finita; `fade` e `near` entre 0 e a distância) ou `null` (desligado). */
export function sanitizeCull(cull: VegetationCull | null | undefined): Required<VegetationCull> | null {
  if (!cull || !Number.isFinite(cull.distance) || cull.distance <= 0) return null;
  const clamp = (v: number | undefined): number => (Number.isFinite(v) ? Math.min(Math.max(v ?? 0, 0), cull.distance) : 0);
  return { distance: cull.distance, fade: clamp(cull.fade), near: clamp(cull.near) };
}

/**
 * Copia para `out`, na ordem original, as instâncias de `data` entre `cull.near` e `cull.distance` (XZ) de `(x, z)`, com a
 * escala multiplicada pelo encolhimento da borda; pula as escondidas (`hidden[i] = 1`). Devolve quantas copiou.
 * `outIndex` (opcional) recebe o índice original de cada copiada: a `n`-ésima desenhada é a `outIndex[n]` de `data`.
 */
export function compactVisible(
  data: ArrayLike<number>,
  count: number,
  hidden: Uint8Array | null,
  x: number,
  z: number,
  cull: Required<VegetationCull>,
  out: Float32Array,
  outIndex: Uint32Array | null = null,
): number {
  const far2 = cull.distance * cull.distance;
  const near2 = cull.near * cull.near;
  const fadeStart = cull.distance - cull.fade;
  let n = 0;
  for (let i = 0; i < count; i++) {
    if (hidden && hidden[i]) continue;
    const b = i * STRIDE;
    const dx = data[b]! - x;
    const dz = data[b + 2]! - z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= far2 || d2 < near2) continue;
    let f = 1;
    if (cull.fade > 0) {
      const d = Math.sqrt(d2);
      if (d > fadeStart) f = (cull.distance - d) / cull.fade;
    }
    if (f <= 0) continue;
    const o = n * STRIDE;
    for (let k = 0; k < STRIDE; k++) out[o + k] = data[b + k]!;
    out[o + SCALE] = data[b + SCALE]! * f;
    if (outIndex) outIndex[n] = i;
    n++;
  }
  return n;
}

/** Quem recebe a posição da câmera (a {@link Vegetation} com corte ligado). */
export interface DistanceCulled {
  updateDistanceCull(x: number, y: number, z: number): void;
  setDistanceCull(cull: VegetationCull | null): void;
  readonly distanceCull: Readonly<VegetationCull> | null;
}

const culled = new Set<DistanceCulled>();
/** Muda quando uma vegetação nasce ou é descartada: o `VegetationCullSystem` com raiz reaplica o `cull` dos nós. */
let generation = 0;

/** Avisa que uma vegetação nasceu ou foi descartada (chamado pela {@link Vegetation}). */
export function bumpVegetationGeneration(): void {
  generation++;
}

/** Geração atual das vegetações (muda a cada criação ou descarte). */
export function vegetationGeneration(): number {
  return generation;
}

/** Entra no registro (corte ligado). */
export function registerDistanceCull(v: DistanceCulled): void {
  culled.add(v);
}

/** Sai do registro (corte desligado ou `dispose`). */
export function unregisterDistanceCull(v: DistanceCulled): void {
  culled.delete(v);
}

/** Vegetações com corte ligado agora (para testes e diagnóstico). */
export function distanceCulledCount(): number {
  return culled.size;
}

/**
 * Passa a posição da câmera a todas as vegetações com corte ligado. Custo zero sem nenhuma.
 *
 * @example
 * updateVegetationCulls(camera.getWorldPosition(tmp))
 */
export function updateVegetationCulls(position: { x: number; y: number; z: number }): void {
  for (const v of culled) v.updateDistanceCull(position.x, position.y, position.z);
}

/**
 * Desenha TODAS as instâncias das vegetações com corte ligado até a função devolvida religar o corte. Para o quadro
 * de aquecimento da tela de carregamento (`revealForWarmup`): a sub-malha cortada fica com `count = 0` longe da câmera
 * e o render a pula, então os pipelines e as texturas da mata só nasciam quando o jogador chegava perto.
 */
export function revealCulledVegetation(): () => void {
  const saved = [...culled].map((v) => [v, v.distanceCull] as const);
  for (const [v] of saved) v.setDistanceCull(null);
  return () => {
    for (const [v, cull] of saved) v.setDistanceCull(cull);
  };
}

/** O que a vegetação montada pelo `buildScene` expõe para o corte (o controlador e a definição do nó). */
interface CullTarget {
  setDistanceCull(cull: VegetationCull | null): void;
  readonly distanceCull: Readonly<VegetationCull> | null;
}

/**
 * Liga o corte das vegetações montadas pelo `buildScene` dentro de `root` cujo nó traz `cull` (o `buildScene` guarda o
 * nó em `userData.cortexNodeDef` e o controlador em `userData.cortexVegetation`). Não mexe em quem já tem o mesmo corte
 * nem em vegetação sem `cull` no nó. Devolve quantas ligou.
 *
 * @example
 * applyVegetationCulls(game.scene.getThreeScene())
 */
export function applyVegetationCulls(root: Object3D): number {
  let n = 0;
  root.traverse((o) => {
    const ud = o.userData as Record<string, unknown>;
    const veg = ud['cortexVegetation'] as CullTarget | undefined;
    const cull = (ud['cortexNodeDef'] as { cull?: VegetationCull } | undefined)?.cull;
    if (!veg || !cull) return;
    const now = veg.distanceCull;
    if (now && now.distance === cull.distance && (now.fade ?? 0) === (cull.fade ?? 0) && (now.near ?? 0) === (cull.near ?? 0)) return;
    veg.setDistanceCull(cull);
    n++;
  });
  return n;
}
