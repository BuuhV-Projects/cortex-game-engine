/**
 * Script do Blender do `anim_import_fbx` (SPEC-0772 §1): cada FBX vira um GLB só com o esqueleto e a animação,
 * amostrada quadro a quadro. Determinístico: só a lista de trabalhos muda. Arquivo que falha (sem esqueleto, sem
 * animação, FBX quebrado) é pulado e vai para o relatório: um arquivo ruim não derruba a biblioteca.
 */

export interface ImportJob {
  /** FBX de entrada (caminho absoluto). */
  fbx: string
  /** GLB de saída (caminho absoluto). */
  glb: string
}

/** O que o script grava em `reportPath`: os arquivos pulados e o motivo. */
export interface ImportReport {
  failed: Array<{ fbx: string; reason: string }>
}

export function buildImportScript(jobs: readonly ImportJob[], reportPath: string): string {
  return `import json

import bpy

JOBS = ${JSON.stringify(jobs)}
REPORT = ${JSON.stringify(reportPath)}
failed = []

for job in JOBS:
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.fbx(filepath=job['fbx'])
        if not any(o.type == 'ARMATURE' for o in bpy.data.objects):
            raise RuntimeError('sem esqueleto')
        # a biblioteca é só movimento: a malha, se veio, sai
        for o in [o for o in bpy.data.objects if o.type == 'MESH']:
            bpy.data.objects.remove(o, do_unlink=True)
        if not bpy.data.actions:
            raise RuntimeError('sem animacao')
        bpy.context.scene.frame_start = int(min(a.frame_range[0] for a in bpy.data.actions))
        bpy.context.scene.frame_end = int(max(a.frame_range[1] for a in bpy.data.actions))
        bpy.ops.export_scene.gltf(filepath=job['glb'], export_format='GLB', export_yup=True, export_skins=True,
                                  export_animations=True, export_force_sampling=True, export_frame_range=True)
    except Exception as err:  # noqa: BLE001 - qualquer falha de um arquivo vira linha do relatório
        failed.append({'fbx': job['fbx'], 'reason': str(err).strip().splitlines()[-1] if str(err).strip() else type(err).__name__})

with open(REPORT, 'w') as f:
    json.dump({'failed': failed}, f)
print('IMPORT_DONE', len(JOBS) - len(failed), 'de', len(JOBS))
`
}
