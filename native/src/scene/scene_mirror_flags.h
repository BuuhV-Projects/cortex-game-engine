// Flags do espelho de cena (SPEC-0233): a autoria estática de cada nó
// ({@link NodeFlag}), o estado que muda por quadro ({@link SyncFlag},
// {@link MainFrameFlag}) e o lado da face do passe de sombra ({@link ShadowSide}).
//
// Separado de `scene_mirror.h` por responsabilidade (regra de 500 linhas,
// SPEC-0668): aqui ficam só os contratos de bits que atravessam a ponte, sem a
// classe que os guarda.
#pragma once

#include <cstdint>

namespace scene {

/**
 * Posição das flags do FRAME na linha de sincronização (ver {@link SyncFlag}).
 *
 * É um campo de bits, e não um float por booleano: o que muda por frame cabe
 * num slot só, então acrescentar um estado novo aqui não alarga a linha nem
 * renumera o layout — que é o que custaria uma passada a mais por nó na
 * escrita do JS.
 */
constexpr int kSyncFlags = 11;

/** Bits de {@link kSyncFlags} — o estado que o `three` reavalia TODO frame. */
enum SyncFlag : uint8_t {
  /** `object.visible` próprio do nó (a herança é resolvida em C++). */
  kSyncVisible = 1 << 0,
  /**
   * `material.visible` do `_projectObject`.
   *
   * Vem por frame pelo mesmo motivo do `visible`, e foi o mesmo erro: era
   * fotografado no `build` e nunca mais olhado, enquanto o `three` o reavalia
   * a cada travessia. Um material desligado em runtime seguiria projetando
   * sombra do lado nativo — sombra de objeto que não está na imagem.
   */
  kSyncMaterialVisible = 1 << 1,
  /**
   * Primeiro bit do LADO DA FACE do passe de sombra (ver {@link ShadowSide}).
   *
   * São dois bits, e não uma flag: o lado tem três valores reproduzíveis mais
   * um quarto que significa "não sei reproduzir" — e esse quarto existe
   * justamente para o gate poder RECUSAR em vez de desenhar com o lado errado.
   *
   * Vem por frame pelo mesmo motivo do `visible` e do `material.visible`, que
   * já custaram dois erros nesta série: o `three` reavalia `material.side` a
   * cada travessia, e uma foto do `build` envelheceria em silêncio. Não alarga
   * a linha (os bits já estavam no campo) nem custa leitura a mais no JS: o
   * material do nó já é acessado ali, para o `material.visible`.
   */
  kSyncShadowSideBit0 = 1 << 2,
  /** Segundo bit do lado da face (ver {@link kSyncShadowSideBit0}). */
  kSyncShadowSideBit1 = 1 << 3,
  /**
   * `object.frustumCulled` CRU deste frame (SPEC-0332) — o do passe principal.
   *
   * Não é o {@link kNodeFrustumCulled}: aquele é do passe de sombra e exclui o
   * `InstancedMesh` de propósito. Este é o valor que o `_projectObject` lê.
   */
  kSyncFrustumCulled = 1 << 4,
  /**
   * O nó tem algo que a projeção nativa NÃO reproduz (SPEC-0332): `Group` com
   * `renderOrder` (vira o `groupOrder` dos descendentes), `LOD`, `ClippingGroup`
   * ou `BundleGroup`. Alcançado na travessia, a projeção do frame é RECUSADA e
   * o `three` projeta — recusa, nunca aproximação.
   */
  kSyncMainUnsupported = 1 << 5,
};

/** Deslocamento dos dois bits de lado dentro de {@link kSyncFlags}. */
constexpr uint32_t kSyncShadowSideShift = 2;
/** Máscara dos dois bits de lado, já deslocada para a direita. */
constexpr uint32_t kSyncShadowSideMask = 0x3;

/**
 * Lado da face com que o passe de SOMBRA desenha o caster.
 *
 * Não é o `material.side` cru: é o lado EFETIVO do passe de sombra, com a
 * inversão do `three` já aplicada (`Renderer.js`, no caminho de
 * `isShadowPassMaterial`:
 * `overrideMaterial.side = material.shadowSide ?? _shadowSide[material.side]`,
 * com `_shadowSide = { Front → Back, Back → Front, Double → Double }`). Quem
 * resolve a tabela é o JS, o único lado que enxerga o material; aqui chega o
 * resultado. É a premissa 4 do contrato do `three` (SPEC-0246).
 *
 * `kShadowSideBack` é o valor 0 de propósito: é o lado de um material
 * `FrontSide`, que é o caso comum, então um campo zerado (nó sem material,
 * slot recém-nascido) já descreve o que a maioria esmagadora dos casters quer.
 */
enum ShadowSide : uint8_t {
  /** Material `FrontSide` — o `three` inverte, e a profundidade sai do lado de trás. */
  kShadowSideBack = 0,
  /** Material `BackSide` — invertido, desenha o lado da frente. */
  kShadowSideFront = 1,
  /** Material `DoubleSide` — o `three` NÃO inverte, e desenha os dois lados. */
  kShadowSideDouble = 2,
  /**
   * Lado que o passe nativo não sabe reproduzir: valor de `side` fora da
   * tabela, ou materiais de um mesmo nó discordando entre si.
   *
   * Existe para o gate RECUSAR o frame, nunca para aproximar. É a assimetria
   * do M1: recusar custa os milissegundos do marco, aceitar errado custa a
   * imagem.
   */
  kShadowSideUnsupported = 3,
};

/**
 * Bits de {@link NodeDesc::flags} — a autoria estática de um nó, espelhada uma
 * vez no `build`.
 *
 * São flags e não `bool` soltos porque atravessam a ponte empacotados num
 * float só: um campo novo aqui não renumera o layout de construção.
 *
 * 16 bits: os motivos de recusa do gate (SPEC-0245, E3) levaram a lista a nove
 * bits. Todos os valores cabem exatos num `float32`, que é como eles viajam.
 */
enum NodeFlag : uint16_t {
  /**
   * `castShadow` como o AUTOR deixou (nó/JSON/Inspector), não como o filtro
   * angular o deixou no frame. A distinção é o contrato da SPEC-0197: o filtro
   * só pode TIRAR sombra de quem tinha, nunca dar a quem o autor desligou — e
   * quem reaplica o filtro aqui é o enumerador, então o que ele precisa
   * receber é o teto, não o resultado.
   */
  kNodeCastShadow = 1 << 0,
  /**
   * Fica FORA do filtro angular: malha skinada (o bounding sphere da geometria
   * mente com o rig) e `InstancedMesh` (o bounding sphere descreve uma
   * instância, não o conjunto). Espelha a exceção de `ShadowCasterCulling.ts`.
   */
  kNodeSkipAngularCull = 1 << 1,
  /** `frustumCulled` do objeto: quando desligado, nenhum frustum o corta. */
  kNodeFrustumCulled = 1 << 2,
  /**
   * É malha desenhável: `isMesh` com geometria.
   *
   * O `material.visible` NÃO entra aqui — ele mudou de canal no passo 2
   * (SPEC-0245) e viaja por frame em {@link kSyncMaterialVisible}. O que fica
   * neste bit é só o que não muda: um `Group` nunca vira malha.
   */
  kNodeDrawable = 1 << 3,
  /**
   * Malha skinada. O bounding sphere mente com o rig, e o passe nativo não
   * aplica o esqueleto — é motivo de RECUSA do gate (SPEC-0245, E3).
   */
  kNodeSkinned = 1 << 4,
  /**
   * `InstancedMesh`. O registro de geometria descreve UMA instância; desenhar
   * por ele deixaria de fora todas as outras. Motivo de recusa.
   */
  kNodeInstanced = 1 << 5,
  /**
   * Material em ARRAY. A RenderList do `three` gera um item por grupo da
   * geometria, e o registro desenha a geometria inteira de uma vez — as duas
   * contagens divergem e o desenho sai errado. Motivo de recusa.
   */
  kNodeMaterialArray = 1 << 6,
  /**
   * Recorte alfa (`alphaTest > 0` ou `alphaMap`). O `three` COPIA isso para o
   * material do passe de sombra, então a silhueta da sombra é recortada — o
   * passe nativo é depth-only e não amostra textura. Motivo de recusa.
   */
  kNodeAlphaClip = 1 << 7,
  /**
   * Material com `positionNode` (deslocamento de vértice em TSL). O `three`
   * também o copia para o passe de sombra; a casca de contorno do engine tem
   * um. Reproduzi-lo exigiria compilar o nó em C++. Motivo de recusa.
   */
  kNodePositionNode = 1 << 8,
  /**
   * Passe principal (SPEC-0332): `Mesh`/`Line`/`Points` com geometria e SEM
   * esfera própria — o culling e o `z` de ordenação saem da esfera da
   * geometria, em C++.
   */
  kNodeMainCull = 1 << 9,
  /**
   * Passe principal: entra na lista quando visível, e o JS decide o culling —
   * `Sprite`, `InstancedMesh`, `SkinnedMesh`, `BatchedMesh` (a esfera que o
   * `three` usa é a do OBJETO, não a da geometria que o espelho tem).
   */
  kNodeMainJsCull = 1 << 10,
  /** Luz: o `_projectObject` a empurra para a lista de luzes quando visível. */
  kNodeLight = 1 << 11,
  /** Valor INICIAL de {@link kSyncMainUnsupported} (depois chega por frame). */
  kNodeMainUnsupported = 1 << 12,
  /** Valor INICIAL de {@link kSyncFrustumCulled} (depois chega por frame). */
  kNodeMainFrustumCulled = 1 << 13,
  /**
   * Vento da engine (SPEC-0795): `InstancedMesh` cujo `positionNode` é a fórmula conhecida
   * (`userData.cortexWind`), marcado no lugar de {@link kNodePositionNode}. O passe nativo o desenha
   * com vento quando o host tem os parâmetros do nó; sem eles, o caster sai da lista (ADR-0809).
   */
  kNodeWind = 1 << 14,
  /**
   * Água Gerstner (SPEC-0810): malha com o material `cortexWaterSurface`, marcada no lugar de
   * {@link kNodePositionNode}. O passe nativo a desenha com o Gerstner quando o host tem os parâmetros do
   * nó; sem eles (ou instanciada / com recorte), o caster sai da lista. É o último bit livre das flags.
   */
  kNodeWater = 1 << 15,
};

/** Bits de {@link SceneMirror::mainFrameFlags} — o estado do passe principal por frame. */
enum MainFrameFlag : uint8_t {
  kMainFrustumCulled = 1 << 0,
  kMainUnsupported = 1 << 1,
};

}  // namespace scene
