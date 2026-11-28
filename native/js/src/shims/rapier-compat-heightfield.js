// Grade de alturas como trimesh (SPEC-0759): o caminho do host anterior a ela, que
// nao tem o __rapierNative.colliderHeightfield. Monta a mesma superficie do HeightField
// do parry (linha em Z, coluna em X, centrada na origem do corpo, diagonal p10-p01) para
// o colliderTrimesh -- custa a memoria do trimesh de antes, mas o chao continua.

const XYZ = 3;
const CENTER = 0.5;

/**
 * Vertices e indice do trimesh que reproduz a grade `hf` ({ nrows, ncols, heights, scale })
 * no espaco do corpo. `heights[r + c*(nrows+1)]` e a altura da linha r (Z) e coluna c (X).
 */
export function heightfieldTrimesh(hf) {
  const rows = hf.nrows;
  const cols = hf.ncols;
  const nr = rows + 1;
  const nc = cols + 1;
  const vertices = new Float32Array(nr * nc * XYZ);
  for (let c = 0; c < nc; c++) {
    for (let r = 0; r < nr; r++) {
      const k = (r + c * nr) * XYZ;
      vertices[k] = (c / cols - CENTER) * hf.scale.x;
      vertices[k + 1] = hf.heights[r + c * nr] * hf.scale.y;
      vertices[k + 2] = (r / rows - CENTER) * hf.scale.z;
    }
  }
  const TRIS_PER_CELL = 2;
  const indices = new Uint32Array(rows * cols * TRIS_PER_CELL * XYZ);
  let t = 0;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const p00 = r + c * nr; // (x0, z0)
      const p01 = r + (c + 1) * nr; // (x1, z0)
      const p10 = r + 1 + c * nr; // (x0, z1)
      const p11 = r + 1 + (c + 1) * nr; // (x1, z1)
      // a diagonal liga p10 a p01, como o parry sem ZIGZAG_SUBDIVISION; normal para +Y
      indices[t++] = p00; indices[t++] = p10; indices[t++] = p01;
      indices[t++] = p01; indices[t++] = p10; indices[t++] = p11;
    }
  }
  return { vertices: vertices, indices: indices };
}
