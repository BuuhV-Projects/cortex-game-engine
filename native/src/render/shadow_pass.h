// Passe de sombra nativo, depth-only (SPEC-0245, E5 do passo 2 — M6).
//
// Desenha os casters enumerados em C++ direto na `ShadowDepthTexture` da
// cascata, no lugar do passe que o `three` faz em JS. Três decisões o separam
// de uma pass qualquer, e todas as três foram medidas antes de virar código:
//
//  - **sem attachment de cor.** O passe é depth-only: o `three` já usa um
//    `overrideMaterial` único e não lê a cor do shadow map com PCF/PCFSoft.
//  - **o alvo vem por IDENTIDADE**, do `shadow.map.depthTexture` que o JS
//    entrega. Identificar alvo por dimensão custou dois dias no M5 (SPEC-0241)
//    e acabou desenhando na textura errada — aqui nada é adivinhado.
//  - **`cullMode` POR CASTER**, derivado do `side` do material. O `three`
//    inverte o lado da face no passe de sombra (`_shadowSide`:
//    `FrontSide → BackSide`, `BackSide → FrontSide`,
//    `DoubleSide → DoubleSide`). Com `Back` fixo, a profundidade de um caster
//    `FrontSide` sairia da face errada — acne e peter-panning; com `Front`
//    fixo, um caster `DoubleSide` (folhagem, na prática) perde a auto-sombra
//    que o `three` desenha sem culling nenhum. É a premissa 4 do contrato do
//    `three` (SPEC-0246): se ele mudar a tabela, o teste quebra antes da
//    imagem.
//
// Diagnóstico: `CORTEX_SHADOW_PASS_LOG=1` imprime no stderr as primeiras
// chamadas com alvo, formato e quantos casters entraram. É a única forma de
// responder "o nativo assumiu, e desenhou o quê?" numa máquina de campo, onde
// não há depurador — o lado JS relata a decisão, este lado relata o desenho.
#pragma once

#include <cstdint>

#include <webgpu/webgpu.h>

#include "alpha_clip_store.h"
#include "shadow_math.h"
#include "shadow_pass_status.h"
#include "water_store.h"
#include "wind_store.h"

struct HostGpu;

namespace render {

/** Um caster a desenhar: geometria registrada + matriz de mundo. */
struct ShadowDrawItem {
  uint32_t geometryId = 0;
  /**
   * Como cortar a face deste caster (ver {@link shadowCullMode}).
   *
   * Vem por item, e não do pipeline, porque o lado é do MATERIAL: numa mesma
   * cena convivem `FrontSide` (a maioria), `DoubleSide` (folhagem) e
   * `BackSide`. O passe agrupa os itens por `cullMode` para trocar de pipeline
   * o mínimo possível.
   */
  ShadowCull cullMode = ShadowCull::kFront;
  /**
   * Matriz de mundo, coluna-maior, em DOUBLE.
   *
   * Double até o último momento possível: a multiplicação `viewProj × model`
   * acontece aqui, em `double`, e só o resultado vira `float`. Degradar antes
   * é o caminho conhecido para as bandas da SPEC-0234 — numa cidade de
   * centenas de metros o `float32` perde dígitos suficientes para a
   * profundidade da sombra ganhar degraus.
   */
  double model[16] = {};
  /**
   * Matrizes por instância (`InstancedMesh`, SPEC-0289), do
   * `InstanceBufferStore`; `nullptr` = malha comum, uma instância.
   */
  WGPUBuffer instanceBuffer = nullptr;
  /** Quantas instâncias desenhar; 1 para malha comum. */
  uint32_t instanceCount = 1;
  /**
   * Recorte alfa do nó (SPEC-0642), do `AlphaClipStore`; `nullptr` = depth-only.
   * Com ele o caster vai para a variante com fragmento que descarta pela textura.
   */
  const AlphaClipEntry* alphaClip = nullptr;
  /**
   * Vento do nó (SPEC-0795), do `WindStore`; `nullptr` = sem vento. Só vale com `instanceBuffer`:
   * o caster vai para a variante instanciada com vento.
   */
  const WindParams* wind = nullptr;
  /**
   * Água do nó (SPEC-0810), do `WaterStore`; `nullptr` = não é água. Só malha comum sem recorte (o gate exclui o
   * resto): o caster vai para a variante com o Gerstner no vértice.
   */
  const WaterParams* water = nullptr;
};

/**
 * Abre uma pass depth-only em `alvoProfundidade` (limpando-a) e desenha os
 * casters.
 *
 * `alvoProfundidade` é reaquirida por frame por quem chama, nunca cacheada
 * aqui: o `three` recria a textura quando a dimensão do shadow map muda, e um
 * handle guardado passaria a apontar para um recurso morto.
 *
 * O status separa os casos que antes saíam todos como 0 (SPEC-0690):
 *  - lista vazia, ou só de lotes com `instanceCount == 0`: o alvo é LIMPO
 *    (pass sem draws) e o status é `kClearedEmpty`;
 *  - algum item sem geometria no registro, ou falha de pipeline/uniforme:
 *    `kNotReady`, 0 desenhados e NADA submetido (o alvo fica como estava);
 *  - o resto: `kOk`, com quantos itens foram desenhados.
 */
// `projection` + `view` (16 doubles each, optional): the sun's single map draws with the
// three's own float order instead of the double `viewProjection` (SPEC-0545, see
// `shadowCasterMatrices`); `nullptr` keeps the CSM path.
ShadowPassResult drawShadowCasters(HostGpu* gpu, WGPUTexture alvoProfundidade,
                                   const double viewProjection[16], const ShadowDrawItem* itens,
                                   uint32_t total, const double* projection = nullptr,
                                   const double* view = nullptr);

}  // namespace render
