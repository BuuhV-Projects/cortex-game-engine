// Identidade do jogo lida do cortex.json ao lado do exe (ADR-0126).
// Responsabilidade única: dar ao host o ID estável (pasta de saves) e o NOME de
// exibição (título da janela) sem depender do nome do EXE — que no export é fixo
// (`launcher.exe`) e, se fosse a chave, faria jogos diferentes colidirem saves.
#pragma once

#include <cstdint>
#include <string>

namespace core {

/** App id ausente/inválido no cortex.json — o host roda sem Steam (ADR-0174). */
inline constexpr std::uint32_t kNoSteamAppId = 0;

/** `renderScale` ausente/inválido no cortex.json (SPEC-0667). */
inline constexpr double kNoRenderScale = 0.0;

/** `maxRenderHeight` ausente/inválido no cortex.json (SPEC-0835). */
inline constexpr double kNoMaxRenderHeight = 0.0;

struct GameConfig {
  std::string id;    // slug estável → pasta de saves (SDL_GetPrefPath)
  std::string name;  // exibição → título da janela / Meus Programas
  /** Export com métricas (`--debug`): autoriza telemetria em arquivo (perf-log). */
  bool debug = false;
  /**
   * App id da Steam (ADR-0174) — DADO do projeto, não constante de compilação:
   * o Studio grava no cortex.json e o export `--steam` recusa build sem ele.
   * Serve ao `SteamAPI_RestartAppIfNecessary`, a única chamada que precisa do
   * número vindo de dentro do jogo (em produção quem informa é o cliente Steam).
   * {@link kNoSteamAppId} = não declarado → o host pula a Steam e segue.
   */
  std::uint32_t steamAppId = kNoSteamAppId;
  /**
   * Escala do alvo offscreen (SSAA) declarada pelo projeto (SPEC-0667);
   * {@link kNoRenderScale} = não declarada → o host usa o padrão dele.
   */
  double renderScale = kNoRenderScale;
  /**
   * Teto de altura (px) do alvo offscreen declarado pelo projeto (ADR-0834, SPEC-0835);
   * {@link kNoMaxRenderHeight} = não declarado → a escala não é limitada pela janela.
   */
  double maxRenderHeight = kNoMaxRenderHeight;
};

// Lê `<baseDir>/cortex.json` e extrai `id`/`name`. Ausência ou parse falho cai
// no `fallbackSlug` (o basename do dir/exe): `id = cortex.id ?? fallbackSlug`,
// `name = cortex.name ?? id`. Nunca lança; campos vazios contam como ausentes.
GameConfig loadGameConfig(const std::string& baseDir, const std::string& fallbackSlug);

/** SSAA de quem não declara `renderScale` no cortex.json (ADR-0103, SPEC-0667). */
inline constexpr float kDefaultRenderScale = 2.0f;
/** Piso e teto da escala (1 = sem SSAA; 4 = teto de sanidade de VRAM/fill-rate). */
inline constexpr float kMinRenderScale = 1.0f;
inline constexpr float kMaxRenderScale = 4.0f;
/** Passos por unidade da escala limitada pelo teto (SPEC-0835): 1/16 é exato em float e em double. */
inline constexpr double kRenderScaleSteps = 16.0;

/**
 * Escala do alvo offscreen (SPEC-0667, SPEC-0835): `CORTEX_RENDER_SCALE` (nula ou vazia = ausente) >
 * `renderScale` do projeto > {@link kDefaultRenderScale}, limitada a [{@link kMinRenderScale},
 * {@link kMaxRenderScale}].
 *
 * Com `maxRenderHeight` declarado e `windowHeight` positiva, a escala que não veio da variável cai até o alvo
 * (`windowHeight × escala`) caber no teto, em passos de 1/{@link kRenderScaleSteps} e sem passar abaixo de
 * {@link kMinRenderScale}: o custo de GPU deixa de
 * crescer com o monitor de quem joga. A variável de ambiente ignora o teto (diagnóstico e medição).
 */
float resolveRenderScale(const char* envValue, double projectScale,
                         double maxRenderHeight = kNoMaxRenderHeight, int windowHeight = 0);

}  // namespace core
