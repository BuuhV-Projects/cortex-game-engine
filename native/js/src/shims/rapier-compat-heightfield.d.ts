/** Tipos do `rapier-compat-heightfield.js` (SPEC-0759): a grade de alturas como trimesh, para o host sem ela. */
export interface HeightfieldDesc {
  nrows: number;
  ncols: number;
  heights: Float32Array;
  scale: { x: number; y: number; z: number };
}

export declare function heightfieldTrimesh(hf: HeightfieldDesc): { vertices: Float32Array; indices: Uint32Array };
