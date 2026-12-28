// CortexNative host — M0 (PRD-0004) — composition root.
// O host é deliberadamente burro: janela + surface (core/app_window), runtime
// JS (core/js_runtime), shims de browser (shims/) e bindings WebGPU (webgpu/).
// TODO o trabalho gráfico é comandado pelo JavaScript (boot.hbc) — mesmo
// modelo do browser, mesmo modelo que o Three.js WebGPURenderer espera.

#include <SDL3/SDL.h>

#include <cstdio>
#include <cstdlib>
#include <string>

#include "core/app_window.h"
#include "core/window_size.h"
#include "core/crash_handler.h"
#include "core/frame_timing.h"
#include "webgpu/pass_timing.h"
#include "core/game_config.h"
#include "core/gdk.h"
#include "core/host_gpu.h"
#include "core/js_runtime.h"
#include "core/relaunch.h"
#include "core/steam.h"
#include "napi/napi_util.h"
#include "shims/animation_frame.h"
#include "shims/audio.h"
#include "shims/audio_voices.h"
#include "shims/files.h"
#include "shims/decompression.h"
#include "shims/image_decode.h"
#include "shims/input.h"
#include "shims/io_pool.h"
#include "shims/ktx2.h"
#include "shims/perf_arraybuffer.h"
#include "shims/clock.h"
#include "shims/scene_mirror_shim.h"
#include "shims/main_pass_shim.h"
#include "shims/draw_batch_shim.h"
#include "shims/geometry_registry_shim.h"
#include "shims/shadow_alpha_clip_shim.h"
#include "shims/shadow_water_shim.h"
#include "shims/shadow_wind_shim.h"
#include "shims/perf_stats.h"
#include "shims/perf_trace.h"
#include "shims/quit.h"
#include "shims/rapier.h"
#include "shims/raycast_shim.h"
#include "shims/steam_api.h"
#include "shims/text_raster.h"
#include "shims/canvas_blit.h"
#include "shims/timers.h"
#include "shims/user_storage.h"
#include "webgpu/bindings.h"
#include "webgpu/napi_stats.h"
#include "webgpu/render_bench.h"
#include "webgpu/override_probe.h"
#include "webgpu/depth_selftest.h"
#include "webgpu/render_parity_capture.h"
#include "webgpu/bloom.h"
#include "webgpu/splash.h"
#include "webgpu/underwater.h"

// Janela do modo de desenvolvimento quando CORTEX_WINDOW_SIZE não diz outra coisa:
// 1920×1080, a resolução do jogo (SPEC-0515).
constexpr int kDefaultWindowWidth = 1920;
constexpr int kDefaultWindowHeight = 1080;

namespace {

// Spike do laço de render nativo (ADR-0232): tamanho da cena e duração quando
// `CORTEX_RENDER_BENCH` não traz número. 1300 objetos é a árvore medida no
// kart-racer (SPEC-0227), para o resultado ser comparável.
constexpr int kBenchDefaultObjects = 1300;
constexpr int kBenchDefaultFrames = 300;

// Nome do jogo pra pasta de saves do usuário. Em dev vem do dir passado
// (`cortex_host.exe D:\jogos\teste4` → "teste4"); no export (sem argv[1]) vem do
// nome do EXE (`teste4.exe` → "teste4"). Basename sem extensão nem separador.
std::string deriveGameName(int argc, char** argv, const std::string& baseDir) {
  std::string src = (argc > 1 && argv[1] && argv[1][0]) ? std::string(argv[1])
                    : (argc > 0 && argv[0]) ? std::string(argv[0])
                                            : baseDir;
  // Tira a barra final (dir do jogo costuma vir com ela).
  while (!src.empty() && (src.back() == '\\' || src.back() == '/')) src.pop_back();
  size_t slash = src.find_last_of("\\/");
  std::string name = slash == std::string::npos ? src : src.substr(slash + 1);
  size_t dot = name.rfind('.');  // tira ".exe"
  if (dot != std::string::npos) name = name.substr(0, dot);
  return name;
}

// Diretório do EXE, com barra final ("" se o SDL não souber dizer). Chamado
// ANTES do SDL_Init (que só acontece em createAppWindow): SDL_GetBasePath é
// filesystem puro — no Windows resolve por GetModuleFileName — e não depende de
// subsistema inicializado.
std::string exeDir() {
  const char* base = SDL_GetBasePath();
  return base != nullptr ? std::string(base) : std::string();
}

// Diretório do JOGO, com barra final: argv[1] em dev (boot.hbc + assets lidos
// de lá) ou a pasta do exe no export.
std::string resolveBaseDir(int argc, char** argv, const std::string& fallbackExeDir) {
  if (argc > 1 && argv[1] && argv[1][0]) {
    std::string dir = argv[1];
    if (dir.back() != '\\' && dir.back() != '/') dir += '\\';
    return dir;
  }
  return fallbackExeDir;
}

bool pollEvents(napi_env env, SDL_Window* window, HostGpu* gpu) {
  SDL_Event event;
  while (SDL_PollEvent(&event)) {
    if (shims::handleSdlInputEvent(env, event)) continue;
    if (shims::logAudioDeviceEvent(event)) continue;  // diagnóstico do áudio (SPEC-0730)
    if (!core::handleEvent(event, window, gpu)) return false;
    // Resize: o host já reconfigurou a surface; avisa o JS pra o engine
    // re-dimensionar o renderer (câmeras/targets) na resolução nova.
    if (event.type == SDL_EVENT_WINDOW_PIXEL_SIZE_CHANGED && gpu->width > 0) {
      napi_value global = nullptr;
      napi_get_global(env, &global);
      napi_value fn = nullptr;
      if (njs::getNamed(env, global, "__cortexResize", &fn)) {
        // Tamanho LÓGICO (nativo) — o dpr (renderScale) leva pro backing SS via
        // three, casando com o offscreen (nativo × renderScale). Passar SS aqui
        // dobraria a escala.
        napi_value args[2];
        napi_create_double(env, gpu->width, &args[0]);
        napi_create_double(env, gpu->height, &args[1]);
        njs::callJsLogged(env, fn, 2, args, "resize");
      }
    }
  }
  return true;
}

// Um frame: timers → rAF (o JS grava e submete; a surface reconfigura
// sozinha no getCurrentTexture se a janela mudou) → present.
//
// Enquanto a splash (ADR-0109) está no ar ela é a ÚNICA a apresentar: o frame do
// jogo é descartado, e o jogo carrega por trás sem aparecer. Apresentar os dois
// no mesmo vsync fazia a splash piscar, deixando o jogo vazar entre os frames.
bool runFrame(core::JsRuntime& js, HostGpu* gpu, double elapsedMs,
              bool splashEnabled) {
  // Autoteste da premissa de profundidade do ADR-0237 (CORTEX_DEPTH_SELFTEST):
  // roda UMA vez, no primeiro frame em que já existe device, e imprime em
  // stderr. Sem a variável de ambiente é no-op.
  webgpu::runDepthSelftestOnce(gpu);
  shims::drainIoCompletions(js.env());  // resolve leituras async prontas (M-perf-3)
  shims::runTimers(js.env(), elapsedMs);
  js.drainMicrotasks();
  shims::runAnimationFrames(js.env(), elapsedMs);
  js.drainMicrotasks();
  shims::updateAudio();
  core::runSteamCallbacks();  // overlay/conquistas — no-op sem CORTEX_STEAM
  // Fecha a fase `js` ANTES do present: o que se quer separar é o trabalho do
  // jogo do tempo esperando a tela (SPEC-0249).
  core::markFramePhase(core::FramePhase::kJs);
  bool apresentou = false;
  if (splashEnabled && webgpu::splashPending()) {
    webgpu::splashFrame(gpu, elapsedMs);
  } else {
    apresentou = webgpu::presentIfAcquired(gpu);
  }
  core::markFramePhase(core::FramePhase::kPresent);
  // A leitura dos timestamps de GPU (mapAsync) só volta quando alguém bombeia
  // os eventos do wgpu. Não bloqueia: só drena o que já está pronto.
  webgpu::pumpPassTiming(gpu->instance);
  // Destruições adiadas de buffers/texturas: SÓ depois do present — um pass
  // gravado neste frame com o recurso ainda vivo passa na validação do submit.
  webgpu::flushDeferredDestroys();
  // Fecha o frame dos contadores NAPI (snapshot → último, zera o corrente) pro
  // __cortexNapiStats() do HUD de debug ler um frame completo (SPEC-0134).
  webgpu::resetNapiStatsFrame();
  // Heap JS no perf-log.txt (SPEC-0188): a cada ~5s (300 frames), pra
  // diagnosticar crescimento do heap Hermes numa sessão longa — mesmo
  // gate/arquivo do log de VRAM (appendPerfLog é no-op sem telemetria ligada).
  // `external` é o campo que aparece no HermesGC OOM quando o teto estoura por
  // memória nativa presa em objetos finalizáveis (não pelo heap gerenciado) —
  // `text-raster` correlaciona isso com rasterização de texto (timer/HUD que
  // muda todo frame gera um ArrayBuffer novo por chamada, ver text_raster.cpp).
  static int heapLogFrame = 0;
  if (++heapLogFrame >= 300) {
    heapLogFrame = 0;
    char abStats[256];
    shims::dumpArrayBufferStats(abStats, sizeof(abStats));
    char textLive[128];
    shims::dumpTextRasterLive(textLive, sizeof(textLive));
    core::appendPerfLog("heap-js=%.1fMB external=%.1fMB | arraybuffers: %s | text-vivo: %s",
                         js.heapUsedMB(), js.externalBytesMB(), abStats, textLive);
  }
  // Tudo depois do present entra em `resto`: destruicoes adiadas, contadores,
  // o log do heap. Fica separado de `js` para nao inflar a fase do jogo.
  core::markFramePhase(core::FramePhase::kRest);
  return apresentou;
}

void shutdownGpu(HostGpu* gpu) {
  if (gpu->queue) wgpuQueueRelease(gpu->queue);
  if (gpu->device) wgpuDeviceRelease(gpu->device);
  if (gpu->adapter) wgpuAdapterRelease(gpu->adapter);
  if (gpu->surface) wgpuSurfaceRelease(gpu->surface);
  if (gpu->instance) wgpuInstanceRelease(gpu->instance);
}

}  // namespace

int main(int argc, char** argv) {
  core::installCrashHandler();  // segfault vira backtrace no stderr, não exit mudo

  // Sonda do passo 1 da SPEC-0238: override constants sobrevivem ao naga?
  // Roda antes de tudo, com device proprio, e encerra.
  if (std::getenv("CORTEX_OVERRIDE_PROBE")) {
    return webgpu::runOverrideProbe() ? 0 : 1;
  }

  // Spike do laço de render nativo (ADR-0232, fase 1): roda ANTES de tudo, com
  // device próprio e sem janela, e encerra. Mede o teto do laço em C++ para
  // comparar com os 33,5 us por draw do caminho em JS (SPEC-0227).
  if (const char* bench = std::getenv("CORTEX_RENDER_BENCH")) {
    const int objetos = std::atoi(bench);
    const char* framesEnv = std::getenv("CORTEX_RENDER_BENCH_FRAMES");
    const int frames = framesEnv ? std::atoi(framesEnv) : kBenchDefaultFrames;
    return webgpu::runRenderBench(objetos > 0 ? objetos : kBenchDefaultObjects,
                                  frames > 0 ? frames : kBenchDefaultFrames)
               ? 0
               : 1;
  }
  // Identidade do jogo resolvida ANTES de tudo (ADR-0126/0174): o app id da
  // Steam é DADO do cortex.json, e o RestartAppIfNecessary precisa dele antes de
  // existir janela — relançar depois de abrir a janela daria um flash na tela.
  const std::string exePath = exeDir();
  const std::string baseDir = resolveBaseDir(argc, argv, exePath);
  // Com o dir do jogo resolvido, o crash handler já grava <jogo>/error_log.txt
  // além do stderr — vale desde o boot, não só depois da janela.
  core::installCrashHandler(baseDir.c_str());
  // `id` chaveia os saves (estável, não é o nome do exe — que no export é fixo
  // `launcher.exe`); `name` é o título da janela. Fallback: basename do dir/exe.
  const core::GameConfig game =
      core::loadGameConfig(baseDir, deriveGameName(argc, argv, baseDir));

  // Steam (release PC): checa relaunch-via-Steam + init. Se a Steam vai relançar
  // (app aberto fora dela), sai já. No-op sem CORTEX_STEAM ou sem app id.
  if (!core::initSteam(game.steamAppId)) return 0;

  // App model do GDK (console/Xbox): inicializa o Game Runtime cedo, antes de
  // qualquer outra API do GDK. No-op no build desktop (sem CORTEX_GDK).
  core::initGameRuntime();

  // Paridade visual (SPEC-0240, passo 1): lê CORTEX_RENDER_PARITY_CAPTURE
  // ANTES de a surface ser configurada — configureSurface() consulta
  // renderParityCaptureEnabled() para decidir se pede CopySrc no usage.
  webgpu::initRenderParityCapture();
  // Cronometro das fases do frame (SPEC-0249): no-op sem CORTEX_FRAME_TIMING.
  core::initFrameTiming();
  webgpu::initPassTiming();  // ANTES do device: decide se pede a feature (SPEC-0254)

  HostGpu gpu;
  // Tamanho só do modo janela (CORTEX_WINDOWED); em fullscreen usa a
  // resolução do display. CORTEX_WINDOW_SIZE=WxH mede em Full HD (SPEC-0455).
  const core::WindowSize windowSize =
      core::parseWindowSize(SDL_getenv("CORTEX_WINDOW_SIZE"), {kDefaultWindowWidth, kDefaultWindowHeight});
  SDL_Window* window =
      core::createAppWindow(&gpu, "cortex-native (M0)", windowSize.width, windowSize.height);
  if (!window) return 1;

  {
    core::JsRuntime js;
    // Scope raiz do embedding: cobre o REGISTRO dos shims e os globals do boot
    // (valores criados fora de callback JS precisam de scope — ver
    // JsRuntime::HandleScope). Os frames abrem scopes próprios aninhados.
    core::JsRuntime::HandleScope bootScope{js.env()};
    // `baseDir` (dir do jogo) e `game` já foram resolvidos no topo do main — a
    // Steam precisa deles antes da janela existir (ADR-0174).
    SDL_SetWindowTitle(window, game.name.c_str());
    // perf-log.txt SÓ com telemetria autorizada (TDR-0004): export com
    // métricas (`--debug` → cortex.json debug:true), dev-run (host apontando
    // pra pasta do jogo) ou CORTEX_VRAM_LOG=1. Release não ganha arquivo.
    const bool isDevRun = argc > 1 && argv[1] && argv[1][0];
    const bool metricsOn = game.debug || isDevRun || SDL_getenv("CORTEX_VRAM_LOG") != nullptr;
    core::setPerfLogEnabled(metricsOn);
    // Perf trace de gameplay (SPEC-0198): o REGISTRO é o gate — sem métricas a
    // função nem existe no global, e a engine (que testa a existência) não
    // coleta nada no frame.
    if (metricsOn) shims::registerPerfTrace(js.env(), baseDir.c_str());
    shims::registerTimers(js.env());
    shims::registerAnimationFrame(js.env());
    shims::registerInput(js.env(), window);
    shims::registerFiles(js.env(), baseDir);
    shims::registerFilesAsync(js.env());  // __cortexReadFileAsync + workers (M-perf-3)
    shims::registerUserStorage(js.env(), game.id);
    shims::registerImageDecode(js.env());
    shims::registerDecompression(js.env());  // DecompressionStream (ADR-0650)
    shims::registerKtx2(js.env());
    shims::registerClock(js.env());  // SPEC-0226
    shims::registerSceneMirror(js.env(), &gpu);  // SPEC-0234 (+ passe de sombra, SPEC-0245)
    shims::registerMainPass(js.env());  // projeção do passe principal (SPEC-0332)
    shims::registerDrawBatch(js.env());  // lote de desenhos diretos (SPEC-0333 b.2)
    shims::registerGeometryRegistry(js.env());  // geometria dos casters (SPEC-0245, E2)
    shims::registerShadowAlphaClip(js.env(), &gpu);  // recorte alfa da sombra (SPEC-0642)
    shims::registerShadowWind(js.env());  // vento da vegetação na sombra (SPEC-0795)
    shims::registerShadowWater(js.env());  // água Gerstner na sombra (SPEC-0810)
    shims::registerPerfStats(js.env());
    shims::registerQuit(js.env());
    shims::registerRapier(js.env());
    shims::registerRaycast(js.env());  // __cortexRaycast — raycast da câmera/personagem (SPEC-0347)
    shims::registerAudio(js.env());
    shims::registerTextRaster(js.env(), baseDir, exePath);
    shims::registerCanvasBlit(js.env());  // __cortexBlitImage — drawImage do canvas 2D (ADR-0318)
    shims::registerSteamApi(js.env());  // __cortexSteam* — no-op sem Steam (SPEC-0175)
    webgpu::registerBindings(js.env(), &gpu);
    webgpu::registerSplash(js.env());  // __cortexSplashActive() (ADR-0138)
    webgpu::registerBloom(js.env());   // __cortexBloom() — pós-FX nativo (ADR-0147)
    webgpu::registerUnderwater(js.env());  // __cortexUnderwater() — embaixo d'água (SPEC-0726)

    // SSAA (supersampling): o engine renderiza numa canvas MAIOR (nativo ×
    // renderScale) num alvo offscreen; o host faz downscale bilinear no
    // present. Mata o serrilhado dos contornos finos (moedas) que o MSAA 4x
    // sozinho não suaviza. Variável vazia conta como ausente. Precedência (SPEC-0667): CORTEX_RENDER_SCALE >
    // `renderScale` do cortex.json > 2.0. 1.0 desliga. O `maxRenderHeight` do projeto limita as duas últimas.
    {
      // `maxRenderHeight` do cortex.json (SPEC-0835): em monitor acima do teto a escala cai, e o alvo não cresce
      // com a tela de quem joga. `gpu.height` já é a da janela (createAppWindow rodou acima).
      gpu.renderScale = core::resolveRenderScale(SDL_getenv("CORTEX_RENDER_SCALE"), game.renderScale,
                                                 game.maxRenderHeight, gpu.height);
    }

    // Deep-link de fase / query de lançamento (env CORTEX_LAUNCH_QUERY →
    // location.search): atalho/export pode abrir direto numa fase
    // ("?level=fase-1"); vazio = fluxo normal (menu).
    {
      const char* query = SDL_getenv("CORTEX_LAUNCH_QUERY");
      if (query && query[0]) {
        napi_value global = nullptr, s = nullptr;
        napi_get_global(js.env(), &global);
        napi_create_string_utf8(js.env(), query, NAPI_AUTO_LENGTH, &s);
        napi_set_named_property(js.env(), global, "__cortexSearch", s);
      }
    }

    // Idioma preferido do SO (ex.: "pt-BR") → __cortexLocale, pré-boot. O shim
    // JS espelha em navigator.language (fiel ao browser) e o i18n do engine usa
    // pra escolher o arquivo de idioma na primeira abertura (SPEC-0124).
    {
      int count = 0;
      SDL_Locale** locales = SDL_GetPreferredLocales(&count);
      if (locales && count > 0 && locales[0] && locales[0]->language) {
        std::string locale = locales[0]->language;
        if (locales[0]->country && locales[0]->country[0]) {
          locale += '-';
          locale += locales[0]->country;
        }
        napi_value global = nullptr, s = nullptr;
        napi_get_global(js.env(), &global);
        napi_create_string_utf8(js.env(), locale.c_str(), NAPI_AUTO_LENGTH, &s);
        napi_set_named_property(js.env(), global, "__cortexLocale", s);
      }
      if (locales) SDL_free(locales);
    }

    // Tamanho LÓGICO da canvas (nativo) + devicePixelRatio = renderScale, pro
    // JS ANTES do boot. Modelo fiel ao browser: o engine faz layout em px
    // lógicos (innerWidth = nativo) e o three multiplica por dpr pro backing
    // (o offscreen SS). Assim a UI (px lógicos) NÃO encolhe com o SSAA — antes,
    // com innerWidth = SS, o menu ficava minúsculo depois do downscale.
    {
      napi_value global = nullptr;
      napi_get_global(js.env(), &global);
      napi_value w = nullptr, h = nullptr, dpr = nullptr;
      napi_create_double(js.env(), gpu.width, &w);
      napi_create_double(js.env(), gpu.height, &h);
      napi_create_double(js.env(), gpu.renderScale, &dpr);
      napi_set_named_property(js.env(), global, "__cortexWidth", w);
      napi_set_named_property(js.env(), global, "__cortexHeight", h);
      napi_set_named_property(js.env(), global, "__cortexPixelRatio", dpr);
      // Plataforma do host, pré-boot: os jogos ajustam custo por alvo (ex.:
      // shadow map do CSM 4096²→2048² no Xbox/Series S — memória unificada).
#if defined(CORTEX_GDK)
      const char* platformName = "xbox";
#else
      const char* platformName = "pc";
#endif
      napi_value platform = nullptr;
      napi_create_string_utf8(js.env(), platformName, NAPI_AUTO_LENGTH, &platform);
      napi_set_named_property(js.env(), global, "__cortexPlatform", platform);
    }

    if (!js.runBoot(baseDir)) return 1;
    js.drainMicrotasks();

    // Splash da engine (ADR-0109): obrigatória no jogo EXPORTADO. Só o dev pode
    // pulá-la (CORTEX_NO_SPLASH), e só quando roda o host apontando pra pasta do
    // jogo (`cortex_host.exe D:\jogos\teste4`) — o export nunca passa argv[1].
    const bool devRun = argc > 1 && argv[1] && argv[1][0];
    const bool splashEnabled = !(devRun && SDL_getenv("CORTEX_NO_SPLASH"));
    if (!splashEnabled) webgpu::endSplash();  // sem splash → __cortexSplashActive() = false já

    const uint64_t t0 = SDL_GetTicksNS();
    bool running = true;
    while (running) {
      // UM handle scope NAPI por frame: todo valor criado do lado nativo
      // (input, args de timers/rAF, perf stats) nasce e morre aqui — sem
      // scope aberto o NAPI upstream corrompe a marcação do GC (ver
      // JsRuntime::HandleScope).
      core::JsRuntime::HandleScope frameScope{js.env()};
      core::beginFrameTiming();
      running = pollEvents(js.env(), window, &gpu);
      core::markFramePhase(core::FramePhase::kPoll);
      double elapsedMs =
          static_cast<double>(SDL_GetTicksNS() - t0) / 1'000'000.0;
      const bool apresentou = runFrame(js, &gpu, elapsedMs, splashEnabled);
      core::endFrameTiming(apresentou);
    }
    webgpu::shutdownSplash();  // idempotente (a splash já se libera ao terminar)
    shims::shutdownIoPool();   // join dos workers ANTES do teardown do Hermes (M-perf-3)
    shims::closeGamepads();
    shims::shutdownAudio();
  }  // ~JsRuntime antes de liberar a GPU (JS pode segurar handles)

  shutdownGpu(&gpu);
  SDL_DestroyWindow(window);
  SDL_Quit();
  core::shutdownGameRuntime();  // no-op sem CORTEX_GDK
  core::shutdownSteam();        // no-op sem CORTEX_STEAM
  // Reinício pedido pelo jogo (SPEC-0717): só depois de TODO o teardown, pra
  // nunca haver duas janelas nem disputa de GPU/áudio entre os processos.
  core::relaunchIfRequested();
  std::printf("cortex-native encerrou\n");
  return 0;
}
