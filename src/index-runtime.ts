/**
 * Entry point do runtime do engine usado em projetos criados pelo IDE.
 *
 * Re-exporta a API pública do runtime. Ferramentas de autoria (o MCP `cortex`,
 * ADR-0736) ficam fora do engine, em `mcp/`.
 */

// ─── Core ──────────────────────────────────────────────────────────────────────
export * from './core/GameLoop.js';
export * from './core/Game.js';
export * from './core/InspectCamera.js';
export * from './core/PerfTrace.js';
export * from './core/heapStats.js';
export * from './core/PipelineBirthLog.js';
export * from './core/bootProfile.js';
export * from './core/frameYield.js';
export * from './core/Renderer.js';
export * from './core/Scene.js';
export * from './core/AssetLoader.js';
export * from './core/AssetResidency.js';
export * from './core/AudioManager.js';
export * from './core/InputManager.js';
export * from './core/GamepadManager.js';
export * from './core/Physics.js';
export * from './core/LoadingScreen.js';
export * from './core/loadKtx2.js';
export * from './core/Skybox.js';
export * from './core/PostFX.js';
export * from './core/underwater.js';
export * from './core/UnderwaterPass.js';
export * from './core/debug.js';
export * from './core/gamePlatform.js';
export * from './core/steamworks.js';
export * from './core/steamCloud.js';
export * from './core/achievements.js';

// ─── Input: ações remapeáveis + tela de Controles (ADR-0164 / SPEC-0165) ───────
export * from './input/bindings.js';
export * from './input/padLayout.js';
export * from './input/defaultActions.js';
export * from './input/InputActions.js';
export * from './input/captureBinding.js';
export * from './input/ControlsScreen.js';
export * from './input/InputAutopilot.js';

// ─── ECS ───────────────────────────────────────────────────────────────────────
export * from './ecs/Entity.js';
export * from './ecs/Component.js';
export * from './ecs/System.js';
export * from './ecs/World.js';

// ─── Componentes de gameplay genéricos ────────────────────────────────────────
// Transform lógico + ligação ao Object3D, corpo cinemático (gravidade/colisão
// por raycast) e marcadores. Reutilizáveis por qualquer jogo (ver ADR).
export * from './components/TransformComponent.js';
export * from './components/Object3DComponent.js';
export * from './components/KinematicBodyComponent.js';
export * from './components/FollowCameraTargetComponent.js';
export * from './components/EditableTargetComponent.js';
export * from './components/Collider2DComponent.js';
export * from './components/PlatformerBodyComponent.js';
export * from './components/PlayerAnimatorComponent.js';
export * from './components/SpriteAnimationComponent.js';
export * from './components/TerrainComponent.js';
export * from './components/CharacterBodyComponent.js';
export * from './components/InteractionComponent.js';
export * from './components/RapierBodyComponent.js';
export * from './components/ArcadeVehicleComponent.js';
// Piloto no veículo: assento + animação por estado + pose procedural (SPEC-0275)
export * from './components/VehicleSeatAttachmentComponent.js';
export * from './components/VehicleAnimatorComponent.js';
export * from './components/ProceduralDriverPoseComponent.js';
export * from './components/ScriptComponent.js';

// ─── Scripts anexáveis (estilo MonoBehaviour — ADR-0085) ──────────────────────
export * from './scripts/ScriptBehavior.js';
export * from './scripts/ScriptRegistry.js';
// Hot reload de script em dev (ADR-0698 / SPEC-0697): troca a classe das instâncias vivas.
export * from './scripts/ScriptHotReload.js';

// ─── Física dinâmica (Rapier — WASM; TDR-0002, fase 2/spike) ───────────────────
export * from './physics/RapierPhysics.js';
export { terrainHeightfield, type TerrainHeightfieldGrid } from './physics/terrainHeightfield.js';
export * from './physics/GroundAdhesion.js';
export * from './physics/VehicleLean.js';

// ─── Sistemas genéricos ────────────────────────────────────────────────────────
export * from './systems/ScriptHostSystem.js';
export * from './systems/Object3DSyncSystem.js';
export * from './systems/VegetationCullSystem.js';
export * from './systems/ThirdPersonCameraSystem.js';
export * from './systems/FirstPersonCameraSystem.js';
export * from './systems/PlatformerPhysicsSystem.js';
export * from './systems/PlatformerInputSystem.js';
export * from './systems/FollowCamera2DSystem.js';
export * from './systems/TopDownCameraSystem.js';
export * from './systems/TopDownMovementSystem.js';
export * from './systems/TerrainCollisionSystem.js';
export * from './systems/CharacterPhysicsSystem.js';
export * from './systems/InteractionSystem.js';
export * from './systems/VehicleControlSystem.js';
export * from './systems/VehicleArcadeSystem.js';
export * from './systems/VehicleDriverSystem.js';
export * from './systems/SkidMarkSystem.js';
export * from './scene/EngineSound.js';
export * from './ui/Speedometer.js';
// UI de runtime (ADR-0102): HUD/menu/diálogo com 2 backends (DOM e renderer)
export * from './ui/runtime/layout.js';
export * from './ui/runtime/widgets.js';
export * from './ui/runtime/UiBackend.js';
export * from './ui/runtime/UiLayer.js';
export * from './ui/runtime/DomUiBackend.js';
export * from './ui/runtime/RendererUiBackend.js';
export * from './ui/runtime/createUiLayer.js';
export * from './ui/runtime/UiStylesheet.js';
export * from './ui/runtime/UiTemplate.js';
export * from './ui/runtime/uiFont.js';
export * from './systems/ThirdPersonControlSystem.js';
export * from './systems/RapierPhysicsSystem.js';
export * from './systems/PlatformerAnimationSystem.js';
export * from './systems/SpriteAnimationSystem.js';

// ─── Modo editor (câmera livre + gizmo + HUD) ──────────────────────────────────
// Ferramenta de autoria embutida no jogo (F2). Browser-only.
// NOTA: o modo editor NÃO é exportado aqui — ele é ligado automaticamente pelo
// `Game` só no bundle de desenvolvimento (`index-dev.ts` → `index.dev.js`), pra
// ficar fora do build de produção (ver ADR-0042). Não importe editor do runtime.

// ─── Cena persistida em JSON + IO ──────────────────────────────────────────────
// SceneFile/SceneLoader (runtime) + writers (HTTP/Tauri). O plugin de Vite
// (createSceneSavePlugin) é Node-only e NÃO entra aqui — vive em src/vite/ e é
// distribuído separadamente (vendor/.../vite/sceneSavePlugin.js).
export * from './scene/SceneFile.js';
export * from './scene/SceneLoader.js';
export * from './scene/SceneDefinition.js';
export * from './scene/SceneBuilder.js';
export * from './scene/RoadBuild.js';
// Kit de assets (kit.json + sockets/attach — ADR-0053): parseKit + resolver puro.
export * from './scene/Kit.js';
// Validação geométrica estática da cena (overlap/floating/tilted/gap) — dados puros.
export * from './scene/validateScene.js';
export * from './scene/Background.js';
export * from './scene/SceneAnimator.js';
export * from './scene/ModularCharacter.js';
export * from './scene/Platformer.js';
export * from './scene/FirstPerson.js';
export * from './scene/ThirdPerson.js';
export * from './scene/VehicleSetup.js';
export * from './scene/VehicleDriver.js';
export * from './scene/TopDown.js';
export * from './scene/SceneAssets.js';
// Imagens soltas cozidas para KTX2 no export (SPEC-0755): o loadTexture já troca sozinho.
export { cookedTextureUrl, COOKED_TEXTURES_MANIFEST_URL } from './scene/cookedTextures.js';
// Hot reload de GLB em dev (SPEC-0697 §3): registro desligado por padrão + troca dos filhos.
export * from './scene/modelHotRegistry.js';
export * from './scene/ModelHotReload.js';
export * from './scene/Materials.js';
export * from './scene/pbrTuning.js';
export * from './scene/materialDefaults.js';
export * from './scene/OutdoorLighting.js';
export * from './scene/timeOfDayCurve.js';
export * from './scene/TimeOfDay.js';
export * from './scene/Water.js';
// Água realista (ADR-0807, SPEC-0808): oceano `RealisticWater` e rio (`material: { type: 'realisticWater' }`).
export * from './scene/RealisticWater.js';
export * from './scene/WaterSurfaceMaterial.js';
export * from './scene/waterTouches.js';
export * from './scene/waterFlow.js';
export * from './scene/waterMaterialConfig.js';
export * from './scene/Particles.js';
export * from './scene/StaticMerge.js';
export * from './scene/ShadowCasterCulling.js';
export * from './scene/OutlineCulling.js';
export * from './scene/Streaming.js';
export * from './scene/Route.js';
export * from './ui/DebugHud.js';
export * from './scene/Terrain.js';
export * from './scene/Vegetation.js';
export { VEGETATION_CULL_STEP, applyVegetationCulls, updateVegetationCulls, type VegetationCull } from './scene/vegetationCull.js';
export * from './scene/Sprite.js';
export * from './scene/Spritesheet.js';
export * from './scene/Tilemap.js';
// ─── ProBuilder: malhas de blockout editáveis (SPEC-0071) ──────────────────────
// Formas paramétricas (cubo/escada/rampa/arco/parede…) + malha poligonal editável
// (toBufferGeometry flat-shaded + extrusão). Dado puro; a edição vive no editor.
// `Vec3` NÃO é re-exportado aqui (já vem de SceneDefinition — evita ambiguidade).
export {
  toBufferGeometry,
  extrudeFace,
  faceNormal,
  faceCentroid,
  meshEdges,
  cloneMesh,
  type EditableMesh,
  type MeshPickMaps,
  type RenderMesh,
} from './probuilder/EditableMesh.js';
export * from './probuilder/shapes.js';

// ─── Estrada por spline (ADR-0630, SPEC-0631) — núcleo puro ──────────────────
export * from './road/RoadSpline.js';
export * from './road/RoadMesh.js';
export * from './road/RoadGrade.js';
export * from './road/roadFields.js';
export * from './road/RoadCorridor.js';

export * from './io/SceneFileWriter.js';
export * from './io/HttpSceneFileWriter.js';
export * from './io/TauriSceneFileWriter.js';
export * from './io/autoDetectSceneFileWriter.js';
export * from './io/signedSave.js';

// ─── i18n + config do jogo (SPEC-0124) ─────────────────────────────────────────
// Traduções em languages/<código>.txt (uma chave=texto por linha) e config.ini
// na raiz do jogo (dist-native no export nativo): idioma, janela, vsync etc.
export * from './i18n/I18n.js';
export * from './i18n/GameConfig.js';

// ─── Narrativa: estado de história + diálogo (ADR-0070) ───────────────────────
// StoryState (flags / base do save narrativo) + diálogo data-driven: grafo (Zod),
// runner puro (testável) e a 1ª UI de runtime do engine (DOM overlay).
export * from './narrative/StoryState.js';
export * from './dialogue/DialogueGraph.js';
export * from './dialogue/DialogueRunner.js';
export * from './dialogue/DialogueUI.js';
export * from './dialogue/startDialogue.js';

// ─── Re-exports de three usados na criação de cenas ───────────────────────────
// Permite que projetos importem essas classes diretamente de
// `cortex-game-engine` em vez de depender de `three` no node_modules
// (que não existe — three está embutido no bundle do engine).
export {
  Mesh,
  InstancedMesh,
  Object3D,
  Group,
  // Câmeras (pra multi-cena: criar uma câmera própria de menu/criador)
  PerspectiveCamera,
  OrthographicCamera,
  // Geometrias
  BoxGeometry,
  SphereGeometry,
  PlaneGeometry,
  CylinderGeometry,
  ConeGeometry,
  TorusGeometry,
  // Materiais
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshPhongMaterial,
  MeshLambertMaterial,
  LineBasicMaterial,
  // Luzes
  AmbientLight,
  DirectionalLight,
  PointLight,
  SpotLight,
  HemisphereLight,
  // Atmosfera — névoa linear/exponencial (some objetos no horizonte → mundo "infinito")
  Fog,
  FogExp2,
  // Tipos auxiliares
  Color,
  Vector2,
  Vector3,
  Quaternion,
  Euler,
  Matrix3,
  Matrix4,
  MathUtils,
  // Animação esqueletal — necessária pra tocar animações de FBX
  // (rigged characters de Mixamo, etc.)
  AnimationMixer,
  AnimationClip,
  AnimationAction,
  Clock,
  SkinnedMesh,
  Bone,
  Skeleton,
  // Instancing — N cópias do mesmo mesh com matrices/cores diferentes
  // numa única draw call. Essencial pra cenários densos (cidade, grama,
  // partículas, multidão) sem matar o framerate.
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  DynamicDrawUsage,
  StaticDrawUsage,
  StreamDrawUsage,
  // Math/colisão auxiliares úteis pra culling manual em cenários grandes
  Box3,
  Sphere,
  Frustum,
  Plane,
  Ray,
  Raycaster,
  // Áudio — evita import direto de `three` no projeto (que não tem three no
  // node_modules). Audio não-posicional, posicional e o listener da câmera.
  Audio,
  PositionalAudio,
  AudioListener,
  // Constantes de `side` de materiais (projetos usavam o literal 2 por falta delas).
  DoubleSide,
  FrontSide,
  BackSide,
  // Texturas — carregar/configurar tiling (água, terreno, decals) sem importar
  // `three` direto. RepeatWrapping/ClampToEdgeWrapping evitam o literal 1000/1001.
  Texture,
  TextureLoader,
  RepeatWrapping,
  ClampToEdgeWrapping,
  MirroredRepeatWrapping,
  // Filtros de textura — NearestFilter pra pixel art (sem borrar); LinearFilter
  // (suave) é o default. Evita o literal 1003/1006.
  NearestFilter,
  LinearFilter,
  // Tipos de shadow map (evita o literal 2). PCFSoft = sombras suaves.
  BasicShadowMap,
  PCFShadowMap,
  PCFSoftShadowMap,
  VSMShadowMap,
  // Blending: `AdditiveBlending` é o que faz efeito de LUZ (fogo, plasma, faísca)
  // somar em vez de cobrir. Sem reexportar, o jogo importaria de `three` direto e
  // acabaria com DUAS instâncias da lib (a do bundle vendorizado e a do projeto).
  AdditiveBlending,
  NormalBlending,
  MultiplyBlending,
  // Geometrias de efeito: disco/anel são a base de vórtice, onda de choque e alvo.
  CircleGeometry,
  RingGeometry,
  // Textura GERADA por código (`DataTexture`): efeito sem asset, e sem depender de
  // `canvas` — que não existe no host nativo.
  DataTexture,
  RGBAFormat,
  RGFormat,
  RedFormat,
  UnsignedByteType,
  FloatType,
} from 'three';

// ─── Addons do three (examples/jsm) ───────────────────────────────────────────
// Não fazem parte do entry principal do three; vêm do path de addons e ficam
// embutidos no bundle vendoriado.
// - TransformControls: gizmo de translação/rotação/escala (usado pelo editor).
// - OrbitControls: câmera orbital (útil em ferramentas/preview).
export { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
// - SkeletonUtils.clone: clona corretamente meshes com skin (SkinnedMesh).
//   O `Object3D.clone()` do three compartilha o mesmo Skeleton entre os clones,
//   então N cópias de um modelo rigado (Mixamo, characters de GLTF/FBX) ficam
//   grudadas/invisíveis. Use `clone(model)` em vez de `model.clone(true)` para
//   instanciar vários inimigos/NPCs do mesmo GLTF skinned.
export { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

// ─── Pós-processamento (WebGPU) ────────────────────────────────────────────────
// O engine é WebGPU-only (ADR-0032), então o caminho de pós-processamento é o
// `RenderPipeline` de `three/webgpu` com nós TSL — NÃO o `EffectComposer`
// clássico de `examples/jsm/postprocessing/` (esse é WebGL e não funciona com o
// WebGPURenderer). Para os casos comuns prefira a classe `PostFX` (core), que
// consolida pipeline + pass + bloom. Para montar pipelines à mão, use
// `RenderPipeline` + `pass`/`bloom`/`mrt`/`output` direto. Ver ADR-0035.
// `PostProcessing` é o nome antigo do `RenderPipeline` (deprecado desde r183),
// mantido aqui por compatibilidade.
export { RenderPipeline, PostProcessing } from 'three/webgpu';
// `uniform` é o que torna uma pipeline montada à mão animável sem reconstruir
// o grafo (e recompilar o shader) a cada frame — ver SPEC-0222.
export { pass, mrt, output, renderOutput, uniform } from 'three/tsl';
// Shader de jogo (SPEC-0342): o namespace TSL inteiro + os node materials que
// recebem `positionNode`/`colorNode`. Namespace pra não colidir com nomes do
// engine; o jogo não pode importar `three` (cópia dupla quebra o estado do TSL).
export * as TSL from 'three/tsl';
export { MeshLambertNodeMaterial, MeshBasicNodeMaterial } from 'three/webgpu';
// WGSL do jogo no renderer nativo do export (SPEC-0565, ADR-0566): o material TSL marca
// `userData.nativeMaterial`, o jogo registra o WGSL equivalente; `shaderTime` é o relógio do
// lado `three` (o mesmo `view.time` do WGSL).
export { registerNativeMaterial } from './render/native/GameMaterials.js';
export { shaderTime, SHADER_TIME_ROLLOVER_S } from './render/native/ShaderClock.js';
// Vento da vegetação (SPEC-0795): globais comuns aos nós com `wind` (opt-in por nó, `Vegetation.setWind`).
export { setWindGlobals, windGlobals, DEFAULT_WIND_FREQUENCY, DEFAULT_WIND_GUST, MAX_WIND_GUST, type WindGlobals } from './render/native/WindGlobals.js';
export { DEFAULT_WIND_FLEX, type VegetationWind } from './scene/VegetationWind.js';
export type { NativeModelDef, VertexSemantic } from './render/native/models/NativeModel.js';
export { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
export { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';

// Constantes de tone mapping — pra `PostFX.toneMapping` (ou
// `renderer.threeRenderer.toneMapping`). Sem isso o projeto não tem como
// referenciar esses modos (não importa `three` direto).
export {
  NoToneMapping,
  LinearToneMapping,
  ReinhardToneMapping,
  CineonToneMapping,
  ACESFilmicToneMapping,
  AgXToneMapping,
  NeutralToneMapping,
} from 'three';

// HDRI: loader e o mapping usados pelo Skybox; expostos pra uso avançado direto.
export { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
export { EquirectangularReflectionMapping } from 'three';

// Espaços de cor — pra `texture.colorSpace`. Uma textura carregada pelo
// `TextureLoader` nasce SEM espaço de cor definido, e o three então a trata como
// já-linear: as cores médias sobem e a imagem sai LAVADA. Toda textura de cor
// (skybox, albedo, sprite) precisa de `SRGBColorSpace`; mapas de dado (normal,
// roughness, AO) devem ficar em `LinearSRGBColorSpace`. Sem estes exports o
// projeto não tinha como corrigir isso (não importa `three` direto).
export { SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace } from 'three';
export type { ColorSpace } from 'three';
