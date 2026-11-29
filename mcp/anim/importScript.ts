/**
 * Script do Blender do `anim_import_fbx` (SPEC-0772 §1): cada FBX vira um GLB só com o esqueleto e a animação,
 * amostrada quadro a quadro. Determinístico: só a lista de trabalhos muda.
 */

export interface ImportJob {
  /** FBX de entrada (caminho absoluto). */
  fbx: string
  /** GLB de saída (caminho absoluto). */
  glb: string
}

export function buildImportScript(jobs: readonly ImportJob[]): string {
  return `import bpy

JOBS = ${JSON.stringify(jobs)}

for job in JOBS:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=job['fbx'])
    if not any(o.type == 'ARMATURE' for o in bpy.data.objects):
        raise RuntimeError('sem esqueleto: ' + job['fbx'])
    # a biblioteca é só movimento: a malha, se veio, sai
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        bpy.data.objects.remove(o, do_unlink=True)
    if not bpy.data.actions:
        raise RuntimeError('sem animacao: ' + job['fbx'])
    start = min(a.frame_range[0] for a in bpy.data.actions)
    end = max(a.frame_range[1] for a in bpy.data.actions)
    bpy.context.scene.frame_start = int(start)
    bpy.context.scene.frame_end = int(end)
    bpy.ops.export_scene.gltf(filepath=job['glb'], export_format='GLB', export_yup=True, export_skins=True,
                              export_animations=True, export_force_sampling=True, export_frame_range=True)
print('IMPORT_DONE', len(JOBS))
`
}
