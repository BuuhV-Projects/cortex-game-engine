/**
 * Funções do wgpu-native que só existem no cabeçalho (SPEC-0761).
 *
 * No wgpu-native v29.0.1.1 estas funções têm o corpo `unimplemented!()` (`src/unimplemented.rs` da tag): chamar uma
 * delas dá panic "not implemented" e derruba o jogo, como o `wgpuBufferGetMapState` derrubou o boot. O cabeçalho as
 * declara e o link passa, então só este teste vê. Ao trocar a versão no `fetch-deps.ps1`, refaça a lista a partir do
 * `src/unimplemented.rs` da tag nova.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const NATIVE = path.resolve(__dirname, '../../native');
const WGPU_VERSION = 'v29.0.1.1';
const SOURCE_EXTENSIONS = new Set(['.c', '.cc', '.cpp', '.h', '.hpp']);

const UNIMPLEMENTED = [
  'wgpuGetProcAddress',
  'wgpuBindGroupSetLabel',
  'wgpuBindGroupLayoutSetLabel',
  'wgpuBufferGetMapState',
  'wgpuBufferSetLabel',
  'wgpuCommandBufferSetLabel',
  'wgpuCommandEncoderSetLabel',
  'wgpuComputePassEncoderSetLabel',
  'wgpuComputePipelineSetLabel',
  'wgpuDeviceCreateComputePipelineAsync',
  'wgpuDeviceCreateRenderPipelineAsync',
  'wgpuDeviceGetAdapterInfo',
  'wgpuDeviceGetLostFuture',
  'wgpuDeviceSetLabel',
  'wgpuInstanceGetWGSLLanguageFeatures',
  'wgpuInstanceHasWGSLLanguageFeature',
  'wgpuPipelineLayoutSetLabel',
  'wgpuQuerySetSetLabel',
  'wgpuQueueSetLabel',
  'wgpuRenderBundleSetLabel',
  'wgpuRenderBundleEncoderSetLabel',
  'wgpuRenderPassEncoderSetLabel',
  'wgpuRenderPipelineSetLabel',
  'wgpuSamplerSetLabel',
  'wgpuShaderModuleGetCompilationInfo',
  'wgpuShaderModuleSetLabel',
  'wgpuSupportedWGSLLanguageFeaturesFreeMembers',
  'wgpuSurfaceSetLabel',
  'wgpuTextureSetLabel',
  'wgpuTextureViewSetLabel',
  'wgpuInstanceWaitAny',
  'wgpuExternalTextureSetLabel',
  'wgpuExternalTextureAddRef',
  'wgpuExternalTextureRelease',
  'wgpuTextureGetTextureBindingViewDimension',
];

/** Os fontes do host (sem `third_party` e `build`, que são junctions). */
function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return SOURCE_EXTENSIONS.has(path.extname(entry.name)) ? [full] : [];
  });
}

/** O código sem os comentários (um comentário pode citar a função para explicar por que não a usa). */
const stripComments = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

describe('funções não implementadas do wgpu-native (SPEC-0761)', () => {
  it(`a lista é a do ${WGPU_VERSION}, a versão que o fetch-deps baixa`, () => {
    const fetchDeps = fs.readFileSync(path.join(NATIVE, 'scripts/fetch-deps.ps1'), 'utf8');
    expect(fetchDeps).toContain(`$WGPU_VERSION  = '${WGPU_VERSION}'`);
  });

  it('o host não chama nenhuma delas (cada uma dá panic "not implemented")', () => {
    const calls: string[] = [];
    for (const dir of ['src', 'tests']) {
      for (const file of sourceFiles(path.join(NATIVE, dir))) {
        const code = stripComments(fs.readFileSync(file, 'utf8'));
        for (const name of UNIMPLEMENTED) {
          if (new RegExp(`\\b${name}\\b`).test(code)) calls.push(`${path.relative(NATIVE, file)}: ${name}`);
        }
      }
    }
    expect(calls).toEqual([]);
  });
});
