/**
 * Correnteza do rio (SPEC-0808 §Rio): `applyWaterFlow` grava direção do traçado e posição na seção por vértice.
 */
import { describe, it, expect } from 'vitest';
import { BufferAttribute, BufferGeometry } from 'three';
import { applyWaterFlow } from '../../src/scene/waterFlow.js';
import { WATER_FLOW_ATTRIBUTE } from '../../src/render/native/models/waterSurface.js';

/** Faixa com bordas a ±half do eixo, uma seção por ponto (como o `riverMesh` do jogo). */
function strip(points: [number, number, number, number][]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points.flatMap(([lx, lz, rx, rz]) => [lx, 0, lz, rx, 0, rz])), 3));
  return g;
}

const flowOf = (g: BufferGeometry, i: number): number[] => {
  const a = g.getAttribute(WATER_FLOW_ATTRIBUTE);
  return [a.getX(i), a.getY(i), a.getZ(i)];
};

describe('applyWaterFlow (SPEC-0808)', () => {
  it('traçado reto: direção do eixo e −1/+1 nas margens esquerda/direita', () => {
    // rio para +X; olhando rio abaixo, a direita é +Z
    const g = strip([[0, -3, 0, 3], [10, -3, 10, 3]]);
    applyWaterFlow(g, [[0, 0], [10, 0]]);
    const left = flowOf(g, 0);
    const right = flowOf(g, 1);
    expect(left[0]).toBeCloseTo(1);
    expect(left[1]).toBeCloseTo(0);
    expect(left[2]).toBeCloseTo(-1);
    expect(right[2]).toBeCloseTo(1);
  });

  it('vértice no eixo fica em 0 e a largura local vem dos vizinhos', () => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([2, 0, -4, 2, 0, 0, 2, 0, 2, 2, 0, 4]), 3));
    applyWaterFlow(g, [[0, 0], [10, 0]]);
    expect(flowOf(g, 1)[2]).toBeCloseTo(0);
    expect(flowOf(g, 2)[2]).toBeCloseTo(0.5);
    expect(flowOf(g, 0)[2]).toBeCloseTo(-1);
  });

  it('traçado em L: cada braço segue o seu sentido longe da junta', () => {
    const g = strip([[0, -2, 0, 2], [20, -2, 20, 2], [18, 20, 22, 20]]);
    applyWaterFlow(g, [[0, 0], [20, 0], [20, 20]]);
    const first = flowOf(g, 0);
    expect(first[0]).toBeCloseTo(1);
    const last = flowOf(g, 4);
    expect(last[1]).toBeCloseTo(1);
    // na junta a direção mistura os dois braços
    const joint = flowOf(g, 2);
    expect(joint[0]).toBeGreaterThan(0.3);
    expect(joint[1]).toBeGreaterThan(0.3);
  });

  it('sem traçado válido o atributo existe e fica zerado (água parada)', () => {
    const g = strip([[0, -1, 0, 1]]);
    applyWaterFlow(g, [[5, 5], [5, 5]]);
    expect(flowOf(g, 0)).toEqual([0, 0, 0]);
  });
});
