// Testes do cortex.json do host (ADR-0126 + gate de telemetria do TDR-0004):
// id/name com fallback e o `debug` que autoriza o perf-log no export --debug.
#include <cstdio>

#include "../src/core/game_config.h"
#include "harness.h"

namespace tests {

namespace {

void writeFile(const char* path, const char* content) {
  FILE* f = std::fopen(path, "wb");
  if (!f) return;
  std::fputs(content, f);
  std::fclose(f);
}

}  // namespace

void testGameConfig() {
  // Completo, com debug:true (export --debug).
  writeFile("cortex.json", "{\n  \"id\": \"cute-rush\",\n  \"name\": \"Cute Rush\",\n  \"debug\": true\n}\n");
  core::GameConfig cfg = core::loadGameConfig("./", "fallback");
  CHECK(cfg.id == "cute-rush");
  CHECK(cfg.name == "Cute Rush");
  CHECK(cfg.debug == true);

  // Sem debug (export release) → false.
  writeFile("cortex.json", "{ \"id\": \"cute-rush\" }\n");
  cfg = core::loadGameConfig("./", "fallback");
  CHECK(cfg.debug == false);
  CHECK(cfg.name == "cute-rush");  // name ausente cai no id

  // `debug` com valor não-true não liga (defensivo).
  writeFile("cortex.json", "{ \"id\": \"x\", \"debug\": \"true\" }\n");
  CHECK(core::loadGameConfig("./", "fb").debug == false);

  // ── App id da Steam (ADR-0174) ────────────────────────────────────────────
  // Espelha `steamAppIdOf` de native/scripts/game-config.mjs: se a regra mudar
  // num lado, mude no outro — o export valida e o host consome o MESMO campo.

  // Número cru, como o Studio grava.
  writeFile("cortex.json", "{ \"id\": \"x\", \"steamAppId\": 480 }\n");
  CHECK(core::loadGameConfig("./", "fb").steamAppId == 480u);

  // Entre aspas: erro provável de quem edita o JSON à mão — toleramos.
  writeFile("cortex.json", "{ \"id\": \"x\", \"steamAppId\": \"480\" }\n");
  CHECK(core::loadGameConfig("./", "fb").steamAppId == 480u);

  // Ausente → kNoSteamAppId: o jogo abre normalmente, só sem Steam.
  writeFile("cortex.json", "{ \"id\": \"x\" }\n");
  CHECK(core::loadGameConfig("./", "fb").steamAppId == core::kNoSteamAppId);

  // Não-numérico e vazio não viram id.
  writeFile("cortex.json", "{ \"id\": \"x\", \"steamAppId\": \"abc\" }\n");
  CHECK(core::loadGameConfig("./", "fb").steamAppId == core::kNoSteamAppId);
  writeFile("cortex.json", "{ \"id\": \"x\", \"steamAppId\": \"\" }\n");
  CHECK(core::loadGameConfig("./", "fb").steamAppId == core::kNoSteamAppId);

  // Acima de uint32 estoura → tratado como ausente (nunca faz wrap silencioso).
  writeFile("cortex.json", "{ \"id\": \"x\", \"steamAppId\": 99999999999 }\n");
  CHECK(core::loadGameConfig("./", "fb").steamAppId == core::kNoSteamAppId);

  // SPEC-0667: escala de render do projeto; ausente, zero ou texto = não declarada.
  writeFile("cortex.json", "{ \"id\": \"x\", \"renderScale\": 1 }\n");
  CHECK(core::loadGameConfig("./", "fb").renderScale == 1.0);
  writeFile("cortex.json", "{ \"id\": \"x\", \"renderScale\": 1.5 }\n");
  CHECK(core::loadGameConfig("./", "fb").renderScale == 1.5);
  writeFile("cortex.json", "{ \"id\": \"x\", \"renderScale\": 0 }\n");
  CHECK(core::loadGameConfig("./", "fb").renderScale == core::kNoRenderScale);
  writeFile("cortex.json", "{ \"id\": \"x\", \"renderScale\": \"alto\" }\n");
  CHECK(core::loadGameConfig("./", "fb").renderScale == core::kNoRenderScale);
  writeFile("cortex.json", "{ \"id\": \"x\" }\n");
  CHECK(core::loadGameConfig("./", "fb").renderScale == core::kNoRenderScale);

  // SPEC-0835: teto de altura do alvo; ausente, zero, negativo ou texto = não declarado.
  writeFile("cortex.json", "{ \"id\": \"x\", \"maxRenderHeight\": 2160 }\n");
  CHECK(core::loadGameConfig("./", "fb").maxRenderHeight == 2160.0);
  CHECK(core::loadGameConfig("./", "fb").renderScale == core::kNoRenderScale);
  writeFile("cortex.json", "{ \"id\": \"x\", \"renderScale\": 2, \"maxRenderHeight\": 1440 }\n");
  CHECK(core::loadGameConfig("./", "fb").maxRenderHeight == 1440.0);
  CHECK(core::loadGameConfig("./", "fb").renderScale == 2.0);
  writeFile("cortex.json", "{ \"id\": \"x\", \"maxRenderHeight\": 0 }\n");
  CHECK(core::loadGameConfig("./", "fb").maxRenderHeight == core::kNoMaxRenderHeight);
  writeFile("cortex.json", "{ \"id\": \"x\", \"maxRenderHeight\": -2160 }\n");
  CHECK(core::loadGameConfig("./", "fb").maxRenderHeight == core::kNoMaxRenderHeight);
  writeFile("cortex.json", "{ \"id\": \"x\", \"maxRenderHeight\": \"4k\" }\n");
  CHECK(core::loadGameConfig("./", "fb").maxRenderHeight == core::kNoMaxRenderHeight);
  writeFile("cortex.json", "{ \"id\": \"x\" }\n");
  CHECK(core::loadGameConfig("./", "fb").maxRenderHeight == core::kNoMaxRenderHeight);

  // Convive com os outros campos, em qualquer ordem.
  writeFile("cortex.json",
            "{\n  \"steamAppId\": 3241660,\n  \"id\": \"rush\",\n  \"debug\": true\n}\n");
  cfg = core::loadGameConfig("./", "fb");
  CHECK(cfg.steamAppId == 3241660u);
  CHECK(cfg.id == "rush");
  CHECK(cfg.debug == true);

  // Arquivo ausente → fallback total.
  std::remove("cortex.json");
  cfg = core::loadGameConfig("./", "fallback");
  CHECK(cfg.id == "fallback");
  CHECK(cfg.debug == false);
  CHECK(cfg.steamAppId == core::kNoSteamAppId);
}

void testResolveRenderScale() {
  // SPEC-0667: variável > projeto > padrão; nula ou vazia conta como ausente.
  constexpr double kSemProjeto = core::kNoRenderScale;
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto) == core::kDefaultRenderScale);
  CHECK(core::resolveRenderScale("", kSemProjeto) == core::kDefaultRenderScale);
  CHECK(core::resolveRenderScale(nullptr, 1.0) == 1.0f);
  CHECK(core::resolveRenderScale("", 1.0) == 1.0f);
  CHECK(core::resolveRenderScale("1.5", 1.0) == 1.5f);
  CHECK(core::resolveRenderScale("3", kSemProjeto) == 3.0f);
  // Limites de 1 a 4, venha de onde vier.
  CHECK(core::resolveRenderScale("0", 2.0) == core::kMinRenderScale);
  CHECK(core::resolveRenderScale("9", kSemProjeto) == core::kMaxRenderScale);
  CHECK(core::resolveRenderScale(nullptr, 0.5) == core::kMinRenderScale);
  CHECK(core::resolveRenderScale(nullptr, 8.0) == core::kMaxRenderScale);

  // SPEC-0835: sem teto declarado, a altura da janela não muda nada.
  constexpr double kSemTeto = core::kNoMaxRenderHeight;
  constexpr double kTeto4k = 2160.0;
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kSemTeto, 2160) == core::kDefaultRenderScale);
  CHECK(core::resolveRenderScale(nullptr, 3.0, kSemTeto, 4320) == 3.0f);
  // Teto acima ou igual ao alvo: a escala pedida fica.
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 1080) == 2.0f);
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 720) == 2.0f);
  CHECK(core::resolveRenderScale(nullptr, 1.0, kTeto4k, 1080) == 1.0f);
  // Teto abaixo do alvo: a escala cai até caber.
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 1440) == 1.5f);
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 2160) == 1.0f);
  CHECK(core::resolveRenderScale(nullptr, 4.0, kTeto4k, 1080) == 2.0f);
  // Razão quebrada desce ao passo de 1/16 (2160/1200 = 1,8 → 1,75; 2160/1600 = 1,35 → 1,3125).
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 1200) == 1.75f);
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 1600) == 1.3125f);
  // Janela mais alta que o teto: para no piso, sem reduzir abaixo da resolução nativa.
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 2880) == core::kMinRenderScale);
  // A variável de ambiente ignora o teto; vazia conta como ausente e o teto vale.
  CHECK(core::resolveRenderScale("2", kSemProjeto, kTeto4k, 2160) == 2.0f);
  CHECK(core::resolveRenderScale("", kSemProjeto, kTeto4k, 2160) == 1.0f);
  // Altura da janela desconhecida (zero ou negativa): sem conta, sem divisão por zero.
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, 0) == core::kDefaultRenderScale);
  CHECK(core::resolveRenderScale(nullptr, kSemProjeto, kTeto4k, -1) == core::kDefaultRenderScale);
}

}  // namespace tests
