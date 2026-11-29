import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildGlb, parseGlb, readAnimations } from '../../electron/renderer/glbAnimations.js'
import { runBlender } from '../assets/renderThumbnails.js'

/**
 * Folha de quadros de um clipe (SPEC-0766): o Blender headless importa uma cópia do GLB só com o clipe pedido e
 * desenha uma linha por vista e uma coluna por instante. É o que o Claude olha para corrigir as poses.
 */

export type ClipView = 'front' | 'side' | 'back' | 'top'
export const CLIP_VIEWS: readonly ClipView[] = ['front', 'side', 'back', 'top']

export const DEFAULT_FRAMES = 6
export const MIN_FRAMES = 2
export const MAX_FRAMES = 12
export const DEFAULT_CELL_PX = 256
export const MIN_CELL_PX = 128
export const MAX_CELL_PX = 512

export interface ClipSheetOptions {
  frames?: number
  views?: readonly ClipView[]
  /** Lado de cada quadro, em px. */
  size?: number
  blenderBin: string
}

export interface ClipSheet {
  png: Buffer
  /** Instante (s) de cada coluna. */
  times: number[]
  views: ClipView[]
  duration: number
}

/** Cópia do GLB só com o clipe `name`: o JSON com uma animação, o BIN igual (o que sobra nele fica sem uso). */
export function soloClipGlb(glb: Uint8Array, name: string): Uint8Array {
  const { json, bin } = parseGlb(glb)
  const animations = (json.animations ?? []) as Array<{ name?: string }>
  const index = animations.findIndex((a, i) => (a.name ?? `animation_${i}`) === name)
  if (index < 0) throw new Error(`clipe "${name}" não existe no GLB (há: ${animations.map((a, i) => a.name ?? `animation_${i}`).join(', ') || 'nenhum'})`)
  return buildGlb({ ...json, animations: [animations[index]] }, bin)
}

/** Duração do clipe: o maior tempo entre os canais. */
export function clipDuration(glb: Uint8Array, name: string): number {
  const clip = readAnimations(glb).find((c) => c.name === name)
  if (!clip) throw new Error(`clipe "${name}" não existe no GLB`)
  let end = 0
  for (const ch of clip.channels) for (const t of ch.times) end = Math.max(end, t)
  return end
}

/** Script Python determinístico. Eixos do Blender: Z cima; a frente do modelo (o +Z do glTF) é o −Y. */
export function buildPreviewScript(glbPath: string, outPng: string, workDir: string, frames: number, views: readonly ClipView[], size: number): string {
  return `\
import bpy, os, math, mathutils
import numpy as np

GLB = ${JSON.stringify(glbPath)}
OUT = ${JSON.stringify(outPng)}
WORK = ${JSON.stringify(workDir)}
FRAMES = ${frames}
VIEWS = ${JSON.stringify(views)}
SIZE = ${size}
MARGIN = 1.1
# de onde a câmera olha, por vista
DIRECTIONS = {
    'front': (0.0, -1.0, 0.0),
    'back': (0.0, 1.0, 0.0),
    'side': (1.0, 0.0, 0.0),
    'top': (0.0, 0.0, 1.0),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene

actions = list(bpy.data.actions)
if not actions:
    raise SystemExit('ANIM_ERROR o importador nao criou acao para o clipe')
start = min(a.frame_range[0] for a in actions)
end = max(a.frame_range[1] for a in actions)
# o importador deixa a primeira animacao ativa; sem acao ativa, liga a unica que existe
for o in sc.objects:
    ad = o.animation_data
    if ad is not None and ad.action is None and len(actions) == 1:
        try:
            ad.action = actions[0]
        except Exception:
            pass

for eng in ('BLENDER_WORKBENCH', 'BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try:
        sc.render.engine = eng
        break
    except Exception:
        continue
try:
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'TEXTURE'
except Exception:
    pass
world = bpy.data.worlds.new('AW')
world.color = (0.85, 0.87, 0.90)
sc.world = world
try:
    sc.view_settings.view_transform = 'Standard'
except Exception:
    pass
sc.render.resolution_x = SIZE
sc.render.resolution_y = SIZE
sc.render.resolution_percentage = 100
sc.render.film_transparent = False
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'

pts = []
for o in sc.objects:
    if o.type == 'MESH':
        for corner in o.bound_box:
            pts.append(o.matrix_world @ mathutils.Vector(corner))
if not pts:
    for o in sc.objects:
        pts.append(o.matrix_world.translation.copy())
if not pts:
    raise SystemExit('ANIM_ERROR GLB sem objeto para enquadrar')
mn = mathutils.Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
mx = mathutils.Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
center = (mn + mx) / 2.0
extent = max((mx - mn).length, 0.01)

cam_data = bpy.data.cameras.new('AC')
cam_data.type = 'ORTHO'
cam_data.ortho_scale = extent * MARGIN
cam_data.clip_start = 0.001
cam_data.clip_end = extent * 20.0
cam = bpy.data.objects.new('AC', cam_data)
sc.collection.objects.link(cam)
sc.camera = cam
sun = bpy.data.objects.new('AS', bpy.data.lights.new('AS', 'SUN'))
sc.collection.objects.link(sun)

def load(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)

rows = []
for view in VIEWS:
    d = mathutils.Vector(DIRECTIONS[view])
    cam.location = center + d * extent * 4.0
    # a camera olha pelo -Z dela e o Y dela e o "para cima" da imagem
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    cells = []
    for i in range(FRAMES):
        f = start + (end - start) * i / max(FRAMES - 1, 1)
        sc.frame_set(int(math.floor(f)), subframe=f - math.floor(f))
        path = os.path.join(WORK, '%s_%02d.png' % (view, i))
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        cells.append(load(path))
    rows.append(np.hstack(cells))

# os pixels do Blender comecam embaixo: a primeira vista vai em cima
sheet = np.vstack(rows[::-1])
out = bpy.data.images.new('sheet', width=sheet.shape[1], height=sheet.shape[0], alpha=True)
out.pixels.foreach_set(sheet.ravel())
out.filepath_raw = OUT
out.file_format = 'PNG'
out.save()
print('ANIM_DONE')
`
}

/**
 * Renderiza a folha de quadros do clipe `clip` do GLB.
 * @throws Error sem o clipe, sem Blender ou se o Blender não gravar a folha.
 */
export async function renderClipSheet(glb: Uint8Array, clip: string, opts: ClipSheetOptions): Promise<ClipSheet> {
  const frames = opts.frames ?? DEFAULT_FRAMES
  const views = [...(opts.views?.length ? opts.views : (['front', 'side'] as const))]
  const duration = clipDuration(glb, clip)
  const solo = soloClipGlb(glb, clip)
  const work = await mkdtemp(join(tmpdir(), 'cortex_anim_'))
  try {
    const glbPath = join(work, 'clip.glb')
    const outPng = join(work, 'sheet.png')
    const script = join(work, 'preview.py')
    await writeFile(glbPath, solo)
    await writeFile(script, buildPreviewScript(glbPath, outPng, work, frames, views, opts.size ?? DEFAULT_CELL_PX), 'utf-8')
    await runBlender(opts.blenderBin, script)
    if (!existsSync(outPng)) throw new Error('o Blender rodou mas não gravou a folha de quadros')
    const times = Array.from({ length: frames }, (_, i) => (duration * i) / (frames - 1))
    return { png: await readFile(outPng), times, views, duration }
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => undefined)
  }
}
