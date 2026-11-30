/**
 * Modelo placeholder da vegetação (SPEC-0077), separado da `Vegetation.ts` para ela caber no limite de linhas; a
 * `Vegetation.ts` o reexporta (a API pública não muda).
 */
import { Object3D, Group, Mesh, CylinderGeometry, ConeGeometry, PlaneGeometry, MeshStandardMaterial, DoubleSide, Color } from 'three';

/**
 * Modelo **placeholder** procedural de vegetação (até ter `.glb` reais). `tree` = tronco
 * (cilindro marrom) + copa (cone verde); `grass` = dois quads cruzados verdes. Centrado
 * na base (Y=0 no chão) pra assentar no terreno. Troque por um `.glb` quando tiver arte.
 */
export function makePlaceholderVegetation(kind: 'tree' | 'grass' = 'tree'): Object3D {
  const root = new Group();
  if (kind === 'grass') {
    const mat = new MeshStandardMaterial({ color: new Color(0x5a8f3c), side: DoubleSide, roughness: 1, metalness: 0 });
    const geo = new PlaneGeometry(0.8, 0.8);
    for (let k = 0; k < 2; k++) {
      const blade = new Mesh(geo, mat);
      blade.position.y = 0.4;
      blade.rotation.y = (k * Math.PI) / 2;
      root.add(blade);
    }
    return root;
  }
  // Árvore: tronco + copa.
  const trunk = new Mesh(
    new CylinderGeometry(0.18, 0.26, 2, 8),
    new MeshStandardMaterial({ color: new Color(0x6b4a2b), roughness: 1, metalness: 0 }),
  );
  trunk.position.y = 1;
  trunk.castShadow = true;
  const crown = new Mesh(
    new ConeGeometry(1.3, 3, 9),
    new MeshStandardMaterial({ color: new Color(0x3f7d3a), roughness: 1, metalness: 0 }),
  );
  crown.position.y = 3.2;
  crown.castShadow = true;
  root.add(trunk, crown);
  return root;
}
