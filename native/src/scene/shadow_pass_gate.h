// Gate de recusa do passe de sombra nativo (SPEC-0245, E3 do passo 2).
//
// Antes de desenhar qualquer coisa, o sistema precisa saber QUANDO NÃO PODE
// ASSUMIR. Recusar significa que o `three` mantém o passe de sombra dele e
// tudo segue como hoje — o princípio do M1: **recusar em vez de aproximar**.
//
// A assimetria importa. Aceitar por engano é sombra errada ou sombra faltando
// na imagem do jogador, descoberta tarde e difícil de rastrear; recusar por
// engano é só não ganhar os milissegundos deste marco, e aparece no log. Por
// isso todo caso duvidoso recusa.
//
// A unidade é PURA — sem wgpu, sem NAPI — e é por isso que a consulta ao
// registro de geometria entra por um ponteiro de função: o `GeometryRegistry`
// arrasta `webgpu.h`, e depender dele aqui tiraria o gate do harness
// `cortex_host_tests`, que é justamente onde cada condição é exercitada.
#pragma once

#include <cstdint>
#include <vector>

#include "scene_mirror.h"

namespace scene {

/**
 * Por que o passe nativo NÃO pode assumir o frame.
 *
 * A ordem é a de prioridade do relato: os dois primeiros são fatos do frame
 * inteiro, o resto é por caster. {@link kNone} = aceito.
 */
enum class ShadowGateRefusal : uint8_t {
  kNone = 0,
  /**
   * A cena do `three` tem mais (ou menos) nós que o espelho.
   *
   * O espelho é montado uma vez no `install` e não cresce (SPEC-0234), então
   * um nó criado depois dele NÃO EXISTE do lado nativo. Enquanto o `three`
   * desenhava a sombra isso era erro de contagem; com o passe nativo no lugar
   * dele vira **sombra faltando**, porque ninguém mais desenha o que o C++ não
   * vê. Medido no kart-racer: 977 nós na cena contra 975 no espelho.
   */
  kNodeCountDivergence,
  /**
   * `renderer.shadowMap.type === VSMShadowMap`.
   *
   * Com VSM a RT de COR do shadow map importa, e desligar o passe do `three`
   * (E6) é o que deixa de limpá-la. Com PCF/PCFSoft ela é irrelevante — mas o
   * tipo é configurável, então é guarda e não suposição.
   */
  kVsmShadowMap,
  /**
   * Caster skinado: o bounding sphere mente com o rig e o passe não aplica o
   * esqueleto. Desde a SPEC-0690 (ADR-0691) ele NÃO recusa mais: sai da lista
   * do desenho e conta em {@link ShadowGateResult::excludedCasters}. O valor
   * fica no enum porque o JS indexa os motivos pela posição.
   */
  kSkinnedCaster,
  /**
   * `InstancedMesh` cujas matrizes de instância o host NÃO tem
   * ({@link InstancePresence}). Com elas o passe desenha o lote instanciado
   * (SPEC-0289); sem elas desenharia uma instância só, na origem do lote.
   */
  kInstancedCaster,
  /**
   * Material em array: a RenderList do `three` gera um item POR GRUPO da
   * geometria, e o registro desenha a geometria inteira. `GeometryEntry` não
   * guarda `drawRange` nem grupos, então não há o que aproximar.
   */
  kMaterialArray,
  /** `alphaTest > 0` ou `alphaMap`: o `three` copia o recorte para o passe de sombra. */
  kAlphaClip,
  /**
   * `positionNode`: deslocamento de vértice que o passe depth-only não reproduz. Desde a SPEC-0810 (ADR-0809) ele
   * NÃO recusa mais: o caster sai da lista e conta em {@link ShadowGateResult::excludedCasters}, como o skinado. O
   * valor fica no enum porque o JS indexa os motivos pela posição.
   */
  kPositionNode,
  /** A geometria do caster não está no `GeometryRegistry` — não há o que desenhar. */
  kGeometryMissing,
  /**
   * O lado da face do passe de sombra não é reproduzível
   * ({@link kShadowSideUnsupported}).
   *
   * Acontece quando `material.side` (ou `material.shadowSide`) tem um valor
   * fora da tabela que o `three` usa no passe de sombra, ou quando os
   * materiais de um mesmo nó discordam entre si. Desenhar assim seria escrever
   * a profundidade da face errada — acne, peter-panning ou sombra faltando —,
   * e isso aparece como artefato visual, nunca como erro. Recusar é o lado
   * seguro (SPEC-0245, premissa 4 da SPEC-0246).
   */
  kUnsupportedSide,
  /**
   * A geometria foi registrada com `position` fora de `float32x3` (ADR-0692): o
   * pipeline do passe de sombra só lê esse formato. Motivo próprio para não se
   * confundir com {@link kGeometryMissing}, que é "ainda não subiu". Vem no FIM
   * do enum porque o JS indexa os motivos pela posição.
   */
  kPositionNotFloat32x3,
};

/**
 * Quantos valores {@link ShadowGateRefusal} existem, incluindo
 * {@link ShadowGateRefusal::kNone} — é o tamanho de {@link
 * ShadowGateResult::counts}.
 *
 * Tem de acompanhar o enum. Errar para menos não dá erro de compilação: a
 * contagem do último motivo cai FORA do array, em cima do campo seguinte, e o
 * gate passa a relatar número inventado.
 */
constexpr int kShadowGateRefusalCount = 11;

/** Fatos do frame inteiro, que só o JS enxerga. */
struct ShadowGateFrame {
  /**
   * Nós que a cena do `three` tem AGORA (contados no JS).
   *
   * Negativo = "não medido neste frame"; o gate então pula a checagem de
   * divergência em vez de recusar por um número que não existe.
   */
  int32_t sceneNodeCount = -1;
  /** `renderer.shadowMap.type === VSMShadowMap`. */
  bool vsmShadowMap = false;
};

/**
 * Consulta ao registro de geometria, injetada para a unidade ficar pura.
 *
 * `nullptr` significa "não há registro para consultar", e aí toda geometria
 * conta como ausente — recusa, que é o lado seguro.
 */
using GeometryPresence = bool (*)(int32_t geometryId, void* userData);

/**
 * A geometria foi recusada pelo registro por formato de `position` (ADR-0692)?
 * Só é perguntado para geometria NÃO registrada. `nullptr` = não há a quem
 * perguntar, e toda geometria ausente conta como {@link
 * ShadowGateRefusal::kGeometryMissing} — o comportamento anterior.
 */
using PositionFormatRefused = bool (*)(int32_t geometryId, void* userData);

/**
 * O host tem as matrizes de instância deste nó (SPEC-0289)? `nullptr` = não há
 * a quem perguntar, e todo `InstancedMesh` recusa — o comportamento anterior.
 */
using InstancePresence = bool (*)(int32_t node, void* userData);

/**
 * O host tem o recorte alfa (textura + UV + `alphaTest`) deste nó (SPEC-0642)?
 * `nullptr` = não há a quem perguntar, e todo caster com recorte recusa — o
 * comportamento anterior.
 */
using AlphaClipPresence = bool (*)(int32_t node, void* userData);

/**
 * O host tem os parâmetros do vento deste nó (SPEC-0795)? `nullptr` = não há a quem perguntar, e
 * todo caster marcado com {@link kNodeWind} recusa como `position-node` — o comportamento anterior.
 */
using WindPresence = bool (*)(int32_t node, void* userData);

/**
 * O host tem os parâmetros da água deste nó (SPEC-0810)? `nullptr` = não há a quem perguntar, e todo caster marcado
 * com {@link kNodeWater} sai da lista.
 */
using WaterPresence = bool (*)(int32_t node, void* userData);

/** Veredito do gate, com o que basta para explicá-lo no log. */
struct ShadowGateResult {
  bool accepted = false;
  /** Primeiro motivo por ordem de prioridade; {@link ShadowGateRefusal::kNone} se aceito. */
  ShadowGateRefusal reason = ShadowGateRefusal::kNone;
  /** Quantos objetos caíram em {@link reason}. */
  int32_t offenders = 0;
  /**
   * Contagem por motivo, indexada pelo valor de {@link ShadowGateRefusal}.
   *
   * Todos os motivos são contados, não só o primeiro: um caster pode ser
   * skinado E ter recorte alfa, e saber quantos objetos caem em cada condição
   * é o que diz se a recusa é uma malha isolada ou a cena inteira.
   */
  int32_t counts[kShadowGateRefusalCount] = {};
  /** Casters distintos recusados (um caster com dois motivos conta uma vez). */
  int32_t refusedCasters = 0;
  /** Casters avaliados, incluindo os excluídos. */
  int32_t totalCasters = 0;
  /**
   * Casters tirados da lista do desenho: skinados (SPEC-0690) e com deslocamento de vértice que o host não
   * reproduz (SPEC-0810). Não recusam a cascata, só não projetam sombra no passe nativo.
   */
  int32_t excludedCasters = 0;
  /**
   * Primeiro caster (na ordem do enumerador) que caiu em {@link reason}, ou
   * -1 quando o motivo é do frame inteiro ou o gate aceitou (SPEC-0289).
   *
   * Existe para o relato dizer QUAL objeto recusou: uma contagem sozinha não
   * distingue "LOD recém-carregado" de "colisão invisível permanente", e é essa
   * diferença que decide a correção.
   */
  int32_t firstOffender = -1;
};

/**
 * Decide se o passe nativo pode assumir o frame.
 *
 * @param mirror    espelho já atualizado no frame
 * @param casters   saída do {@link ShadowCasterEnumerator}
 * @param frame     fatos do frame que só o JS enxerga
 * @param presence  consulta ao registro de geometria (ver {@link GeometryPresence})
 * @param userData  repassado a `presence` e `instances` sem ser tocado
 * @param instances consulta às matrizes de instância (ver {@link InstancePresence})
 * @param alphaClip consulta ao recorte alfa do host (ver {@link AlphaClipPresence})
 * @param drawList  opcional: recebe os casters que seguem para o desenho (sem
 *                  os excluídos), na ordem do enumerador; é limpa antes
 * @param positionRefused consulta ao formato recusado (ver {@link PositionFormatRefused})
 * @param wind      consulta ao vento do host (ver {@link WindPresence})
 * @param water     consulta à água do host (ver {@link WaterPresence})
 */
ShadowGateResult evaluateShadowPassGate(const SceneMirror& mirror,
                                        const std::vector<NodeIndex>& casters,
                                        const ShadowGateFrame& frame, GeometryPresence presence,
                                        void* userData, InstancePresence instances = nullptr,
                                        AlphaClipPresence alphaClip = nullptr,
                                        std::vector<NodeIndex>* drawList = nullptr,
                                        PositionFormatRefused positionRefused = nullptr,
                                        WindPresence wind = nullptr, WaterPresence water = nullptr);

/** Nome do motivo, para o relato por log sair legível sem depurador. */
const char* shadowGateRefusalName(ShadowGateRefusal reason);

}  // namespace scene
