// Ver shadow_pass_gate.h (SPEC-0245, E3 do passo 2).
#include "shadow_pass_gate.h"

namespace scene {
namespace {

/** Marca o motivo e devolve `true`, para o chamador somar o caster uma vez só. */
bool marcar(ShadowGateResult& r, ShadowGateRefusal reason) {
  r.counts[static_cast<size_t>(reason)] += 1;
  return true;
}

/**
 * Motivos por caster, na ordem de prioridade do relato.
 *
 * A lista é percorrida inteira por caster (não para no primeiro): um objeto
 * instanciado sem lote que também tem recorte alfa ausente aparece nas duas
 * contagens, e é isso que permite ler do log se tirar uma condição bastaria
 * para o gate aceitar. O skinado (SPEC-0690) e o deslocamento sem suporte
 * (`positionNode`, SPEC-0810) não entram aqui: são excluídos antes de qualquer
 * motivo e só contam em `excludedCasters`.
 */
const ShadowGateRefusal kPerCasterOrder[] = {
    ShadowGateRefusal::kInstancedCaster, ShadowGateRefusal::kMaterialArray,
    ShadowGateRefusal::kAlphaClip,       ShadowGateRefusal::kGeometryMissing,
    ShadowGateRefusal::kPositionNotFloat32x3,
    ShadowGateRefusal::kUnsupportedSide,
};

/** `true` quando o caster cai em `reason` — o mesmo critério do laço do gate. */
bool instanciasAusentes(const SceneMirror& mirror, NodeIndex index, InstancePresence instances,
                       void* userData) {
  return mirror.hasFlag(index, kNodeInstanced) &&
         (instances == nullptr || !instances(static_cast<int32_t>(index), userData));
}

/** Recorte alfa que o host não tem (SPEC-0642): com ele, o passe desenha o recorte. */
bool recorteAusente(const SceneMirror& mirror, NodeIndex index, AlphaClipPresence alphaClip,
                    void* userData) {
  return mirror.hasFlag(index, kNodeAlphaClip) &&
         (alphaClip == nullptr || !alphaClip(static_cast<int32_t>(index), userData));
}

/** As consultas ao host que o gate recebe, juntas para não crescer cada assinatura. */
struct Consultas {
  GeometryPresence presence;
  InstancePresence instances;
  AlphaClipPresence alphaClip;
  PositionFormatRefused positionRefused;
  void* userData;
  WindPresence wind;
  WaterPresence water;
};

/** Pergunta ao host pelo nó; sem consulta, a resposta é "não tem". */
bool hostTem(bool (*consulta)(int32_t, void*), NodeIndex index, void* userData) {
  return consulta != nullptr && consulta(static_cast<int32_t>(index), userData);
}

/**
 * Deslocamento de vértice que o passe não reproduz: `positionNode` qualquer, o vento da engine (SPEC-0795) sem os
 * parâmetros no host, ou a água (SPEC-0810) sem os parâmetros — ou num nó instanciado / com recorte, que a variante
 * da água não desenha. Nunca a sombra parada de uma árvore que balança.
 */
bool deslocamentoAusente(const SceneMirror& mirror, NodeIndex index, const Consultas& c) {
  if (mirror.hasFlag(index, kNodePositionNode)) return true;
  if (mirror.hasFlag(index, kNodeWind) && !hostTem(c.wind, index, c.userData)) return true;
  if (!mirror.hasFlag(index, kNodeWater)) return false;
  return !hostTem(c.water, index, c.userData) || mirror.hasFlag(index, kNodeInstanced) ||
         mirror.hasFlag(index, kNodeAlphaClip);
}

/**
 * O caster fica fora do passe nativo, sem recusar: skinado (SPEC-0690, ADR-0691) ou com deslocamento que o host não
 * reproduz (SPEC-0810, ADR-0809). Recusar por um deles devolveria o passe da cena INTEIRA ao `three`.
 */
bool excludedFromShadowPass(const SceneMirror& mirror, NodeIndex index, const Consultas& c) {
  return mirror.hasFlag(index, kNodeSkinned) || deslocamentoAusente(mirror, index, c);
}

/** Por que a geometria do caster não serve, ou {@link ShadowGateRefusal::kNone}. */
ShadowGateRefusal motivoDaGeometria(const SceneMirror& mirror, NodeIndex index,
                                    const Consultas& c) {
  // Sem registro para consultar, TODA geometria conta como ausente: é o lado
  // seguro, e é o estado real antes de o registro preguiçoso (E2) encher.
  const int32_t geometry = mirror.geometryId(index);
  if (geometry == kNoGeometry) return ShadowGateRefusal::kGeometryMissing;
  if (c.presence != nullptr && c.presence(geometry, c.userData)) return ShadowGateRefusal::kNone;
  // Não registrada: o registro pode tê-la recusado pelo formato (ADR-0692).
  if (c.positionRefused != nullptr && c.positionRefused(geometry, c.userData)) {
    return ShadowGateRefusal::kPositionNotFloat32x3;
  }
  return ShadowGateRefusal::kGeometryMissing;
}

bool caiNoMotivo(const SceneMirror& mirror, NodeIndex index, ShadowGateRefusal reason,
                 const Consultas& c) {
  void* userData = c.userData;
  // O excluído não está na lista do desenho, então não é ofensor de nada.
  if (excludedFromShadowPass(mirror, index, c)) return false;
  switch (reason) {
    case ShadowGateRefusal::kInstancedCaster:
      return instanciasAusentes(mirror, index, c.instances, userData);
    case ShadowGateRefusal::kMaterialArray: return mirror.hasFlag(index, kNodeMaterialArray);
    case ShadowGateRefusal::kAlphaClip: return recorteAusente(mirror, index, c.alphaClip, userData);
    case ShadowGateRefusal::kGeometryMissing:
    case ShadowGateRefusal::kPositionNotFloat32x3:
      return motivoDaGeometria(mirror, index, c) == reason;
    case ShadowGateRefusal::kUnsupportedSide:
      return mirror.shadowSide(index) == kShadowSideUnsupported;
    default: return false;  // motivo do frame inteiro: não há caster a apontar
  }
}

/**
 * Primeiro caster que caiu em `reason` (SPEC-0289). Só roda quando o gate
 * recusa por motivo de caster, então o caminho aceito não paga nada.
 */
int32_t primeiroOfensor(const SceneMirror& mirror, const std::vector<NodeIndex>& casters,
                        ShadowGateRefusal reason, const Consultas& c) {
  if (reason == ShadowGateRefusal::kNone) return -1;
  for (const NodeIndex index : casters) {
    if (caiNoMotivo(mirror, index, reason, c)) {
      return static_cast<int32_t>(index);
    }
  }
  return -1;
}

}  // namespace

const char* shadowGateRefusalName(ShadowGateRefusal reason) {
  switch (reason) {
    case ShadowGateRefusal::kNone: return "aceito";
    case ShadowGateRefusal::kNodeCountDivergence: return "divergencia-de-nos";
    case ShadowGateRefusal::kVsmShadowMap: return "vsm";
    case ShadowGateRefusal::kSkinnedCaster: return "skinned";
    case ShadowGateRefusal::kInstancedCaster: return "instanced";
    case ShadowGateRefusal::kMaterialArray: return "material-em-array";
    case ShadowGateRefusal::kAlphaClip: return "recorte-alfa";
    case ShadowGateRefusal::kPositionNode: return "position-node";
    case ShadowGateRefusal::kGeometryMissing: return "geometria-ausente";
    case ShadowGateRefusal::kUnsupportedSide: return "lado-nao-reproduzivel";
    case ShadowGateRefusal::kPositionNotFloat32x3: return "posicao-nao-float32x3";
  }
  return "desconhecido";
}

ShadowGateResult evaluateShadowPassGate(const SceneMirror& mirror,
                                        const std::vector<NodeIndex>& casters,
                                        const ShadowGateFrame& frame, GeometryPresence presence,
                                        void* userData, InstancePresence instances,
                                        AlphaClipPresence alphaClip,
                                        std::vector<NodeIndex>* drawList,
                                        PositionFormatRefused positionRefused, WindPresence wind,
                                        WaterPresence water) {
  const Consultas consultas{presence, instances, alphaClip, positionRefused, userData, wind, water};
  ShadowGateResult r;
  r.totalCasters = static_cast<int32_t>(casters.size());
  if (drawList) {
    drawList->clear();
    drawList->reserve(casters.size());
  }

  // --- Fatos do frame inteiro ---------------------------------------------
  // A divergência vale mesmo sem caster nenhum: o nó que falta no espelho pode
  // ser exatamente o que projetaria a sombra que sumiria.
  if (frame.sceneNodeCount >= 0) {
    // VIVOS, e não slots: um nó removido vira lápide no lugar (mudar o índice
    // dos outros custaria reapontar o `matrixWorld` de todo mundo), mas para o
    // `three` ele não existe mais.
    const auto mirrorCount = static_cast<int32_t>(mirror.liveCount());
    if (frame.sceneNodeCount != mirrorCount) {
      const int32_t diff = frame.sceneNodeCount - mirrorCount;
      r.counts[static_cast<size_t>(ShadowGateRefusal::kNodeCountDivergence)] =
          diff < 0 ? -diff : diff;
    }
  }
  if (frame.vsmShadowMap) r.counts[static_cast<size_t>(ShadowGateRefusal::kVsmShadowMap)] = 1;

  // --- Um caster de cada vez ----------------------------------------------
  for (const NodeIndex index : casters) {
    // Skinado e deslocamento sem suporte saem da lista ANTES dos outros motivos (SPEC-0690, SPEC-0810): recusar
    // por um deles tiraria a CSM nativa inteira (o player está sempre na cascata 0; um rio derrubou o INFERNO de
    // 75 para 12 fps). Ele não é desenhado, então nada mais dele é julgado.
    if (excludedFromShadowPass(mirror, index, consultas)) {
      r.excludedCasters += 1;
      continue;
    }
    if (drawList) drawList->push_back(index);
    bool refused = false;
    if (instanciasAusentes(mirror, index, instances, userData)) {
      refused = marcar(r, ShadowGateRefusal::kInstancedCaster);
    }
    if (mirror.hasFlag(index, kNodeMaterialArray)) {
      refused = marcar(r, ShadowGateRefusal::kMaterialArray);
    }
    if (recorteAusente(mirror, index, alphaClip, userData)) {
      refused = marcar(r, ShadowGateRefusal::kAlphaClip);
    }
    const ShadowGateRefusal geometria = motivoDaGeometria(mirror, index, consultas);
    if (geometria != ShadowGateRefusal::kNone) refused = marcar(r, geometria);
    // O lado da face vem resolvido do JS (ver `ShadowSide`). O que o passe
    // nativo sabe desenhar são os três valores da tabela do `three`; qualquer
    // outro recusa, em vez de virar um `cullMode` aproximado.
    if (mirror.shadowSide(index) == kShadowSideUnsupported) {
      refused = marcar(r, ShadowGateRefusal::kUnsupportedSide);
    }

    if (refused) r.refusedCasters += 1;
  }

  // --- Veredito ------------------------------------------------------------
  if (r.counts[static_cast<size_t>(ShadowGateRefusal::kNodeCountDivergence)] > 0) {
    r.reason = ShadowGateRefusal::kNodeCountDivergence;
  } else if (r.counts[static_cast<size_t>(ShadowGateRefusal::kVsmShadowMap)] > 0) {
    r.reason = ShadowGateRefusal::kVsmShadowMap;
  } else {
    for (const ShadowGateRefusal reason : kPerCasterOrder) {
      if (r.counts[static_cast<size_t>(reason)] > 0) {
        r.reason = reason;
        break;
      }
    }
  }
  r.accepted = r.reason == ShadowGateRefusal::kNone;
  r.offenders = r.counts[static_cast<size_t>(r.reason)];
  r.firstOffender = primeiroOfensor(mirror, casters, r.reason, consultas);
  return r;
}

}  // namespace scene
