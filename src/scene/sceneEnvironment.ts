/** Fundo, névoa, luz e céu do `buildScene` (SPEC-0830). */
import { Color, Fog, PCFSoftShadowMap } from 'three';
import { Scene } from '../core/Scene.js';
import type { Renderer } from '../core/Renderer.js';
import { loadTexture } from './SceneAssets.js';
import { setupOutdoorLighting } from './OutdoorLighting.js';
import { adaptsOutdoorLightingToNativeHost, foldIntoHemisphere, uniformEnvironmentFill } from './NativeOutdoorLighting.js';
import { Skybox } from '../core/Skybox.js';
import { type SceneDefinition } from './SceneDefinition.js';

/** Intensidade do environment uniforme derivado do céu (sem `skyGradientIntensity`). */
const DEFAULT_ENVIRONMENT_INTENSITY = 0.5;

/** Fundo, névoa, luz e céu da cena: o último arquivo a definir vence. */
export async function setupEnvironment(scene: Scene, list: readonly SceneDefinition[], renderer: Renderer | undefined): Promise<void> {
  const three = scene.getThreeScene();
  let background: number | string | undefined;
  let fog: SceneDefinition['fog'];
  let outdoor: SceneDefinition['outdoorLighting'];
  for (const d of list) {
    if (d.background !== undefined) background = d.background;
    if (d.fog) fog = d.fog;
    if (d.outdoorLighting) outdoor = d.outdoorLighting;
  }
  if (background !== undefined) three.background = new Color(background);
  if (fog) three.fog = new Fog(fog.color, fog.near, fog.far);
  if (renderer) {
    // Liga soft shadows no renderer pra luzes data-driven com castShadow funcionarem
    // (o preset outdoorLighting também liga; aqui cobre o caso sem preset).
    const r = renderer.threeRenderer;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFSoftShadowMap;
    if (outdoor) {
      const lights = setupOutdoorLighting(renderer, scene, outdoor);
      // HDRI (céu visível + luz por imagem). Sobrepõe o `background` de cor.
      if (outdoor.environment === false) {
        // O jogo instala o próprio skybox/IBL após o buildScene — não gerar o
        // env default aqui poupa um PMREM inteiro por carga (SPEC-0155).
      } else if (outdoor.hdri) {
        await Skybox.fromHDRI(scene, outdoor.hdri, {
          backgroundBlurriness: outdoor.hdriBlur ?? 0,
          environmentIntensity: outdoor.hdriIntensity ?? 1,
        }, renderer);
      } else if (outdoor.skyTop || outdoor.skyMiddle || outdoor.skyBottom) {
        // Céu gradiente procedural (sem arquivo) — céu limpo/ensolarado.
        Skybox.fromGradient(scene, {
          top: outdoor.skyTop,
          middle: outdoor.skyMiddle,
          bottom: outdoor.skyBottom,
          environmentIntensity: outdoor.skyGradientIntensity ?? 1,
        }, renderer);
      } else if (outdoor.sky !== undefined && adaptsOutdoorLightingToNativeHost()) {
        // Host com o renderer próprio: o environment uniforme vira ambiente no hemisfério (SPEC-0645).
        foldIntoHemisphere(lights.hemisphere, uniformEnvironmentFill(outdoor.sky, outdoor.skyGradientIntensity ?? DEFAULT_ENVIRONMENT_INTENSITY));
      } else {
        // Environment DEFAULT derivado do céu (IBL suave): sem environment,
        // materiais metálicos/reflexivos ficam PRETOS (fisicamente correto,
        // visualmente errado pro cartoon) — e o resultado divergia entre
        // preview e export nativo. Intensidade branda; ajuste com
        // `skyGradientIntensity` ou defina hdri/skyTop pra assumir o controle.
        Skybox.fromGradient(scene, {
          top: outdoor.sky,
          middle: outdoor.sky,
          bottom: outdoor.sky, // uniforme: mesmo tom do background de cor
          environmentIntensity: outdoor.skyGradientIntensity ?? DEFAULT_ENVIRONMENT_INTENSITY,
        }, renderer);
      }
      // Céu desenhado (SPEC-0296): fundo por cima do degradê; luz só se pedida.
      if (outdoor.skybox) {
        Skybox.fromPanorama(scene, await loadTexture(outdoor.skybox, false), {
          lighting: outdoor.skyboxLighting,
        }, renderer);
      }
    }
  }
}
