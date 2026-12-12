/**
 * Material do quad de um `UiCanvas` (SPEC-0820): amostra a `CanvasTexture` na UV das duas linhas de
 * `uiCanvasUvRows` (o `contentTransform`), corta pelo SDF do `cornerRadius` (o mesmo da imagem) e, com
 * transform, zera o alfa fora do bitmap. Sem transform as linhas são a identidade: o bitmap esticado, como antes.
 */
import * as THREE from 'three';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import { abs, dot, float, length, max, min, mix, smoothstep, step, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl';
import { setUiCompositeBlend } from './uiBackendMaterials.js';
import { UI_IMAGE_KEY } from './uiNativeData.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Uniforms do quad do canvas (`any`: o d.ts do `uniform()` ainda não tipa os operadores, como nos outros). */
export interface CanvasUniforms {
  size: any;
  radius: any;
  opacity: any;
  /** Linhas da UV: `tu = uvRow0 · (u, v, 1)`, `tv = uvRow1 · (u, v, 1)`. */
  uvRow0: any;
  uvRow1: any;
  /** 1 = zera o alfa fora de `[0, 1]²` (com `contentTransform`); 0 = não corta (bitmap esticado). */
  clip: any;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Material TSL do canvas; `userData[UI_IMAGE_KEY]` é lido pela UI nativa (SPEC-0616). */
export function makeCanvasMaterial(tex: THREE.Texture, composite: boolean): {
  material: MeshBasicNodeMaterial;
  uniforms: CanvasUniforms;
} {
  const uniforms: CanvasUniforms = {
    size: uniform(new THREE.Vector2(100, 100)),
    radius: uniform(0),
    opacity: uniform(1),
    uvRow0: uniform(new THREE.Vector3(1, 0, 0)),
    uvRow1: uniform(new THREE.Vector3(0, 1, 0)),
    clip: uniform(0),
  };
  const p = uv().sub(vec2(0.5, 0.5)).mul(uniforms.size);
  const half = uniforms.size.mul(0.5);
  const b = half.sub(vec2(uniforms.radius, uniforms.radius));
  const q = abs(p).sub(b);
  const dist = length(max(q, vec2(0, 0)))
    .add(min(max(q.x, q.y), float(0)))
    .sub(uniforms.radius);
  const mask = smoothstep(float(0.75), float(-0.75), dist);
  const h = vec3(uv().x, uv().y, float(1));
  const tuv = vec2(dot(uniforms.uvRow0, h), dot(uniforms.uvRow1, h));
  const inside = step(float(0), tuv.x).mul(step(tuv.x, float(1))).mul(step(float(0), tuv.y)).mul(step(tuv.y, float(1)));
  const keep = mix(float(1), inside, uniforms.clip);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sample = texture(tex, tuv) as any;
  const material = new MeshBasicNodeMaterial({ transparent: true, depthTest: false, depthWrite: false });
  material.toneMapped = false; // cor de UI (sRGB), fora do tone mapping do jogo
  material.colorNode = vec4(sample.r, sample.g, sample.b, sample.a.mul(mask).mul(keep).mul(uniforms.opacity));
  material.userData[UI_IMAGE_KEY] = { uniforms, texture: tex }; // native UI renderer (SPEC-0616/0820)
  if (composite) setUiCompositeBlend(material); // alpha correto na RT (ADR-0105)
  return { material, uniforms };
}
