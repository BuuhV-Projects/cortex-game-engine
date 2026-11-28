// O lote de subidas da fila (SPEC-0761): só as subidas grandes contam, o lote
// pede o esvaziamento ao chegar no limite e zera, e 0 desliga. A leitura das
// variáveis de ambiente cai no padrão quando o valor é inválido.
#include "../src/webgpu/upload_budget.h"
#include "harness.h"

namespace tests {

void testUploadBudgetIgnoresSmallWrites() {
  // mais pequenas do que caberiam em vários lotes
  constexpr int kSmallWrites = 4096;
  webgpu::UploadBudget budget(webgpu::kUploadBatchBytes);
  // um uniforme por quadro, muitas vezes, nunca pede espera
  for (int i = 0; i < kSmallWrites; ++i) {
    CHECK(!budget.add(webgpu::kMinTrackedUploadBytes - 1));
  }
  CHECK(budget.pendingBytes() == 0);
  CHECK(budget.flushes() == 0);
}

void testUploadBudgetFlushesAtBatchAndResets() {
  constexpr size_t kWrite = 16 * webgpu::kBytesPerMiB;
  webgpu::UploadBudget budget(webgpu::kUploadBatchBytes);
  CHECK(budget.enabled());
  CHECK(!budget.add(kWrite));
  CHECK(!budget.add(kWrite));
  CHECK(!budget.add(kWrite));
  CHECK(budget.pendingBytes() == 3 * kWrite);
  CHECK(budget.add(kWrite));  // 64 MiB: esvazia
  CHECK(budget.pendingBytes() == 0);
  CHECK(budget.flushes() == 1);
  // uma subida maior que o lote esvazia sozinha
  CHECK(budget.add(webgpu::kUploadBatchBytes * 2));
  CHECK(budget.flushes() == 2);
}

void testUploadBudgetResetsWhenGpuIdle() {
  // 1 MiB por quadro, como o streaming do jogo: a GPU esvazia a fila a cada
  // quadro e a soma nunca chega ao lote (sem espera periódica).
  constexpr int kFrames = 1024;
  constexpr size_t kPerFrame = webgpu::kBytesPerMiB;
  webgpu::UploadBudget budget(webgpu::kUploadBatchBytes);
  for (int i = 0; i < kFrames; ++i) {
    CHECK(!budget.add(kPerFrame));
    budget.onGpuIdle();
  }
  CHECK(budget.flushes() == 0);
  CHECK(budget.pendingBytes() == 0);
  // sem a fila esvaziar (GPU atrás), a soma atravessa os quadros e esvazia
  constexpr size_t kBusyWrite = 32 * webgpu::kBytesPerMiB;
  CHECK(!budget.add(kBusyWrite));
  CHECK(budget.add(kBusyWrite));
  CHECK(budget.flushes() == 1);
}

void testUploadBudgetDisabledWithZero() {
  webgpu::UploadBudget budget(0);
  CHECK(!budget.enabled());
  CHECK(!budget.add(webgpu::kUploadBatchBytes * 4));
  CHECK(budget.flushes() == 0);
}

void testUploadBudgetEnvParsing() {
  using webgpu::kBytesPerMiB;
  using webgpu::kUploadBatchBytes;
  using webgpu::uploadBatchBytesFromEnv;
  CHECK(uploadBatchBytesFromEnv(nullptr) == kUploadBatchBytes);
  CHECK(uploadBatchBytesFromEnv("") == kUploadBatchBytes);
  CHECK(uploadBatchBytesFromEnv("0") == 0);
  CHECK(uploadBatchBytesFromEnv("128") == 128 * kBytesPerMiB);
  CHECK(uploadBatchBytesFromEnv("abc") == kUploadBatchBytes);
  CHECK(uploadBatchBytesFromEnv("32mb") == kUploadBatchBytes);
  CHECK(uploadBatchBytesFromEnv("-1") == kUploadBatchBytes);
  CHECK(webgpu::pollEachFrameFromEnv(nullptr));
  CHECK(webgpu::pollEachFrameFromEnv("1"));
  CHECK(!webgpu::pollEachFrameFromEnv("0"));
}

void testMappedAtCreationRegistry() {
  // os buffers são só endereços para o registro: dois "buffers" quaisquer
  int first = 0;
  int second = 0;
  constexpr size_t kMeshBytes = 3 * webgpu::kBytesPerMiB;
  webgpu::MappedAtCreationRegistry registry;
  size_t bytes = 0;
  // o que nunca foi anotado (buffer comum, MAP_READ) cai no unmap comum
  CHECK(!registry.take(&first, &bytes));
  registry.note(&first, kMeshBytes);
  registry.note(&second, kMeshBytes);
  registry.note(nullptr, kMeshBytes);
  CHECK(registry.size() == 2);
  CHECK(registry.take(&first, &bytes));
  CHECK(bytes == kMeshBytes);
  // o segundo unmap do mesmo buffer não conta de novo no lote
  CHECK(!registry.take(&first, &bytes));
  // liberado sem unmap: o endereço reaproveitado não herda a marca
  registry.forget(&second);
  CHECK(!registry.take(&second, &bytes));
  CHECK(registry.size() == 0);
}

}  // namespace tests
