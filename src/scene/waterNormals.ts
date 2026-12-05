/**
 * Normal suavizada da lâmina d'água (SPEC-0818): a malha do nó `mesh` sai com uma normal por face, e a espuma pela
 * inclinação mudava de um triângulo para o vizinho (os dois de um quadrado da cachoeira inclinam diferente quando a borda
 * afunda no barranco), numa diagonal reta. Aqui cada vértice recebe a média das normais (pesadas pela área) de todas as
 * faces que tocam a mesma posição, sem mudar a topologia nem os outros atributos.
 */
import { BufferAttribute, Vector3, type BufferGeometry } from 'three';

/** Posição na chave em décimos de milímetro: vértices repetidos por face caem na mesma chave. */
const KEY_SCALE = 1e4;
/** Soma de normais abaixo disto (ao quadrado) conta como zero. */
const MIN_LENGTH_SQ = 1e-12;
/** Inteiro arredondado: `String(-0)` é "0", então −0,00001 e 0 caem na mesma chave (com `toFixed`, "-0.0000"). */
const key = (x: number, y: number, z: number): string =>
  `${Math.round(x * KEY_SCALE)},${Math.round(y * KEY_SCALE)},${Math.round(z * KEY_SCALE)}`;

/**
 * Troca o atributo `normal` pela normal suavizada por posição (espaço local da geometria).
 * @example
 * smoothWaterNormals(mesh.geometry);
 */
export function smoothWaterNormals(geometry: BufferGeometry): void {
  const position = geometry.getAttribute('position');
  if (!position) return;
  const index = geometry.getIndex();
  const count = index ? index.count : position.count;
  const at = (k: number): number => (index ? index.getX(k) : k);
  const sums = new Map<string, Vector3>();
  const keys: string[] = [];
  for (let v = 0; v < position.count; v++) keys.push(key(position.getX(v), position.getY(v), position.getZ(v)));
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  for (let k = 0; k + 2 < count; k += 3) {
    const [ia, ib, ic] = [at(k), at(k + 1), at(k + 2)];
    a.fromBufferAttribute(position, ia);
    b.fromBufferAttribute(position, ib);
    c.fromBufferAttribute(position, ic);
    // produto vetorial sem normalizar: o tamanho é o dobro da área (peso da face)
    const face = c.sub(b).cross(a.sub(b));
    for (const i of [ia, ib, ic]) {
      const sum = sums.get(keys[i]!) ?? new Vector3();
      sums.set(keys[i]!, sum.add(face));
    }
  }
  const normals = new Float32Array(position.count * 3);
  const n = new Vector3();
  for (let v = 0; v < position.count; v++) {
    const sum = sums.get(keys[v]!);
    // faces que se anulam (ou vértice sem face) somam zero: normalizar daria NaN no shader; fica deitada
    if (!sum || sum.lengthSq() < MIN_LENGTH_SQ) n.set(0, 1, 0);
    else n.copy(sum).normalize();
    normals.set([n.x, n.y, n.z], v * 3);
  }
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
}
