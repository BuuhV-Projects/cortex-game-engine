// upload_throttle — o lote de subidas da fila e o poll por quadro (SPEC-0761,
// ADR-0762). Cada escrita de fila copia os dados num staging do wgpu, que só
// volta ao alocador quando a GPU termina a submissão que o consumiu. No
// carregamento um quadro sobe ~1,5 GB antes do primeiro submit, e o
// gpu-allocator abre bloco de upload atrás de bloco e os guarda depois. Com o
// lote, o host submete as escritas pendentes e espera a GPU a cada N MiB.
//
// Ordem: no WebGPU as escritas de fila valem antes do PRÓXIMO submit. O submit
// vazio só as adianta; um encoder aberto não foi submetido e não é afetado.

#include "internal.h"
#include "upload_budget.h"

#include "../core/crash_handler.h"

#include <SDL3/SDL.h>
#include <webgpu/wgpu.h>

namespace webgpu {
namespace {

// Com CORTEX_UPLOAD_LOG, a contagem de lotes vai para o perf-log a cada N.
constexpr size_t kLogEveryFlushes = 16;

UploadBudget& budget() {
  static UploadBudget instance = [] {
    UploadBudget b(uploadBatchBytesFromEnv(SDL_getenv("CORTEX_UPLOAD_BATCH_MB")));
    core::appendPerfLog("upload-batch: %s (%zu MiB)", b.enabled() ? "ligado" : "desligado",
                        b.batchBytes() / kBytesPerMiB);
    return b;
  }();
  return instance;
}

bool uploadLogEnabled() {
  static const bool enabled = SDL_getenv("CORTEX_UPLOAD_LOG") != nullptr;
  return enabled;
}

}  // namespace

void throttleUpload(HostGpu* gpu, size_t bytes) {
  if (!gpu || !gpu->queue || !gpu->device) return;
  UploadBudget& b = budget();
  if (!b.add(bytes)) return;
  WGPUSubmissionIndex index = wgpuQueueSubmitForIndex(gpu->queue, 0, nullptr);
  wgpuDevicePoll(gpu->device, true, &index);
  if (uploadLogEnabled() && b.flushes() % kLogEveryFlushes == 1) {
    core::appendPerfLog("upload-batch: lotes=%zu", b.flushes());
  }
}

void pollCompletedUploads(HostGpu* gpu) {
  static const bool enabled = [] {
    const bool on = pollEachFrameFromEnv(SDL_getenv("CORTEX_POLL_EACH_FRAME"));
    core::appendPerfLog("poll-each-frame: %s", on ? "ligado" : "desligado");
    return on;
  }();
  if (enabled && gpu && gpu->device) wgpuDevicePoll(gpu->device, false, nullptr);
}

}  // namespace webgpu
