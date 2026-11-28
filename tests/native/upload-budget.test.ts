/**
 * Subidas da fila em lotes e poll por quadro (SPEC-0761, ADR-0762).
 *
 * A conta do lote é testada no harness nativo (`native/tests/upload_budget_test.cpp`). Aqui se trava a ligação: os
 * três bindings de subida passam pelo `throttleUpload`, o unmap do `mappedAtCreation` (a malha do three) também, o poll
 * por quadro zera o lote com a fila vazia, os dois presents passam pelo `pollCompletedUploads`, e os fontes e
 * o teste estão no build. Sem isso, um binding novo de subida ficaria fora do lote sem ninguém ver.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NATIVE = path.resolve(__dirname, '../../native');
const read = (rel: string): string => fs.readFileSync(path.join(NATIVE, rel), 'utf8');

/** O corpo da função `name` (da assinatura até a próxima função no nível do arquivo). */
function functionBody(source: string, name: string): string {
  const start = source.indexOf(`napi_value ${name}(`);
  expect(start, `${name} não encontrada`).toBeGreaterThanOrEqual(0);
  const end = source.indexOf('\n}\n', start);
  return source.slice(start, end);
}

describe('lote de subidas (SPEC-0761)', () => {
  it('writeBuffer, writeTexture e copyExternalImageToTexture passam pelo throttleUpload depois da escrita', () => {
    const cases: Array<[string, string]> = [
      ['src/webgpu/buffers.cpp', 'queueWriteBuffer'],
      ['src/webgpu/textures.cpp', 'queueWriteTexture'],
      ['src/webgpu/textures.cpp', 'queueCopyExternalImageToTexture'],
    ];
    for (const [file, fn] of cases) {
      const body = functionBody(read(file), fn);
      const write = body.lastIndexOf('wgpuQueueWrite');
      const throttle = body.indexOf('throttleUpload(gpu,');
      expect(throttle, `${fn} sem throttleUpload`).toBeGreaterThan(write);
    }
  });

  it('o unmap do buffer mapeado na criação (a malha do three) entra no lote', () => {
    const unmap = functionBody(read('src/webgpu/buffers.cpp'), 'bufferUnmap');
    expect(unmap).toContain('unmapMappedAtCreation(gpuState(), buffer)');
    const throttle = read('src/webgpu/upload_throttle.cpp');
    const start = throttle.indexOf('bool unmapMappedAtCreation(');
    expect(start).toBeGreaterThanOrEqual(0);
    const body = throttle.slice(start, throttle.indexOf('\n}\n', start));
    // pelo registro do host: o wgpu-native v29 não implementa wgpuBufferGetMapState (panic no boot)
    expect(body).toContain('mappedRegistry().take(buffer, &bytes)');
    expect(body.indexOf('throttleUpload(gpu, bytes)')).toBeGreaterThan(body.indexOf('wgpuBufferUnmap(buffer)'));
    // só sem MAP_READ/MAP_WRITE (staging do wgpu) entra no registro
    expect(throttle).toContain('WGPUBufferUsage_MapRead | WGPUBufferUsage_MapWrite');
    const buffers = read('src/webgpu/buffers.cpp');
    const create = functionBody(buffers, 'deviceCreateBuffer');
    expect(create.indexOf('noteMappedAtCreation(buffer, desc.usage, desc.mappedAtCreation')).toBeGreaterThan(
      create.indexOf('wgpuDeviceCreateBuffer(device, &desc)'),
    );
    // o finalize tira do registro antes de liberar (o endereço pode voltar num buffer novo)
    const finalize = buffers.slice(buffers.indexOf('void finalizeBuffer('), buffers.indexOf('void finalizeBindGroup('));
    expect(finalize.indexOf('forgetMappedAtCreation(')).toBeGreaterThanOrEqual(0);
    expect(finalize.indexOf('forgetMappedAtCreation(')).toBeLessThan(finalize.indexOf('wgpuBufferRelease('));
    expect(read('tests/runner.cpp')).toContain('tests::testMappedAtCreationRegistry();');
  });

  it('o poll por quadro zera a soma do lote quando a fila esvazia', () => {
    const throttle = read('src/webgpu/upload_throttle.cpp');
    expect(throttle).toContain('if (wgpuDevicePoll(gpu->device, false, nullptr)) budget().onGpuIdle();');
    expect(read('tests/runner.cpp')).toContain('tests::testUploadBudgetResetsWhenGpuIdle();');
    // o poll ocioso só zera o que foi submetido: o submit do JS avisa o lote depois do wgpuQueueSubmit
    const submit = functionBody(read('src/webgpu/commands.cpp'), 'queueSubmit');
    expect(submit.indexOf('uploadsSubmitted();')).toBeGreaterThan(submit.indexOf('wgpuQueueSubmit(gpu->queue'));
    expect(read('src/webgpu/upload_budget.h')).toContain('void onGpuIdle() { pendingBytes_ = unsubmittedBytes_; }');
    expect(read('tests/runner.cpp')).toContain('tests::testUploadBudgetKeepsUnsubmittedWhenGpuIdle();');
  });

  it('o present do jogo e o da splash fazem o poll depois do wgpuSurfacePresent', () => {
    for (const file of ['src/webgpu/surface.cpp', 'src/webgpu/splash.cpp']) {
      const source = read(file);
      const present = source.indexOf('wgpuSurfacePresent(gpu->surface);');
      expect(source.indexOf('pollCompletedUploads(gpu);', present), file).toBeGreaterThan(present);
    }
  });

  it('o lote fica ligado por padrão com a constante nomeada e o env só para medir', () => {
    const header = read('src/webgpu/upload_budget.h');
    expect(header).toMatch(/constexpr size_t kUploadBatchMiB = 64;/);
    const throttle = read('src/webgpu/upload_throttle.cpp');
    expect(throttle).toContain('uploadBatchBytesFromEnv(SDL_getenv("CORTEX_UPLOAD_BATCH_MB"))');
    expect(throttle).toContain('pollEachFrameFromEnv(SDL_getenv("CORTEX_POLL_EACH_FRAME"))');
  });

  it('os fontes estão no host e a conta pura está no harness de testes', () => {
    const cmake = read('CMakeLists.txt');
    for (const src of ['deferred_destroy.cpp', 'upload_budget.cpp', 'upload_throttle.cpp']) {
      expect(cmake).toContain(`src/webgpu/${src}`);
    }
    const tests = cmake.slice(cmake.indexOf('add_executable(cortex_host_tests'));
    expect(tests).toContain('tests/upload_budget_test.cpp');
    expect(tests).toContain('src/webgpu/upload_budget.cpp');
    expect(read('tests/runner.cpp')).toContain('tests::testUploadBudgetFlushesAtBatchAndResets();');
  });
});
