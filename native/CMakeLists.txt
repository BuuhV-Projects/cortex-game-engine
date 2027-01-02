cmake_minimum_required(VERSION 3.24)
project(cortex-native C CXX)

# Host nativo do cortex-game-engine (PRD-0004, M0).
# Deps prebuilt em third_party/ — rode native/scripts/fetch-deps.ps1 antes.

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(TP ${CMAKE_CURRENT_SOURCE_DIR}/third_party)

# WGSL do bloom (ADR-0147): o `.wgsl` é a FONTE ÚNICA da aparência, lida também
# pelo backend de browser do engine. Aqui ela vira um header com o texto embutido,
# pra o host não depender de arquivo em disco em runtime. `CMAKE_CONFIGURE_DEPENDS`
# faz o CMake reconfigurar sozinho quando o shader muda.
file(READ "${CMAKE_CURRENT_SOURCE_DIR}/shaders/bloom.wgsl" CORTEX_BLOOM_WGSL)
configure_file(
  "${CMAKE_CURRENT_SOURCE_DIR}/shaders/bloom_wgsl.h.in"
  "${CMAKE_CURRENT_BINARY_DIR}/generated/bloom_wgsl.h"
  @ONLY)
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS
  "${CMAKE_CURRENT_SOURCE_DIR}/shaders/bloom.wgsl")

add_executable(cortex_host
  src/main.cpp
  src/core/app_window.cpp
  src/core/dx12_compiler.cpp
  src/core/crash_handler.cpp
  src/core/frame_timing.cpp
  src/core/gc_stats.cpp
  src/core/game_config.cpp
  src/core/gdk.cpp
  src/core/steam.cpp
  src/core/steam_cloud.cpp
  src/core/steam_stats.cpp
  src/core/steam_user.cpp
  src/core/js_runtime.cpp
  src/core/relaunch.cpp
  src/napi/napi_util.cpp
  src/shims/animation_frame.cpp
  src/shims/clock.cpp
  src/shims/scene_mirror_shim.cpp
  src/shims/scene_mirror_shadow_shim.cpp
  src/shims/main_pass_shim.cpp
  src/shims/draw_batch_shim.cpp
  src/shims/geometry_registry_shim.cpp
  src/shims/shadow_alpha_clip_shim.cpp
  src/shims/shadow_wind_shim.cpp
  src/shims/shadow_water_shim.cpp
  src/shims/audio.cpp
  src/shims/audio_voices.cpp
  src/shims/audio_decode.cpp
  src/shims/files.cpp
  src/shims/image_decode.cpp
  src/shims/stb_image_impl.cpp
  src/shims/inflate.cpp
  src/shims/decompression.cpp
  src/shims/input.cpp
  src/shims/io_pool.cpp
  src/shims/pak.cpp
  src/shims/perf_arraybuffer.cpp
  src/shims/perf_stats.cpp
  src/shims/perf_trace.cpp
  src/shims/quit.cpp
  src/shims/rapier.cpp
  src/shims/raycast_shim.cpp
  src/physics/raycast/triangle_bvh.cpp
  src/physics/raycast/height_grid.cpp
  src/physics/raycast/instance_set.cpp
  src/physics/raycast/raycast_world.cpp
  src/shims/steam_api.cpp
  src/shims/text_raster.cpp
  src/shims/text_coverage.cpp
  src/shims/font_registry.cpp
  src/shims/canvas_blit.cpp
  src/canvas2d/blit.cpp
  src/shims/timers.cpp
  src/shims/user_storage.cpp
  src/shims/ktx2.cpp
  src/shims/ktx2_transcode.cpp
  ${TP}/basisu/basisu_transcoder.cpp
  ${TP}/zstd/zstddeclib.c
  src/webgpu/buffers.cpp
  src/webgpu/deferred_destroy.cpp
  src/webgpu/upload_budget.cpp
  src/webgpu/upload_throttle.cpp
  src/webgpu/pass_timing.cpp
  src/webgpu/commands.cpp
  src/webgpu/render_bundles.cpp
  src/webgpu/compute_pass.cpp
  src/webgpu/device.cpp
  src/webgpu/device_limits.cpp
  src/webgpu/error_scope_stack.cpp
  src/webgpu/pipeline_fallback.cpp
  src/webgpu/enums.cpp
  src/webgpu/layouts.cpp
  src/webgpu/napi_frame_stats.cpp
  src/webgpu/napi_stats.cpp
  src/webgpu/navigator.cpp
  src/webgpu/pipeline.cpp
  src/webgpu/render_bench.cpp
  src/webgpu/override_probe.cpp
  src/webgpu/depth_selftest.cpp
  src/webgpu/render_parity_capture.cpp
  src/render/geometry_registry.cpp
  src/render/shadow_pass.cpp
  src/render/shadow_pass_pipeline.cpp
  src/render/shadow_pass_status.cpp
  src/render/shadow_pass_target.cpp
  src/render/shadow_pass_uniforms.cpp
  src/render/instance_buffer_store.cpp
  src/render/alpha_clip_store.cpp
  src/render/alpha_clip_table.cpp
  src/render/wind_store.cpp
  src/render/water_store.cpp
  src/render/buffer_ref.cpp
  src/scene/scene_mirror.cpp
  src/scene/shadow_caster_enumerator.cpp
  src/scene/main_pass_culler.cpp
  src/scene/world_versions.cpp
  src/scene/main_pass_slots.cpp
  src/render/draw_batch.cpp
  src/scene/shadow_pass_gate.cpp
  src/webgpu/bloom.cpp
  src/webgpu/blit_shaders.cpp
  src/webgpu/hdr_composite.cpp
  src/webgpu/post_ao.cpp
  src/webgpu/post_chain.cpp
  src/webgpu/post_godrays.cpp
  src/webgpu/post_dof.cpp
  src/webgpu/post_math.cpp
  src/webgpu/post_params.cpp
  src/webgpu/post_pass.cpp
  src/webgpu/post_shaders.cpp
  src/webgpu/post_dof_shader.cpp
  src/webgpu/post_lens_shader.cpp
  src/webgpu/post_rain_shader.cpp
  src/webgpu/supersample.cpp
  src/webgpu/underwater.cpp
  src/webgpu/underwater_params.cpp
  src/webgpu/splash.cpp
  src/webgpu/surface.cpp
  src/webgpu/textures.cpp
)

# /EHs (não /EHsc) no funil dos bindings — ADR-0172/SPEC-0173. O `c` de /EHsc
# diz ao compilador que função `extern "C"` NUNCA lança, e `napi_callback` é um
# typedef declarado dentro de `extern "C"` (node_api). Sob essa promessa o
# try/catch do `guardedCall`, que embrulha justamente uma chamada por esse
# ponteiro, é código que o compilador pode considerar inalcançável. /EHs remove
# a suposição e mantém a blindagem real. (Propriedade de SOURCE entra depois das
# flags de alvo na linha do cl — o último /EH vence, mesmo padrão do
# cortex_hermes_embed abaixo.)
if(MSVC)
  set_source_files_properties(src/napi/napi_util.cpp PROPERTIES
    COMPILE_OPTIONS "/EHs")
endif()

# ── Hermes UPSTREAM (facebook/hermes) como SUBPROJETO (ADR-0122) ─────────────
# Substitui o fork Microsoft (jsr_*, NuGet 0.1.27 — ~4× mais lento no mesmo
# bytecode). Buildar do fonte no MESMO build garante flags/ABI idênticos entre
# o VM e o glue (hermes_embed) — headers do VM com defines diferentes quebram
# ABI em silêncio. fetch-deps clona o commit pinado em third_party/hermes-upstream/src.
set(HERMES_UPSTREAM ${TP}/hermes-upstream/src)
if(NOT EXISTS ${HERMES_UPSTREAM}/CMakeLists.txt)
  message(FATAL_ERROR "Hermes upstream não encontrado em ${HERMES_UPSTREAM} — rode native/scripts/fetch-deps.ps1")
endif()
set(HERMES_ENABLE_TEST_SUITE OFF CACHE BOOL "" FORCE)
# clang-cl: sem o default /EHsc do cl, alvos fora dos helpers do hermes (jsi)
# compilam SEM exceções e o jsi.cpp (usa throw) quebra. Diretiva de diretório
# sobrevive à reconstrução de CMAKE_CXX_FLAGS do hermes; alvos que pedem
# /EHs-c- explicitamente vencem (flag posterior).
if (CMAKE_CXX_COMPILER_ID STREQUAL "Clang" AND MSVC)
  add_compile_options(/EHsc)
endif()
add_subdirectory(${HERMES_UPSTREAM} hermes-upstream EXCLUDE_FROM_ALL)

# Glue de embedding: alvo próprio que herda includes/defines EXATOS do build do
# Hermes (via hermesNapi_obj) — o resto do host só vê napi_env + a API C dele.
add_library(cortex_hermes_embed STATIC src/core/hermes_embed.cpp)
target_link_libraries(cortex_hermes_embed PUBLIC hermesNapi_obj)
# ABI: o glue compila com as MESMAS defines de diretório do Hermes (HERMESVM_*,
# STATIC_HERMES, boost context…) — headers do VM com defines diferentes mudam
# layout em silêncio. A propriedade de diretório carrega o que o CMakeLists do
# Hermes declara via add_definitions, e se auto-atualiza num bump de commit.
get_directory_property(HERMES_DIR_DEFS DIRECTORY ${HERMES_UPSTREAM} COMPILE_DEFINITIONS)
target_compile_definitions(cortex_hermes_embed PRIVATE ${HERMES_DIR_DEFS})
if(MSVC)
  # Espelha o Hermes.cmake: sem exceções/RTTI (modelo do VM) + supressões dos
  # headers (C4576 compound literals, C4141 __forceinline+inline).
  # (as target_compile_options vêm DEPOIS do CMAKE_CXX_FLAGS na linha do cl —
  #  o último /EH vence, então o /EHsc global é sobrescrito aqui.)
  target_compile_options(cortex_hermes_embed PRIVATE /EHs-c- /GR- /wd4576 /wd4141)
endif()
target_include_directories(cortex_hermes_embed PRIVATE
  ${HERMES_UPSTREAM}/API/napi
  ${HERMES_UPSTREAM}/include/hermes/napi
  # llvh + gerados: o hermes injeta estes includes por diretório (não pela
  # interface dos targets) — espelham a linha de compile das TUs do próprio VM.
  # O llvh/gen/include tem os .inc pré-gerados (Attributes.inc etc.).
  ${HERMES_UPSTREAM}/external
  ${HERMES_UPSTREAM}/external/llvh/include
  ${HERMES_UPSTREAM}/external/llvh/gen/include
  ${CMAKE_BINARY_DIR}/hermes-upstream/include
  ${CMAKE_BINARY_DIR}/hermes-upstream/external/llvh/include
  ${CMAKE_BINARY_DIR}/hermes-upstream/lib/config
)

# js/src (prelude + main + three/webgpu) → esbuild → bundle único → hermesc
# → boot.hbc (console não faz parse de JS em runtime; PC segue igual por
# paridade). O esbuild resolve o three no node_modules da raiz do repo.
# hermesc é o do MESMO commit do runtime (bytecode acoplado à versão do VM).
set(HERMESC $<TARGET_FILE:hermesc>)
file(GLOB_RECURSE BOOT_JS_SOURCES ${CMAKE_CURRENT_SOURCE_DIR}/js/src/*.js)
add_custom_command(
  OUTPUT ${CMAKE_BINARY_DIR}/boot.bundle.js
  COMMAND node ${CMAKE_CURRENT_SOURCE_DIR}/scripts/bundle.mjs
          ${CMAKE_BINARY_DIR}/boot.bundle.js
  DEPENDS ${BOOT_JS_SOURCES} ${CMAKE_CURRENT_SOURCE_DIR}/scripts/bundle.mjs
  WORKING_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/..
  COMMENT "esbuild: js/src -> boot.bundle.js"
)
add_custom_command(
  OUTPUT ${CMAKE_BINARY_DIR}/boot.hbc
  COMMAND ${HERMESC} -emit-binary -w
          -out ${CMAKE_BINARY_DIR}/boot.hbc ${CMAKE_BINARY_DIR}/boot.bundle.js
  DEPENDS ${CMAKE_BINARY_DIR}/boot.bundle.js hermesc
  COMMENT "hermesc: boot.bundle.js -> boot.hbc"
)
add_custom_target(boot_hbc ALL DEPENDS ${CMAKE_BINARY_DIR}/boot.hbc)
add_dependencies(cortex_host boot_hbc)

target_include_directories(cortex_host PRIVATE
  ${CMAKE_CURRENT_BINARY_DIR}/generated  # bloom_wgsl.h (gerado do .wgsl)
  ${TP}/SDL3/include
  ${TP}/miniaudio
  ${TP}/stb
  ${TP}/basisu
  ${TP}/wgpu/include
  # node_api.h/js_native_api.h vendorizados no próprio hermes upstream.
  ${HERMES_UPSTREAM}/include/hermes/napi
)

# basis_universal transcoder (ADR-0108): habilita KTX2 COM supercompressão Zstd
# (ADR-0119: cor vira UASTC+RDO+zstd — ETC1S bandava os atlas de gradiente dos
# kits). O decoder é o zstddeclib.c single-file vendorizado do próprio basis
# (fetch-deps baixa). Vale pro basisu_transcoder.cpp E pro ktx2.cpp (que inclui
# o header e precisa ver o ktx2_transcoder, gated por BASISD_SUPPORT_KTX2) —
# hoje o include mora no ktx2_transcode.cpp (SPEC-0287).
target_compile_definitions(cortex_host PRIVATE
  BASISD_SUPPORT_KTX2=1
  BASISD_SUPPORT_KTX2_ZSTD=1
)
# zstddeclib.c é C (não C++) — compila como C pra não quebrar no MSVC. O layout
# third_party/zstd/{zstd.h,zstddeclib.c} espelha o repo do basis (o transcoder
# inclui "../zstd/zstd.h").
set_source_files_properties(${TP}/zstd/zstddeclib.c PROPERTIES LANGUAGE C)

# Rapier nativo (crate Rust em rapier-native/). O `yarn build:host` roda o
# `cargo build --release` antes deste configure (SPEC-0260); o fetch-deps NÃO
# cobre isso porque é código nosso.
set(RAPIER_NATIVE ${CMAKE_CURRENT_SOURCE_DIR}/rapier-native/target/release)

# Stack de 10 MB como os executáveis do próprio Hermes (Hermes.cmake): o
# interpretador usa stack nativa funda — com o 1 MB default do MSVC o bundle
# grande do jogo estourava (segfault no boot).
if(MSVC)
  target_link_options(cortex_host PRIVATE /STACK:10000000)
endif()

target_link_libraries(cortex_host PRIVATE
  ${TP}/SDL3/lib/x64/SDL3.lib
  ${TP}/wgpu/lib/wgpu_native.dll.lib
  cortex_hermes_embed
  hermesNapi
  # Fecho transitivo do runtime upstream: o hermescompiler é o agregado com
  # LLVHSupport/hermesSupport/HBC etc. (o LINK_OBJLIBS do hermes não propaga
  # tudo pra consumidores externos); jsi/hermesapi completam a JSI usada pelo VM.
  hermescompiler
  hermesapi
  hermesInternalBytecode
  jsi
  ${RAPIER_NATIVE}/rapier_native.dll.lib
)

# ── Microsoft GDK (app model console/Xbox — M3, PRD-0004) ────────────────────
# OPT-IN: -DCORTEX_GDK=ON liga o app model GDK (XGameRuntime). O GDK é
# PRÉ-REQUISITO (instalado à parte, não vem no fetch-deps — ver architecture.md).
# Público (Gaming.Desktop.x64) roda sem NDA; alvos de console exigem ID@Xbox+GDKX.
option(CORTEX_GDK "Linka o Microsoft GDK (XGameRuntime) — app model console/Xbox" OFF)
if(CORTEX_GDK)
  # Acha o XGameRuntime.h da MAIOR versão instalada do GDK (windows/ = desktop).
  file(GLOB _gdk_hdrs "C:/Program Files (x86)/Microsoft GDK/*/windows/include/XGameRuntime.h")
  if(NOT _gdk_hdrs)
    message(FATAL_ERROR "CORTEX_GDK=ON mas o GDK não foi achado — instale: https://github.com/microsoft/GDK#installation")
  endif()
  list(SORT _gdk_hdrs)
  list(GET _gdk_hdrs -1 _gdk_hdr)
  get_filename_component(GDK_INC "${_gdk_hdr}" DIRECTORY)          # .../windows/include
  get_filename_component(GDK_WIN "${GDK_INC}" DIRECTORY)          # .../windows
  message(STATUS "GDK: ${GDK_WIN}")
  target_include_directories(cortex_host PRIVATE "${GDK_INC}")
  target_link_libraries(cortex_host PRIVATE "${GDK_WIN}/lib/x64/xgameruntime.lib")
  target_compile_definitions(cortex_host PRIVATE CORTEX_GDK=1)
endif()

# ── Steamworks SDK (release PC/Steam) ───────────────────────────────────────
# OPT-IN: -DCORTEX_STEAM=ON. O SDK é PRÉ-REQUISITO (baixe em partner.steamgames.com
# — atrás de login, como o GDK; não vem no fetch-deps). Ponha em
# native/third_party/steamworks (ou defina STEAMWORKS_SDK).
#
# NÃO existe -DCORTEX_STEAM_APPID (ADR-0174): o app id é DADO do jogo, lido do
# `cortex.json` em runtime, então UM host serve qualquer título. Aqui se decide
# só se o SDK é linkado — o número vem do projeto.
option(CORTEX_STEAM "Linka o Steamworks SDK (release PC/Steam)" OFF)
if(CORTEX_STEAM)
  set(STEAM_SDK "$ENV{STEAMWORKS_SDK}")
  if(NOT STEAM_SDK)
    set(STEAM_SDK "${CMAKE_CURRENT_SOURCE_DIR}/third_party/steamworks")
  endif()
  if(NOT EXISTS "${STEAM_SDK}/public/steam/steam_api.h")
    message(FATAL_ERROR "CORTEX_STEAM=ON mas o Steamworks SDK não foi achado em '${STEAM_SDK}' — baixe em partner.steamgames.com e extraia p/ native/third_party/steamworks (ou defina STEAMWORKS_SDK).")
  endif()
  message(STATUS "Steamworks SDK: ${STEAM_SDK}")
  target_include_directories(cortex_host PRIVATE "${STEAM_SDK}/public")
  target_link_libraries(cortex_host PRIVATE "${STEAM_SDK}/redistributable_bin/win64/steam_api64.lib")
  target_compile_definitions(cortex_host PRIVATE CORTEX_STEAM=1)
  # steam_api64.dll + steam_appid.txt (DEV — 480; NÃO incluir no release) ao lado do exe
  add_custom_command(TARGET cortex_host POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy_if_different
      "${STEAM_SDK}/redistributable_bin/win64/steam_api64.dll"
      "${CMAKE_CURRENT_SOURCE_DIR}/steam/steam_appid.txt"
      $<TARGET_FILE_DIR:cortex_host>
  )
endif()

# DLLs ao lado do executável
# (hermes agora é ESTÁTICO no exe — sem hermes.dll; ADR-0122)
# Alvo sem OUTPUT: roda em TODA compilação, não só quando o exe é religado (SPEC-0660). Como
# POST_BUILD do cortex_host, a DLL nova do Rapier não era copiada se o exe não precisasse religar.
# O selo marca a compilação que terminou: o export compara os fontes com ele (host-freshness.mjs).
add_custom_target(host_runtime_files ALL
  COMMAND ${CMAKE_COMMAND} -E copy_if_different
    ${TP}/SDL3/lib/x64/SDL3.dll
    ${TP}/wgpu/lib/wgpu_native.dll
    ${RAPIER_NATIVE}/rapier_native.dll
    ${TP}/fonts/Roboto-Medium.ttf
    $<TARGET_FILE_DIR:cortex_host>
  COMMAND ${CMAKE_COMMAND} -E touch $<TARGET_FILE_DIR:cortex_host>/host-build.stamp
  VERBATIM
)
add_dependencies(host_runtime_files cortex_host)
# DXC (SPEC-0731): o fetch-deps baixa; sem ele o host cai no FXC, então a cópia é opcional e
# decidida na hora do build (um if(EXISTS) aqui valeria só no configure).
set(DXC_DLL ${TP}/dxc/bin/x64/dxcompiler.dll)
add_custom_command(TARGET host_runtime_files POST_BUILD
  COMMAND ${CMAKE_COMMAND} -DSRC=${DXC_DLL} -DDST_DIR=$<TARGET_FILE_DIR:cortex_host>
    -P ${CMAKE_CURRENT_SOURCE_DIR}/scripts/copy-if-exists.cmake
  VERBATIM)

# ── Testes unitários do host (TDR-0004) ──────────────────────────────────────
# Só unidades PURAS (enums, matemática BC7, logging em arquivo) — sem device
# wgpu, sem NAPI env, sem Hermes: compila em segundos e roda sem o jogo.
# Rodar: cmake --build build --target cortex_host_tests && build/cortex_host_tests
# (ou native/scripts/run-native-tests.ps1, que resolve o dev shell do VS).
add_executable(cortex_host_tests
  tests/runner.cpp
  tests/enums_test.cpp
  tests/ktx2_math_test.cpp
  tests/crash_handler_test.cpp
  tests/game_config_test.cpp
  tests/steam_cloud_test.cpp
  tests/scene_mirror_test.cpp
  tests/scene_mirror_dirty_test.cpp
  tests/shadow_caster_enumerator_test.cpp
  tests/main_pass_culler_test.cpp
  tests/world_versions_test.cpp
  tests/main_pass_slots_test.cpp
  tests/draw_batch_test.cpp
  tests/shadow_pass_gate_test.cpp
  tests/shadow_pass_exclusion_test.cpp
  tests/shadow_pass_status_test.cpp
  tests/shadow_pass_uniforms_test.cpp
  tests/shadow_wind_test.cpp
  tests/shadow_water_test.cpp
  tests/shadow_math_test.cpp
  tests/pipeline_cache_test.cpp
  tests/geometry_registry_test.cpp
  tests/buffer_ownership_test.cpp
  tests/shadow_pass_position_format_test.cpp
  tests/gc_stats_test.cpp
  tests/napi_frame_stats_test.cpp
  tests/pass_timing_stats_test.cpp
  tests/blit_test.cpp
  tests/underwater_test.cpp
  tests/post_chain_test.cpp
  tests/post_fog_test.cpp
  tests/post_ao_test.cpp
  tests/post_godrays_test.cpp
  tests/post_dof_test.cpp
  tests/post_lens_test.cpp
  tests/post_rain_test.cpp
  tests/raycast_test.cpp
  tests/raycast_parity_test.cpp
  tests/raycast_grid_test.cpp
  tests/window_size_test.cpp
  tests/inflate_test.cpp
  tests/audio_decode_test.cpp
  tests/audio_voices_test.cpp
  tests/font_registry_test.cpp
  tests/text_coverage_test.cpp
  tests/relaunch_test.cpp
  tests/dx12_compiler_test.cpp
  tests/upload_budget_test.cpp
  tests/device_limits_test.cpp
  tests/error_scope_stack_test.cpp
  tests/pak_test.cpp
  src/shims/pak.cpp
  src/shims/font_registry.cpp
  src/shims/text_coverage.cpp
  src/shims/inflate.cpp
  src/shims/audio_decode.cpp
  src/shims/audio_voices.cpp
  src/shims/stb_image_impl.cpp
  src/physics/raycast/triangle_bvh.cpp
  src/physics/raycast/height_grid.cpp
  src/physics/raycast/instance_set.cpp
  src/physics/raycast/raycast_world.cpp
  src/webgpu/enums.cpp
  src/webgpu/underwater_params.cpp
  src/webgpu/post_params.cpp
  src/webgpu/post_math.cpp
  src/webgpu/post_shaders.cpp
  src/webgpu/post_dof_shader.cpp
  src/webgpu/post_lens_shader.cpp
  src/webgpu/post_rain_shader.cpp
  src/webgpu/blit_shaders.cpp
  src/webgpu/device_limits.cpp
  src/webgpu/error_scope_stack.cpp
  src/webgpu/upload_budget.cpp
  src/core/crash_handler.cpp
  src/core/relaunch.cpp
  src/core/dx12_compiler.cpp
  src/core/gc_stats.cpp
  src/webgpu/napi_frame_stats.cpp
  src/core/game_config.cpp
  src/core/steam_cloud.cpp
  src/scene/scene_mirror.cpp
  src/scene/shadow_caster_enumerator.cpp
  src/scene/main_pass_culler.cpp
  src/scene/world_versions.cpp
  src/scene/main_pass_slots.cpp
  src/render/draw_batch.cpp
  src/scene/shadow_pass_gate.cpp
  src/render/shadow_pass_status.cpp
  src/render/shadow_pass_uniforms.cpp
  src/render/geometry_registry.cpp
  src/render/alpha_clip_table.cpp
  src/render/wind_store.cpp
  src/render/water_store.cpp
  src/canvas2d/blit.cpp
)
target_include_directories(cortex_host_tests PRIVATE
  ${TP}/wgpu/include
  ${TP}/stb
  ${TP}/miniaudio
  ${TP}/SDL3/include
)
# As vozes de áudio (SPEC-0730) testam com a SDL de verdade, no driver dummy.
target_link_libraries(cortex_host_tests PRIVATE ${TP}/SDL3/lib/x64/SDL3.lib)
# Fixtures binárias dos testes (ex.: .ogg do audio_decode_test, SPEC-0700).
target_compile_definitions(cortex_host_tests PRIVATE
  CORTEX_TEST_FIXTURES="${CMAKE_CURRENT_SOURCE_DIR}/tests/fixtures"
  CORTEX_DEFAULT_UI_FONT="${TP}/fonts/Roboto-Medium.ttf"
  CORTEX_UI_FONT_FIXTURE="${CMAKE_CURRENT_SOURCE_DIR}/fixtures/ui-font/assets/ui/fonts/BebasNeue-Regular.ttf")
# A DLL pinada do DXC (SPEC-0731), quando o fetch-deps já a baixou.
if(EXISTS ${DXC_DLL})
  target_compile_definitions(cortex_host_tests PRIVATE CORTEX_TEST_DXC_DLL="${DXC_DLL}")
endif()
