/**
 * Material de pintura do terreno (splat de até 4 camadas): o `colorNode` TSL que o Studio desenha e,
 * no export, o mesmo material marcado para o modelo nativo `terrainSplat` (SPEC-0662), que reproduz
 * o blend em WGSL com a iluminação do `standard` em vez de devolver o terreno ao three em JS.
 *
 * SPEC-0780 (opt-in): normal, ARM e normalRough por camada, rugosidade por camada e anti-ladrilho. Sem nenhuma opção, o grafo
 * do `colorNode` é o mesmo de antes e não há `normalNode`/`roughnessNode`/`metalnessNode`.
 */
import { DataTexture, RGBAFormat, UnsignedByteType, type Texture } from 'three';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import {
  texture as textureNode, uv, uniform, mix, clamp, max, sin, sqrt, dot, smoothstep, vec2, vec3, normalMap, materialRoughness, materialMetalness,
} from 'three/tsl';
import { registerNativeMaterial } from '../render/native/GameMaterials.js';
import { NATIVE_MATERIAL_KEY } from '../render/native/RendererClassifier.js';
import {
  ANTI_TILE_BLEND_HIGH, ANTI_TILE_BLEND_LOW, ANTI_TILE_NOISE_FREQUENCY, ANTI_TILE_NOISE_X, ANTI_TILE_NOISE_Y, ANTI_TILE_OFFSET, ANTI_TILE_SCALE,
  TERRAIN_SPLAT_MATERIAL, setTerrainSplatSource, terrainSplatModel,
} from '../render/native/models/terrainSplat.js';

/** Camadas do splat (um canal RGBA do splatmap por camada). */
export const TERRAIN_SPLAT_LAYERS = 4;
/** Piso da soma dos pesos na média ponderada (o mesmo do WGSL nativo). */
const WEIGHT_FLOOR = 1e-4;
/** Canais do splatmap, na ordem das camadas. */
const CHANNELS = ['r', 'g', 'b', 'a'] as const;
const BYTE_MAX = 255;
/** Normal "reta" em [0, 1] (0,5; 0,5; 1): a de quem não tem normal map, e do chão não pintado. */
const FLAT_NORMAL_BYTE = 128;
const FLAT_NORMAL = [0.5, 0.5, 1] as const;
const HALF = 0.5;
/** Nó TSL de tipo variado (vec3 ou float) nos helpers do blend; os tipos do three não fecham a união. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Node = any;

registerNativeMaterial(TERRAIN_SPLAT_MATERIAL, terrainSplatModel);

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
const uniformNumber = (v: number) => uniform(v);
/** Nó uniform do tiling de uma camada (`.value` muda ao vivo). */
export type TerrainRepeatNode = ReturnType<typeof uniformNumber>;
/** Nó de textura de uma camada (`.value` troca a textura ao vivo). */
export type TerrainLayerNode = ReturnType<typeof textureNode>;

/** O que o material liga além da cor (SPEC-0780); tudo ausente = o material de antes. */
export interface TerrainSplatOptions {
  /** Alguma camada tem normal map: cria o `normalNode`. */
  normal?: boolean;
  /** Alguma camada tem ARM: cria o `metalnessNode` (B) e o G entra na rugosidade. */
  arm?: boolean;
  /** Alguma camada tem `roughness`: cria o `roughnessNode` (também ligado por `arm`). */
  roughness?: boolean;
  /** Alguma camada tem `normalRough` (RG = normal XY, B = rugosidade): cria `normalNode` e `roughnessNode`. */
  normalRough?: boolean;
  /** Segunda amostra por camada em outra escala, misturada por ruído (cor, normal, ARM e normalRough). */
  antiTile?: boolean;
}

export interface TerrainSplatMaterial {
  material: MeshStandardNodeMaterial;
  /** Nó do splatmap (`.value` troca o splatmap sem reconstruir o material). */
  splat: TerrainLayerNode;
  layers: TerrainLayerNode[];
  repeats: TerrainRepeatNode[];
  /** Normal map de cada camada (vazio sem `normal`; sem imagem = normal reta). */
  normals: TerrainLayerNode[];
  /** ARM de cada camada (vazio sem `arm`; sem imagem = rugosidade 1, metal 0). */
  arms: TerrainLayerNode[];
  /** normalRough de cada camada (vazio sem `normalRough`; sem imagem = normal reta, rugosidade 1). */
  normalRoughs: TerrainLayerNode[];
  /** Rugosidade de cada camada (vazio sem `roughness`, `arm` nem `normalRough`). */
  roughness: TerrainRepeatNode[];
  /** As opções com que foi montado (só os campos ligados). */
  options: TerrainSplatOptions;
}

const solids = new Map<string, DataTexture>();
/** Textura 1×1 de uma cor fixa (a camada ainda sem imagem). */
function solidTexture(r: number, g: number, b: number): DataTexture {
  const key = `${r},${g},${b}`;
  let tex = solids.get(key);
  if (!tex) {
    tex = new DataTexture(new Uint8Array([r, g, b, BYTE_MAX]), 1, 1, RGBAFormat, UnsignedByteType);
    tex.needsUpdate = true;
    solids.set(key, tex);
  }
  return tex;
}
/** Branca: a cor de uma camada sem imagem. */
const whiteTexture = (): DataTexture => solidTexture(BYTE_MAX, BYTE_MAX, BYTE_MAX);
/** Normal reta (linear). */
const flatNormalTexture = (): DataTexture => solidTexture(FLAT_NORMAL_BYTE, FLAT_NORMAL_BYTE, BYTE_MAX);
/** ARM neutro: G = 1 (a rugosidade da camada inteira), B = 0 (sem metal). */
const neutralArmTexture = (): DataTexture => solidTexture(BYTE_MAX, BYTE_MAX, 0);

/** Só os campos ligados (a comparação de opções ignora `false`). */
export function normalizeTerrainSplatOptions(options: TerrainSplatOptions): TerrainSplatOptions {
  const out: TerrainSplatOptions = {};
  if (options.normal) out.normal = true;
  if (options.arm) out.arm = true;
  if (options.roughness) out.roughness = true;
  if (options.normalRough) out.normalRough = true;
  if (options.antiTile) out.antiTile = true;
  return out;
}

/**
 * Monta o material: `mix(cor base, média ponderada das camadas, clamp(soma dos pesos))`. A cor base é a
 * `material.color` (a mesma instância de `Color`, edições propagam ao vivo). Com `options`, também normal,
 * rugosidade e metal (mesma média ponderada, misturada com os do material onde não há pintura).
 */
export function buildTerrainSplatMaterial(splat: Texture, options: TerrainSplatOptions = {}): TerrainSplatMaterial {
  const opts = normalizeTerrainSplatOptions(options);
  const uvNode = uv();
  const splatNode = textureNode(splat, uvNode);
  const repeats = Array.from({ length: TERRAIN_SPLAT_LAYERS }, () => uniformNumber(1));
  const layers = repeats.map((r) => textureNode(whiteTexture(), uvNode.mul(r)));
  // canal novo a cada uso, como o grafo de antes (o `colorNode` sem opção fica idêntico)
  const weight = (i: number): Node => splatNode[CHANNELS[i]!];
  const wsum = splatNode.r.add(splatNode.g).add(splatNode.b).add(splatNode.a);
  /** Σ amostra·peso / max(Σ pesos, piso): média ponderada quando a soma estoura 1. */
  const weighted = (samples: Node[]): Node => {
    let acc = samples[0]!.mul(weight(0));
    for (let i = 1; i < samples.length; i++) acc = acc.add(samples[i]!.mul(weight(i)));
    return acc.div(max(wsum, WEIGHT_FLOOR));
  };
  const painted = clamp(wsum, 0, 1);

  // anti-ladrilho: a mesma textura em outra escala, misturada por um ruído de baixa frequência
  const tiled = (r: TerrainRepeatNode): Node => uvNode.mul(r);
  const antiTileMix = opts.antiTile ? antiTileBlend(uvNode) : null;
  const sample = (node: TerrainLayerNode, r: TerrainRepeatNode): Node =>
    antiTileMix === null ? node : mix(node, node.sample(tiled(r).mul(ANTI_TILE_SCALE).add(vec2(...ANTI_TILE_OFFSET))), antiTileMix);

  const blended = weighted(layers.map((t, i) => sample(t, repeats[i]!).rgb));

  const material = new MeshStandardNodeMaterial();
  // Soma < 1 = mistura com a cor base.
  material.colorNode = mix(uniform(material.color).rgb, blended, painted);

  // Cada camada usa normal/ARM OU normalRough (a pintura não carrega os dois): o slot que ela não usa fica neutro,
  // então somar os dois termos e tirar um neutro dá exatamente o da camada, sem desvio no shader.
  const normals = opts.normal ? repeats.map((r) => textureNode(flatNormalTexture(), tiled(r))) : [];
  const normalRoughs = opts.normalRough ? repeats.map((r) => textureNode(flatNormalTexture(), tiled(r))) : [];
  const nrSamples = normalRoughs.map((n, i) => sample(n, repeats[i]!));
  if (opts.normal || opts.normalRough) {
    const nrRaw = nrSamples.map(normalRoughRaw);
    const layerNormal = repeats.map((_, i) => {
      const n = normals[i] ? sample(normals[i]!, repeats[i]!).rgb : null;
      const nr = nrRaw[i] ?? null;
      return n && nr ? n.add(nr).sub(vec3(...FLAT_NORMAL)) : (n ?? nr);
    });
    material.normalNode = normalMap(mix(vec3(...FLAT_NORMAL), weighted(layerNormal), painted));
  }
  const arms = opts.arm ? repeats.map((r) => textureNode(neutralArmTexture(), tiled(r))) : [];
  const roughness = opts.roughness || opts.arm || opts.normalRough ? repeats.map(() => uniformNumber(1)) : [];
  if (roughness.length > 0) {
    const armSamples = arms.map((a, i) => sample(a, repeats[i]!));
    const layerRough = roughness.map((r, i) => {
      let rough: Node = r;
      if (armSamples[i]) rough = armSamples[i]!.g.mul(rough);
      if (nrSamples[i]) rough = nrSamples[i]!.b.mul(rough);
      return rough;
    });
    material.roughnessNode = mix(materialRoughness as Node, weighted(layerRough), painted);
    if (opts.arm) material.metalnessNode = mix(materialMetalness as Node, weighted(armSamples.map((a) => a.b)), painted);
  }

  material.userData[NATIVE_MATERIAL_KEY] = TERRAIN_SPLAT_MATERIAL;
  setTerrainSplatSource(material, { splat: splatNode, layers, repeats, normals, arms, normalRoughs, roughness, options: opts });
  return { material, splat: splatNode, layers, repeats, normals, arms, normalRoughs, roughness, options: opts };
}

/**
 * normalRough em [0, 1] → normal "crua" em [0, 1] como a de um normal map: RG = XY, Z reconstruído
 * (`sqrt(max(0, 1 - x² - y²))`, de volta a [0, 1]), o mesmo do WGSL nativo.
 */
function normalRoughRaw(s: Node): Node {
  const xy = s.rg.mul(2).sub(1);
  return vec3(s.r, s.g, sqrt(max(dot(xy, xy).oneMinus(), 0)).mul(HALF).add(HALF));
}

/**
 * Peso da segunda amostra (0..1): produto de senos aninhados no uv da malha, o mesmo do WGSL nativo.
 * ponytail: ruído barato de senos, não value noise; trocar por textura de ruído se o padrão aparecer.
 */
function antiTileBlend(uvNode: ReturnType<typeof uv>): Node {
  const p = uvNode.mul(ANTI_TILE_NOISE_FREQUENCY);
  const n = sin(p.x.mul(ANTI_TILE_NOISE_X[0]).add(sin(p.y.mul(ANTI_TILE_NOISE_X[1])))).mul(
    sin(p.y.mul(ANTI_TILE_NOISE_Y[0]).add(sin(p.x.mul(ANTI_TILE_NOISE_Y[1])))),
  );
  return smoothstep(ANTI_TILE_BLEND_LOW, ANTI_TILE_BLEND_HIGH, n);
}
