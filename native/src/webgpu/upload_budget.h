// upload_budget — a conta PURA do lote de subidas da fila (SPEC-0761, ADR-0762).
// Sem wgpu: o esvaziamento de verdade (submit vazio + espera) fica no
// upload_throttle.cpp; aqui só se decide QUANDO esvaziar, para o teste nativo.
#pragma once

#include <cstddef>
#include <unordered_map>

namespace webgpu {

constexpr size_t kBytesPerMiB = size_t{1} << 20;
// Lote padrão: a cada 64 MiB de subida grande, o host espera a GPU. O staging
// vivo fica perto de um lote em vez do pico inteiro do carregamento (~1,5 GB).
constexpr size_t kUploadBatchMiB = 64;
constexpr size_t kUploadBatchBytes = kUploadBatchMiB * kBytesPerMiB;
// Só as subidas a partir daqui contam (textura, malha). Os uniformes de cada
// quadro do jogo ficam abaixo e nunca pagam espera.
constexpr size_t kMinTrackedUploadBytes = size_t{64} << 10;

// Valor de `CORTEX_UPLOAD_BATCH_MB` → bytes do lote. nullptr, vazio ou
// inválido = o padrão; "0" = desligado (0 bytes).
size_t uploadBatchBytesFromEnv(const char* value);
// Valor de `CORTEX_POLL_EACH_FRAME` → ligado? nullptr = ligado; "0" = desligado.
bool pollEachFrameFromEnv(const char* value);

class UploadBudget {
 public:
  explicit UploadBudget(size_t batchBytes,
                        size_t minTrackedBytes = kMinTrackedUploadBytes)
      : batchBytes_(batchBytes), minTrackedBytes_(minTrackedBytes) {}

  // Soma uma subida. Devolve true quando a soma chegou ao lote (e zera): é a
  // hora de submeter e esperar a GPU. A soma atravessa quadros enquanto a GPU
  // não esvazia a fila (ver onGpuIdle).
  bool add(size_t bytes);
  // Um submit da fila levou as escritas pendentes para a GPU: o staging delas
  // volta ao alocador quando essa submissão terminar.
  void onSubmit() { unsubmittedBytes_ = 0; }
  // A GPU terminou tudo que foi submetido (o poll por quadro viu a fila vazia):
  // o staging das escritas já submetidas voltou ao alocador. As escritas feitas
  // depois do último submit seguem no staging e continuam na soma. Só a soma
  // de quando a GPU está atrás (o carregamento) atravessa quadros; o streaming
  // do jogo não acumula até um lote.
  void onGpuIdle() { pendingBytes_ = unsubmittedBytes_; }

  bool enabled() const { return batchBytes_ > 0; }
  size_t batchBytes() const { return batchBytes_; }
  size_t pendingBytes() const { return pendingBytes_; }
  size_t unsubmittedBytes() const { return unsubmittedBytes_; }
  size_t flushes() const { return flushes_; }

 private:
  size_t batchBytes_;
  size_t minTrackedBytes_;
  size_t pendingBytes_ = 0;
  // a parte da soma escrita depois do último submit (ainda sem GPU por trás)
  size_t unsubmittedBytes_ = 0;
  size_t flushes_ = 0;
};

// Os buffers criados com mappedAtCreation (sem MAP_READ/MAP_WRITE) e o tamanho
// de cada um, até o unmap. O host guarda isso porque o wgpu-native v29 não
// implementa wgpuBufferGetMapState: chamar dá panic "not implemented" e derruba
// o jogo no boot (src/unimplemented.rs; issue gfx-rs/wgpu-native#400).
class MappedAtCreationRegistry {
 public:
  void note(const void* buffer, size_t bytes) {
    if (buffer != nullptr) pending_[buffer] = bytes;
  }
  // Tira o buffer do registro. true (com o tamanho) se estava mapeado na
  // criação e ainda não tinha sido desmapeado.
  bool take(const void* buffer, size_t* bytes);
  // O buffer foi liberado sem unmap: o endereço pode voltar num buffer novo.
  void forget(const void* buffer) { pending_.erase(buffer); }
  size_t size() const { return pending_.size(); }

 private:
  std::unordered_map<const void*, size_t> pending_;
};

}  // namespace webgpu
