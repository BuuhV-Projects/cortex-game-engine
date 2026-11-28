/**
 * O terreno como grade de alturas no Rapier (SPEC-0759, ADR-0760): um nó de `Terrain` sem giro vira um
 * `HeightField` do parry com a mesma diagonal do `gridIndex` (b–c: (x1, z0)–(x0, z1), a padrão do parry), em vez do
 * trimesh com vértices, índice e BVH. O que não é grade segue trimesh.
 */
import type { BufferAttribute, InterleavedBufferAttribute, Mesh, Object3D } from 'three';

/** Grade pronta para o `ColliderDesc.heightfield(rows, cols, heights, scale)` do rapier3d-compat. */
export interface TerrainHeightfieldGrid {
  /** Células em Z (linhas da matriz do parry). */
  rows: number;
  /** Células em X (colunas da matriz do parry). */
  cols: number;
  /** `(rows+1)·(cols+1)` alturas em column-major: `heights[j + i·(rows+1)]` é o vértice (i em X, j em Z). */
  heights: Float32Array;
  /** Escala do parry: largura em X, multiplicador da altura e profundidade em Z. */
  scale: { x: number; y: number; z: number };
  /** Centro da grade em mundo (a translação do nó). */
  translation: { x: number; y: number; z: number };
}

/** O que a grade lê do controlador em `userData.cortexTerrain` (o `Terrain`). */
interface TerrainShape {
  readonly resolution: number;
  readonly width: number;
  readonly depth: number;
}

/** Índices da `matrixWorld` (coluna-maior): diagonal da escala, termos de giro e translação. */
const SX = 0;
const SY = 5;
const SZ = 10;
const ROTATION_TERMS = [1, 2, 4, 6, 8, 9] as const;
const TX = 12;
const TY = 13;
const TZ = 14;
const XYZ = 3;
const Y = 1;

function terrainShape(o: Object3D): TerrainShape | null {
  const t = o.userData['cortexTerrain'] as Partial<TerrainShape> | undefined;
  if (!t || typeof t.resolution !== 'number' || typeof t.width !== 'number' || typeof t.depth !== 'number') return null;
  return t as TerrainShape;
}

/**
 * A grade do nó de `Terrain` `mesh` (com a `matrixWorld` em dia), ou `null` quando ela não reproduz o trimesh: nó que
 * não é terreno, com giro, escala não positiva, morph ou o atributo `position` fora de `(res+1)²` vértices. As alturas
 * são o Y do atributo (a altura efetiva, com o corte das estradas).
 */
export function terrainHeightfield(mesh: Mesh): TerrainHeightfieldGrid | null {
  const shape = terrainShape(mesh);
  if (!shape || !mesh.geometry) return null;
  const e = mesh.matrixWorld.elements;
  for (const k of ROTATION_TERMS) if (e[k] !== 0) return null;
  const sx = e[SX]!;
  const sy = e[SY]!;
  const sz = e[SZ]!;
  if (!(sx > 0 && sy > 0 && sz > 0)) return null;
  const pos = mesh.geometry.attributes['position'] as BufferAttribute | InterleavedBufferAttribute | undefined;
  if (!pos || (mesh.geometry.morphAttributes['position']?.length ?? 0) > 0) return null;
  const res = shape.resolution;
  const n = res + 1;
  if (pos.count !== n * n || pos.itemSize < XYZ) return null;
  const heights = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) heights[j + i * n] = pos.getComponent(j * n + i, Y);
  }
  return {
    rows: res,
    cols: res,
    heights,
    scale: { x: shape.width * sx, y: sy, z: shape.depth * sz },
    translation: { x: e[TX]!, y: e[TY]!, z: e[TZ]! },
  };
}
