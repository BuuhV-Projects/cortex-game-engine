/**
 * SPEC-0786 — environment dobrado no hemisfério (opt-in): sem a dobra a cena segue recusada; com
 * ela o bloco soma ao hemisfério (criando um se faltar) e o `standard` ganha `envSpecular`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { createHash } from 'node:crypto';
import { BoxGeometry, Color, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Texture } from 'three';
import { LIGHTS_LAYOUT as L, LightsBlock, environmentFoldActive, lightsRefusal } from '../../../src/render/native/frame/lights.js';
import { classifyDrawable, type Classification } from '../../../src/render/native/RendererClassifier.js';
import { standardModel, standardWgsl } from '../../../src/render/native/models/standard.js';
import { NATIVE_ENVIRONMENT_KEY } from '../../../src/scene/NativeEnvironmentFold.js';

/** sha256 do WGSL `standard+fog` de antes (o mesmo do standardPbrTuning.test.ts). */
const FOG_WGSL_BEFORE = '7f4e59ab543d5b0f51bba140c67391d1e2f77399bf80489235117d303dea4140';
const ENVIRONMENT_INTENSITY = 0.5;

function update(scene: Scene): Float32Array {
  const block = new LightsBlock({ createBuffer: (d: unknown) => d, queue: { writeBuffer: () => undefined } });
  scene.updateMatrixWorld();
  block.update(scene, new PerspectiveCamera());
  return block.data;
}

function folded(): Scene {
  const scene = new Scene();
  scene.environment = new Texture();
  scene.environment.userData[NATIVE_ENVIRONMENT_KEY] = { sky: [2, 4, 6], ground: [1, 1, 1] };
  scene.environmentIntensity = ENVIRONMENT_INTENSITY;
  return scene;
}

afterEach(() => update(new Scene()));

describe('environment dobrado no bloco de luzes (SPEC-0786)', () => {
  it('sem a dobra recusa como antes; com ela liga um hemisfério para cima e não recusa', () => {
    const plain = new Scene();
    plain.environment = new Texture();
    update(plain);
    expect(lightsRefusal()).toBe('lights:environment');
    expect(environmentFoldActive()).toBe(false);

    const d = update(folded());
    expect(lightsRefusal()).toBeNull();
    expect(environmentFoldActive()).toBe(true);
    expect(new Uint32Array(d.buffer)[L.hemiCount]).toBe(1);
    expect([...d.slice(L.hemiDirection, L.hemiDirection + 3)]).toEqual([0, 1, 0]);
    expect([...d.slice(L.hemiSky, L.hemiSky + 3)]).toEqual([1, 2, 3]);
    expect([...d.slice(L.hemiGround, L.hemiGround + 3)]).toEqual([0.5, 0.5, 0.5]);
  });

  it('soma ao hemisfério da cena', () => {
    const scene = folded();
    scene.add(new HemisphereLight(new Color(1, 1, 1), new Color(0, 0, 0), 1));
    const d = update(scene);
    expect(d[L.hemiSky]).toBeCloseTo(2);
    expect(d[L.hemiGround]).toBeCloseTo(0.5);
  });

  it('o standard só ganha envSpecular com a dobra ativa; sem ela o WGSL é o de antes', () => {
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    const c = classifyDrawable(mesh, mesh.material) as Classification & { kind: 'covered' };
    update(new Scene());
    expect(standardModel.variant(c, mesh, mesh.material)).not.toContain('envSpecular');
    expect(createHash('sha256').update(standardWgsl(['fog'])).digest('hex')).toBe(FOG_WGSL_BEFORE);
    update(folded());
    const variant = standardModel.variant(c, mesh, mesh.material)!;
    expect(variant).toContain('envSpecular');
    expect(standardWgsl(variant)).toContain('reflect(-viewDirection, normal)');
  });
});
