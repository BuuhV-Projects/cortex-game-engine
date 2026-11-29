/**
 * Script Python da folha de quadros (SPEC-0766, SPEC-0768). Determinístico. Eixos do Blender: Z cima; a frente do
 * modelo (o +Z do glTF) é o −Y.
 */

export interface PreviewScriptOptions {
  glbPath: string
  outPng: string
  /** Onde o script grava o centro e o lado do enquadramento (JSON). */
  framingPath: string
  workDir: string
  frames: number
  views: readonly string[]
  /** Lado de cada quadro, em px. */
  size: number
  /** O GLB traz o clipe a mostrar; sem isso, é a pose de descanso. */
  animated: boolean
  /** Desenha os ossos por cima da malha translúcida. */
  skeleton: boolean
}

const py = (value: boolean): string => (value ? 'True' : 'False')

export function buildPreviewScript(o: PreviewScriptOptions): string {
  return `\
import bpy, json, os, math, mathutils
import numpy as np

GLB = ${JSON.stringify(o.glbPath)}
OUT = ${JSON.stringify(o.outPng)}
FRAMING = ${JSON.stringify(o.framingPath)}
WORK = ${JSON.stringify(o.workDir)}
FRAMES = ${o.frames}
VIEWS = ${JSON.stringify(o.views)}
SIZE = ${o.size}
ANIMATED = ${py(o.animated)}
SKELETON = ${py(o.skeleton)}
MARGIN = 1.1
XRAY_ALPHA = 0.35
# raio do osso desenhado, como fracao do tamanho do modelo, e onde fica a parte mais larga dele
BONE_RADIUS = 0.012
BONE_WAIST = 0.15
QUARTER = math.pi / 2.0
# por vista: de onde a camera olha e o giro dela (Euler XYZ). O giro e explicito: derivar do vetor deixa a vista de
# cima a merce de um caso degenerado, e a medida que a ferramenta informa tem de bater com a imagem
CAMERAS = {
    'front': ((0.0, -1.0, 0.0), (QUARTER, 0.0, 0.0)),
    'back': ((0.0, 1.0, 0.0), (QUARTER, 0.0, 2.0 * QUARTER)),
    'side': ((1.0, 0.0, 0.0), (QUARTER, 0.0, QUARTER)),
    'top': ((0.0, 0.0, 1.0), (0.0, 0.0, 0.0)),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene

actions = list(bpy.data.actions)
if ANIMATED and not actions:
    raise SystemExit('ANIM_ERROR o importador nao criou acao para o clipe')
start = min((a.frame_range[0] for a in actions), default=0.0)
end = max((a.frame_range[1] for a in actions), default=0.0)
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
    if SKELETON:
        sc.display.shading.show_xray = True
        sc.display.shading.xray_alpha = XRAY_ALPHA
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

# o importador cria uma malha de exibicao dos ossos (a Icosphere de 1 m): fica fora do enquadramento
shapes = {pb.custom_shape for o in sc.objects if o.type == 'ARMATURE' for pb in o.pose.bones if pb.custom_shape}
pts = []
for o in sc.objects:
    if o.type == 'MESH' and o not in shapes and not o.hide_render:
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
with open(FRAMING, 'w') as f:
    json.dump({'center': [center.x, center.y, center.z], 'scale': extent * MARGIN}, f)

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

armatures = [o for o in sc.objects if o.type == 'ARMATURE']
bone_material = bpy.data.materials.new('AB')
bone_material.diffuse_color = (1.0, 0.05, 0.05, 1.0)
overlay = []

def draw_bones():
    """Um octaedro por osso, da cabeca a cauda, na pose do quadro atual."""
    for o in overlay:
        bpy.data.objects.remove(o, do_unlink=True)
    overlay.clear()
    bpy.context.view_layer.update()
    for arm in armatures:
        for pb in arm.pose.bones:
            head = arm.matrix_world @ pb.head
            tail = arm.matrix_world @ pb.tail
            axis = tail - head
            if axis.length < 1e-6:
                continue
            turn = axis.to_track_quat('Z', 'Y')
            radius = min(extent * BONE_RADIUS, axis.length * 0.3)
            waist = head + axis * BONE_WAIST
            ring = [waist + turn @ mathutils.Vector((sx * radius, sy * radius, 0.0)) for sx, sy in ((1, 0), (0, 1), (-1, 0), (0, -1))]
            verts = [tuple(v) for v in (head, *ring, tail)]
            faces = [(0, 2, 1), (0, 3, 2), (0, 4, 3), (0, 1, 4), (5, 1, 2), (5, 2, 3), (5, 3, 4), (5, 4, 1)]
            mesh = bpy.data.meshes.new('AB')
            mesh.from_pydata(verts, [], faces)
            mesh.materials.append(bone_material)
            ob = bpy.data.objects.new('AB', mesh)
            sc.collection.objects.link(ob)
            overlay.append(ob)

def load(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    return px.reshape(h, w, 4)

rows = []
for view in VIEWS:
    direction, turn = CAMERAS[view]
    cam.location = center + mathutils.Vector(direction) * extent * 4.0
    cam.rotation_euler = turn
    cells = []
    for i in range(FRAMES):
        f = start + (end - start) * i / max(FRAMES - 1, 1)
        sc.frame_set(int(math.floor(f)), subframe=f - math.floor(f))
        if SKELETON:
            draw_bones()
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
