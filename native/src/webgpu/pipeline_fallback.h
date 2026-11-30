// pipeline_fallback — pipeline que NÃO desenha, no lugar de um pipeline
// inválido (SPEC-0783). Um pipeline inválido ligado num passe invalida o
// encoder e o submit derruba o host (pânico do wgpu); este é compatível com o
// mesmo passe e com qualquer bind group/vertex buffer que o JS ligue.
#pragma once

#include <webgpu/webgpu.h>

#include <string>

namespace webgpu {

// Cria `desc` num escopo de validação do host. Com erro, solta o pipeline
// inválido, registra `[pipeline seguro]` no error_log, repassa o erro ao escopo
// que o JS abriu (ErrorScopeStack) e devolve o pipeline seguro.
WGPURenderPipeline createRenderPipelineOrSafe(WGPUDevice device,
                                              const WGPURenderPipelineDescriptor& desc);

}  // namespace webgpu
