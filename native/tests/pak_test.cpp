// Testes do leitor do assets.pak acima de 2 GB (SPEC-0839). O arquivo é esparso:
// tem 2,2 GB de posição e poucos KB no disco.
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <winioctl.h>
#endif

#include <cstdint>
#include <cstdio>
#include <string>
#include <vector>

#include "../src/shims/pak.h"
#include "harness.h"

namespace tests {
namespace {

constexpr char kPakPath[] = "pak-test-2gb.pak";
constexpr char kText[] = "depois da marca de 2 GB";
constexpr uint32_t kTextSize = sizeof(kText) - 1;
constexpr uint32_t kHeaderSize = 16;
constexpr uint32_t kFarOffset = 2'200'000'000u;  // > 2^31: não cabe num `long`
constexpr uint32_t kPastEnd = 1'000'000u;        // maior que o que resta do arquivo

void put(std::string& out, uint32_t value, int bytes) {
  for (int i = 0; i < bytes; ++i) out += static_cast<char>((value >> (8 * i)) & 0xff);
}

void putEntry(std::string& out, const std::string& key, uint32_t offset, uint32_t size) {
  put(out, static_cast<uint32_t>(key.size()), 2);
  out += key;
  put(out, offset, 4);
  put(out, size, 4);
}

#ifdef _WIN32
bool createSparse(const char* path) {
  HANDLE file = CreateFileA(path, GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, FILE_ATTRIBUTE_NORMAL, nullptr);
  if (file == INVALID_HANDLE_VALUE) return false;
  DWORD returned = 0;
  const bool ok = DeviceIoControl(file, FSCTL_SET_SPARSE, nullptr, 0, nullptr, 0, &returned, nullptr) != 0;
  CloseHandle(file);
  return ok;
}

bool seekFar(FILE* f, uint32_t pos) { return _fseeki64(f, static_cast<__int64>(pos), SEEK_SET) == 0; }
#else
// fora do Windows, pular a posição já deixa o arquivo esparso
bool createSparse(const char* path) {
  FILE* f = std::fopen(path, "wb");
  return f && std::fclose(f) == 0;
}

bool seekFar(FILE* f, uint32_t pos) { return fseeko(f, static_cast<off_t>(pos), SEEK_SET) == 0; }
#endif

bool writeFarPak() {
  std::string index;
  put(index, 2, 4);
  putEntry(index, "assets/longe.txt", kFarOffset, kTextSize);
  putEntry(index, "assets/cortado.bin", kFarOffset, kPastEnd);

  std::string header = "CXP1";
  put(header, kHeaderSize + kFarOffset + kTextSize, 4);
  put(header, static_cast<uint32_t>(index.size()), 4);
  put(header, 0, 4);  // sem embaralhar: aqui só a posição interessa

  FILE* f = std::fopen(kPakPath, "r+b");
  if (!f) return false;
  bool ok = std::fwrite(header.data(), 1, header.size(), f) == header.size();
  ok = ok && seekFar(f, kHeaderSize + kFarOffset);
  ok = ok && std::fwrite(kText, 1, kTextSize, f) == kTextSize;
  ok = ok && std::fwrite(index.data(), 1, index.size(), f) == index.size();
  return std::fclose(f) == 0 && ok;
}

}  // namespace

void testPakReadsPastTwoGigabytes() {
  // sem suporte a esparso o arquivo ocuparia 2,2 GB de verdade: melhor falhar
  const bool ready = createSparse(kPakPath) && writeFarPak();
  CHECK(ready);
  if (ready) {
    CHECK(shims::loadPak(kPakPath));
    std::vector<uint8_t> bytes;
    CHECK(shims::readPakBytes("assets/longe.txt", bytes));
    CHECK(std::string(bytes.begin(), bytes.end()) == kText);
    CHECK(!shims::readPakBytes("assets/cortado.bin", bytes));
    CHECK(!shims::readPakBytes("assets/nao-existe.bin", bytes));
  }
  std::remove(kPakPath);
}

}  // namespace tests
