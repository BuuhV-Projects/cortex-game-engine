import type { RigBone } from './rigBones.js'

/**
 * Script Python do `anim_rig` (SPEC-0768, ADR-0767): importa o GLB, cria o `Armature` com os ossos dados, pesa as
 * malhas por bone heat com a limpeza por vértice e exporta o GLB com skin. Determinístico: só os dados mudam.
 *
 * O bone heat roda numa cópia SOLDADA de cada malha: no glTF os vértices vêm duplicados por face (normal chapada,
 * costura de UV), a malha fica em ilhas soltas e o heat não acha solução. Os pesos voltam para os vértices
 * originais pela posição; a malha que é exportada não é soldada.
 */

/** O que o script grava em `reportPath` (JSON). */
export interface RigReport {
  bones: number
  meshes: number
  vertices: number
  /** Vértices que o bone heat deixou sem peso e receberam dos ossos mais próximos. */
  fallbackVertices: number
}

export const MAX_INFLUENCES = 4
export const MIN_WEIGHT = 0.01

/** Ossos em coordenadas do glTF (Y cima, Z frente); o script os leva ao Blender (Z cima, −Y frente). */
export function buildRigScript(glbIn: string, glbOut: string, reportPath: string, bones: readonly RigBone[]): string {
  return `\
import bpy, bmesh, json, mathutils
from mathutils import kdtree

GLB_IN = ${JSON.stringify(glbIn)}
GLB_OUT = ${JSON.stringify(glbOut)}
REPORT = ${JSON.stringify(reportPath)}
BONES = json.loads(${JSON.stringify(JSON.stringify(bones))})
MAX_INFLUENCES = ${MAX_INFLUENCES}
MIN_WEIGHT = ${MIN_WEIGHT}
NEAREST_BONES = 2
DISTANCE_POWER = 4
MIN_DISTANCE = 1e-5
# vertices a menos disto (fracao do tamanho da malha) sao o mesmo ponto na copia soldada
WELD_RATIO = 1e-5

def to_blender(p):
    return mathutils.Vector((p[0], -p[2], p[1]))

def segment_distance(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (a + ab * t - p).length

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB_IN)
sc = bpy.context.scene
meshes = [o for o in sc.objects if o.type == 'MESH']
if not meshes:
    raise SystemExit('RIG_ERROR o GLB nao tem malha')

# a malha vai para o espaco do modelo: solta do pai mantendo a pose e aplica a transformacao
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.make_single_user(object=True, obdata=True)
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(sc.objects):
    if o.type != 'MESH':
        bpy.data.objects.remove(o, do_unlink=True)

data = bpy.data.armatures.new('Armature')
arm = bpy.data.objects.new('Armature', data)
sc.collection.objects.link(arm)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for b in BONES:
    eb = data.edit_bones.new(b['name'])
    eb.head = to_blender(b['head'])
    eb.tail = to_blender(b['tail'])
for b in BONES:
    if b['parent']:
        data.edit_bones[b['name']].parent = data.edit_bones[b['parent']]
bpy.ops.object.mode_set(mode='OBJECT')
# o Blender pode ajustar o nome (repetido com outro dado): o script confere em vez de seguir com outro nome
missing = [b['name'] for b in BONES if b['name'] not in data.bones]
if missing:
    raise SystemExit('RIG_ERROR o Blender nao criou os ossos: %s' % missing)

def welded_copy(o):
    # copia da malha com os vertices coincidentes soldados: e nela que o bone heat roda
    mesh = o.data.copy()
    size = max(o.dimensions) or 1.0
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=size * WELD_RATIO)
    bm.to_mesh(mesh)
    bm.free()
    copy = bpy.data.objects.new(o.name + '_weld', mesh)
    copy.matrix_world = o.matrix_world
    sc.collection.objects.link(copy)
    return copy

segments = {b.name: (arm.matrix_world @ b.head_local, arm.matrix_world @ b.tail_local) for b in data.bones}

def clean(weights, co):
    # pesos de um vertice: queda pela distancia se o heat nao deu nada, as maiores influencias, soma 1
    fell = not weights
    if fell:
        near = sorted((segment_distance(co, a, b), n) for n, (a, b) in segments.items())[:NEAREST_BONES]
        weights = {n: 1.0 / max(d, MIN_DISTANCE) ** DISTANCE_POWER for d, n in near}
    total = sum(weights.values())
    keep = sorted(((w / total, n) for n, w in weights.items()), reverse=True)[:MAX_INFLUENCES]
    keep = [(w, n) for w, n in keep if w >= MIN_WEIGHT] or keep[:1]
    total = sum(w for w, _ in keep)
    return [(w / total, n) for w, n in keep], fell

copies = [welded_copy(o) for o in meshes]
bpy.ops.object.select_all(action='DESELECT')
for c in copies:
    c.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')

# as malhas de verdade: so o modificador e os grupos; os pesos vem da copia soldada
bpy.ops.object.select_all(action='DESELECT')
for o in meshes:
    o.vertex_groups.clear()
    o.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type='ARMATURE')

vertices = fallback = 0
for o, c in zip(meshes, copies):
    names = {g.index: g.name for g in c.vertex_groups}
    solved = []
    tree = kdtree.KDTree(len(c.data.vertices))
    for v in c.data.vertices:
        co = c.matrix_world @ v.co
        weights = {names[g.group]: g.weight for g in v.groups if g.weight > 0 and names[g.group] in segments}
        solved.append(clean(weights, co))
        tree.insert(co, v.index)
    tree.balance()
    groups = {name: o.vertex_groups.new(name=name) for name in segments}
    for v in o.data.vertices:
        vertices += 1
        _, index, _ = tree.find(o.matrix_world @ v.co)
        keep, fell = solved[index]
        fallback += fell
        for w, n in keep:
            groups[n].add([v.index], w, 'REPLACE')
for c in copies:
    mesh = c.data
    bpy.data.objects.remove(c, do_unlink=True)
    bpy.data.meshes.remove(mesh)

bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=GLB_OUT, export_format='GLB', use_selection=True, export_skins=True,
                          export_animations=False, export_yup=True, export_influence_nb=MAX_INFLUENCES,
                          export_all_influences=False)
with open(REPORT, 'w') as f:
    json.dump({'bones': len(data.bones), 'meshes': len(meshes), 'vertices': vertices, 'fallbackVertices': fallback}, f)
print('RIG_DONE')
`
}
