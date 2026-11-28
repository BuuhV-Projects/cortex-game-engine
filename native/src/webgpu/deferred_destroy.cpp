// deferred_destroy — destruição ADIADA de buffers, texturas e bind groups
// (ADR-0153) e a telemetria de VRAM no perf-log.txt. Saiu do buffers.cpp
// (SPEC-0761) para ele caber em 500 linhas; o comportamento é o mesmo.

#include <atomic>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <string>
#include <unordered_map>
#include <vector>

#include "../core/crash_handler.h"
#include "../shims/perf_stats.h"
#include "bindings.h"
#include "internal.h"

namespace webgpu {

// destroy() do JS = DESTRUIÇÃO ADIADA (ADR-0153, 2ª rodada). Histórico:
// destruir NA HORA derrubava o jogo (o three ainda gravava passes com buffers
// "destruídos" frames depois do dispose; validação de submit no wgpu-native é
// PANIC fatal), então virou release-only — mas aí a VRAM NUNCA voltava: mesmo
// com o GC rodando os finalizers (Release), refs internas do wgpu (views/bind
// groups vivos etc.) seguravam o recurso, e medimos ~770 MB de VRAM vazando
// POR TROCA de fase no soak. A solução é o meio-termo que estes hooks sempre
// previram: enfileirar o destroy e executá-lo N frames depois — fora da janela
// de qualquer pass já gravado/em voo, mas determinístico (não depende do GC).
namespace {

// Nº de frames entre o destroy() do JS e o wgpu*Destroy real. Cobre a janela
// de passes gravados no frame corrente + frames-in-flight do driver, com
// margem (o panic histórico era "vários frames depois", intermitente).
constexpr int kDeferredDestroyFrames = 10;

int g_frameCounter = 0;

struct DeferredBuffer {
  int frame;
  WGPUBuffer buffer;
};
struct DeferredTexture {
  int frame;
  WGPUTexture texture;
};
struct DeferredBindGroup {
  int frame;
  WGPUBindGroup bindGroup;
};
std::vector<DeferredBuffer> g_deferredBuffers;
std::vector<DeferredTexture> g_deferredTextures;
// Bind groups seguem a MESMA regra dos buffers/texturas (SPEC-0202): o
// finalizer do GC pode rodar no meio de um frame cujo pass ja referencia o
// bind group, e o wgpu-native trata isso como PANIC fatal
// ("BindGroup[...] is no longer alive"). Aparecia com o modo EDITOR dentro do
// host, que cria/descarta material a cada troca de gizmo.
std::vector<DeferredBindGroup> g_deferredBindGroups;

// Telemetria temporária (ver internal.h): criação × destroy × finalizer.
std::atomic<int> g_finalizedBuffers{0};
std::atomic<int> g_finalizedTextures{0};
std::atomic<int> g_createdBuffers{0};
std::atomic<int> g_createdTextures{0};
// Pipelines de render CRIADOS desde o boot (SPEC-0252). Diferente do
// `setPipeline` do napi_stats, que conta quantas vezes um pipeline e LIGADO
// por frame: so a criacao responde "houve compilacao neste frame?", que e a
// pergunta em aberto do engasgo que some ao reiniciar.
std::atomic<int> g_createdPipelines{0};
std::atomic<int> g_destroyedBuffers{0};
std::atomic<int> g_destroyedTextures{0};
std::atomic<uint64_t> g_createdBufferBytes{0};

}  // namespace

// A fila segura uma REF PRÓPRIA (AddRef) até o destroy rodar: entre o
// destroy() do JS e o flush, o GC pode coletar o wrapper e o finalizer dá
// Release — sem a ref extra, o refcount zera e o Destroy adiado vira
// use-after-free (AV dentro do wgpu, visto no soak).
void deferDestroyBuffer(WGPUBuffer buffer) {
  if (!buffer) return;
  wgpuBufferAddRef(buffer);
  g_deferredBuffers.push_back({g_frameCounter, buffer});
  ++g_destroyedBuffers;
}

void deferDestroyTexture(WGPUTexture texture) {
  if (!texture) return;
  wgpuTextureAddRef(texture);
  g_deferredTextures.push_back({g_frameCounter, texture});
  ++g_destroyedTextures;
  trackTextureDestroyed(texture);
}

void countFinalizedBuffer() { ++g_finalizedBuffers; }
void countFinalizedTexture() { ++g_finalizedTextures; }
void countCreatedBuffer(uint64_t bytes) {
  ++g_createdBuffers;
  g_createdBufferBytes += bytes;
}
void countCreatedTexture() { ++g_createdTextures; }
void countCreatedPipeline() { ++g_createdPipelines; }
int createdPipelinesTotal() { return g_createdPipelines.load(); }
int createdBuffersTotal() { return g_createdBuffers.load(); }
int createdTexturesTotal() { return g_createdTextures.load(); }

// Registro de texturas vivas (telemetria temporária, ver internal.h).
namespace {
struct AliveTexInfo {
  uint32_t width, height, depth, mips, samples;
  std::string format;
};
std::unordered_map<WGPUTexture, AliveTexInfo> g_aliveTextures;
}  // namespace

void trackTextureCreated(WGPUTexture texture, uint32_t width, uint32_t height,
                         uint32_t depth, uint32_t mips, uint32_t sampleCount,
                         const char* format) {
  if (texture) g_aliveTextures[texture] = {width, height, depth, mips, sampleCount, format ? format : "?"};
}

void trackTextureDestroyed(WGPUTexture texture) { g_aliveTextures.erase(texture); }

void dumpAliveTextures() {
  // Agrupa por (dims/formato) pra leitura compacta; vai pro perf-log.txt da
  // pasta do jogo (e pro console com CORTEX_VRAM_LOG=1).
  static const bool console = std::getenv("CORTEX_VRAM_LOG") != nullptr;
  std::map<std::string, int> grouped;
  for (const auto& [tex, info] : g_aliveTextures) {
    char key[128];
    std::snprintf(key, sizeof(key), "%ux%ux%u mips=%u s=%u %s", info.width,
                  info.height, info.depth, info.mips, info.samples,
                  info.format.c_str());
    grouped[key]++;
  }
  core::appendPerfLog("texturas VIVAS (%zu):", g_aliveTextures.size());
  if (console) std::printf("[gc] texturas VIVAS (%zu):\n", g_aliveTextures.size());
  for (const auto& [key, count] : grouped) {
    core::appendPerfLog("  %3dx  %s", count, key.c_str());
    if (console) std::printf("[gc]   %3dx  %s\n", count, key.c_str());
  }
  if (console) std::fflush(stdout);
}

void deferReleaseBindGroup(WGPUBindGroup bindGroup) {
  if (!bindGroup) return;
  g_deferredBindGroups.push_back({g_frameCounter, bindGroup});
}

void flushDeferredDestroys() {
  ++g_frameCounter;
  const int cutoff = g_frameCounter - kDeferredDestroyFrames;
  size_t db = 0;
  while (db < g_deferredBuffers.size() && g_deferredBuffers[db].frame <= cutoff) {
    wgpuBufferDestroy(g_deferredBuffers[db].buffer);
    wgpuBufferRelease(g_deferredBuffers[db].buffer);  // solta a ref da fila
    ++db;
  }
  if (db) g_deferredBuffers.erase(g_deferredBuffers.begin(), g_deferredBuffers.begin() + db);
  size_t dt = 0;
  while (dt < g_deferredTextures.size() && g_deferredTextures[dt].frame <= cutoff) {
    wgpuTextureDestroy(g_deferredTextures[dt].texture);
    wgpuTextureRelease(g_deferredTextures[dt].texture);  // solta a ref da fila
    ++dt;
  }
  if (dt) g_deferredTextures.erase(g_deferredTextures.begin(), g_deferredTextures.begin() + dt);
  size_t dg = 0;
  while (dg < g_deferredBindGroups.size() && g_deferredBindGroups[dg].frame <= cutoff) {
    wgpuBindGroupRelease(g_deferredBindGroups[dg].bindGroup);
    ++dg;
  }
  if (dg) g_deferredBindGroups.erase(g_deferredBindGroups.begin(), g_deferredBindGroups.begin() + dg);

  // Telemetria de VRAM (ADR-0153): quando os totais mudam (~2s), grava um
  // resumo no `perf-log.txt` da pasta do jogo — RAM/VRAM do processo (DXGI) +
  // criação×destroy×release + texturas vivas com dimensões. É o arquivo que
  // aponta ONDE está o vazamento sem precisar de console; `CORTEX_VRAM_LOG=1`
  // espelha no stdout.
  static const bool console = std::getenv("CORTEX_VRAM_LOG") != nullptr;
  static int lastB = 0;
  static int lastT = 0;
  if (g_frameCounter % 120 != 0) return;
  const int b = g_finalizedBuffers.load();
  const int t = g_finalizedTextures.load();
  if (b != lastB || t != lastT) {
    core::appendPerfLog(
        "vram=%.0fMB ws=%.0fMB | buffers criados=%d (%.0f MB) destroy=%d release=%d | texturas criadas=%d destroy=%d release=%d",
        shims::perfGpuMemMB(), shims::perfWorkingSetMB(),
        g_createdBuffers.load(), g_createdBufferBytes.load() / 1048576.0,
        g_destroyedBuffers.load(), b, g_createdTextures.load(),
        g_destroyedTextures.load(), t);
    if (console) {
      std::printf(
          "[gc] buffers criados=%d (%.0f MB) destroy=%d release=%d | texturas criadas=%d destroy=%d release=%d\n",
          g_createdBuffers.load(), g_createdBufferBytes.load() / 1048576.0,
          g_destroyedBuffers.load(), b, g_createdTextures.load(),
          g_destroyedTextures.load(), t);
      std::fflush(stdout);
    }
    dumpAliveTextures();
    lastB = b;
    lastT = t;
  }
}

}  // namespace webgpu
