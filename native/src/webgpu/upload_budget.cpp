// upload_budget — ver upload_budget.h (SPEC-0761).
#include "upload_budget.h"

#include <cerrno>
#include <cstdint>
#include <cstdlib>

namespace webgpu {

namespace {
constexpr int kDecimalBase = 10;
}  // namespace

size_t uploadBatchBytesFromEnv(const char* value) {
  if (value == nullptr || *value == '\0') return kUploadBatchBytes;
  char* end = nullptr;
  errno = 0;
  const unsigned long long mib = std::strtoull(value, &end, kDecimalBase);
  // número sem lixo depois; sinal negativo vira valor enorme no strtoull, recusa
  if (errno != 0 || end == value || *end != '\0' || *value == '-') {
    return kUploadBatchBytes;
  }
  if (mib > SIZE_MAX / kBytesPerMiB) return kUploadBatchBytes;
  return static_cast<size_t>(mib) * kBytesPerMiB;
}

bool pollEachFrameFromEnv(const char* value) {
  if (value == nullptr) return true;
  return !(value[0] == '0' && value[1] == '\0');
}

bool MappedAtCreationRegistry::take(const void* buffer, size_t* bytes) {
  const auto it = pending_.find(buffer);
  if (it == pending_.end()) return false;
  if (bytes != nullptr) *bytes = it->second;
  pending_.erase(it);
  return true;
}

bool UploadBudget::add(size_t bytes) {
  if (!enabled() || bytes < minTrackedBytes_) return false;
  pendingBytes_ += bytes;
  unsubmittedBytes_ += bytes;
  if (pendingBytes_ < batchBytes_) return false;
  // o esvaziamento submete as escritas pendentes e espera a GPU terminar
  pendingBytes_ = 0;
  unsubmittedBytes_ = 0;
  ++flushes_;
  return true;
}

}  // namespace webgpu
