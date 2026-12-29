/**
 * Água que reflete a cena e refrata o fundo (SPEC-0812): opt-in. Sem a opção, o `waterShade` só ganha a margem
 * (`shoreFade` 0 = multiplicar por 1), o módulo nativo não lê a cópia da cena e nada pede cópia nem profundidade float.
 * Com a opção, a variante `screen`.
 */
import { describe, it, expect, vi } from 'vitest';
import { Mesh, PlaneGeometry, type Material } from 'three';
import { WATER_ROWS, WATER_SHADE_WGSL } from '../../src/render/native/models/waterSurfaceWgsl.js';
import { waterShadeScreenWgsl, waterScreenWgsl } from '../../src/render/native/models/waterScreenWgsl.js';
import { parseSceneDefinition } from '../../src/scene/SceneDefinition.js';

const SCREEN_ROW = WATER_ROWS.indexOf('screen');

/** Módulos frescos: o pedido de cópia é de processo (vira `true` e não volta). */
async function fresh() {
  vi.resetModules();
  const material = await import('../../src/scene/WaterSurfaceMaterial.js');
  const copy = await import('../../src/render/SceneCopy.js');
  const model = await import('../../src/render/native/models/waterSurface.js');
  return { ...material, ...copy, ...model };
}

function variantOf(model: Awaited<ReturnType<typeof fresh>>['waterSurfaceModel'], material: Material): string[] {
  const mesh = new Mesh(new PlaneGeometry(), material);
  return model.variant({ kind: 'covered', model: 'wgsl:cortexWaterSurface', features: ['alpha'] } as never, mesh, material)!;
}

describe('água sem a opção: a de antes (SPEC-0812)', () => {
  it('a margem é opt-in: shoreFade 0 dá edge 1, e só fresnel, brilho e SSS são multiplicados (a espuma fica de fora)', () => {
    expect(WATER_SHADE_WGSL).toContain('let edge = select(1.0, smoothstep(0.0, shoreFade, thickness), shoreFade > 0.0);');
    expect(WATER_SHADE_WGSL.match(/\* edge;/g)).toHaveLength(3);
    expect(WATER_SHADE_WGSL).toContain('0.0, 1.0), 5.0)) * edge;');
    // o `edge` da margem (shoreFade) fica fora da espuma; o `edgeFade` da água que cai (SPEC-0818) é outro fator
    expect(WATER_SHADE_WGSL).not.toMatch(/foam[^\n]*\* edge(?!Fade)/);
  });

  it('o material padrão não pede a cópia e o módulo nativo não lê a cena', async () => {
    const { createWaterSurfaceMaterial, sceneCopy, waterSurfaceModel } = await fresh();
    const { material } = createWaterSurfaceMaterial({ reflection: 0, refraction: 0 });
    expect(sceneCopy.requested).toBe(false);
    const variant = variantOf(waterSurfaceModel, material);
    expect(variant).not.toContain('screen');
    expect(waterSurfaceModel.sceneCopy?.(variant)).toBe(false);
    expect(waterSurfaceModel.textures(material, variant)).toHaveLength(1);
    const code = waterSurfaceModel.wgsl(variant);
    expect(code).not.toContain('sceneColorTexture');
    expect(code).not.toContain('waterShadeScreen');
    expect(code).toContain('waterShade(in.world, cam');
    // a margem vale também sem a variante de tela (sem PostFX)
    expect(code).toContain('params.horizon, params.slope, geoN, touch, params.screen.w)');
  });
});

describe('água com reflexo e refração (SPEC-0812)', () => {
  it('a opção pede a cópia e liga a variante screen, com as duas texturas da cópia', async () => {
    const { createWaterSurfaceMaterial, sceneCopy, waterSurfaceModel } = await fresh();
    const { material, rows } = createWaterSurfaceMaterial({ reflection: 0.8, refraction: 0.04 });
    expect(sceneCopy.requested).toBe(true);
    expect([rows.screen.value.x, rows.screen.value.y]).toEqual([0.8, 0.04]);
    const variant = variantOf(waterSurfaceModel, material);
    expect(variant).toContain('screen');
    expect(waterSurfaceModel.sceneCopy?.(variant)).toBe(true);
    expect(waterSurfaceModel.textures(material, variant)).toEqual([expect.anything(), sceneCopy.color, sceneCopy.depth]);
    const code = waterSurfaceModel.wgsl(variant);
    expect(code).toContain('var sceneDepthTexture : texture_depth_2d');
    expect(code).toContain('params.screen.w, in.clip.xy, view.view, view.projection, sceneColorTexture, sceneDepthTexture, params.screen');
  });

  it('só a refração já basta para a variante; a validade da cópia vai no z e o shoreFade no w da linha screen', async () => {
    const { createWaterSurfaceMaterial, sceneCopy, waterSurfaceModel } = await fresh();
    const { material } = createWaterSurfaceMaterial({ refraction: 0.05, shoreFade: 0.15 });
    sceneCopy.depthValid.value = 1;
    const out = new Float32Array(waterSurfaceModel.paramFloats);
    waterSurfaceModel.writeParams(material, out);
    // a linha `screen` pela posição na tabela (a `slope`, SPEC-0818, vem depois dela)
    const at = SCREEN_ROW * 4;
    expect([...out.slice(at, at + 4)].map((v) => Number(v.toFixed(3)))).toEqual([0, 0.05, 1, 0.15]);
  });

  it('a variante de tela troca os três trechos do waterShade', () => {
    const code = waterShadeScreenWgsl('texture_depth_2d');
    expect(code).toContain('fn waterShadeScreen(');
    expect(code).toContain('let skyCol = mix(mix(horizon.rgb, sky.rgb, sqrt(abs(R.y))), ssr.rgb, ssr.a);');
    expect(code).toContain('select(shoreThickness, min(shoreThickness, behind), screen.y > 0.0 && screen.z > 0.5)');
    expect(code).toContain('waterSceneRefract(frag, N, pos, behind');
    expect(code).not.toContain('fn waterShade(');
  });

  it('com MSAA no navegador, a profundidade é multisampled em todas as funções', () => {
    const code = waterScreenWgsl('texture_depth_multisampled_2d');
    expect(code.match(/sceneDepth: texture_depth_multisampled_2d/g)).toHaveLength(4);
    expect(code).not.toContain('texture_depth_2d');
  });

  it('em modo de compatibilidade (o three no host), a profundidade é textura f32 comum e a leitura pega o canal x', () => {
    const code = waterScreenWgsl('texture_2d<f32>');
    expect(code.match(/sceneDepth: texture_2d<f32>/g)).toHaveLength(4);
    expect(code.match(/textureLoad\(sceneDepth, [^;]*?, 0\)\.x/g)).toHaveLength(4);
    expect(waterScreenWgsl('texture_depth_2d')).not.toContain(', 0).x');
  });

  it('o nó da cena aceita reflection e refraction no material realisticWater', () => {
    const def = parseSceneDefinition({
      version: 1,
      nodes: [{ type: 'mesh', id: 'rio', positions: [[0, 0, 0], [1, 0, 0], [1, 0, 1]], faces: [[0, 1, 2]],
        material: { type: 'realisticWater', reflection: 0.7, refraction: 0.03, shoreFade: 0.2 } }],
    });
    expect(def!.nodes[0]).toMatchObject({ material: { type: 'realisticWater', reflection: 0.7, refraction: 0.03, shoreFade: 0.2 } });
  });
});
