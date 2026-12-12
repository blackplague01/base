import bpy
import os
import mathutils

fbx_path = r"C:\Users\marcu\Downloads\Dr_peste_idle.fbx"
scratch_dir = r"C:\Users\marcu\Raven\scratch\textures"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx_path)

arm = bpy.data.objects['Armature']
mesh = bpy.data.objects['Dr_Peste']

# Exclui qualquer outro objeto
for o in list(bpy.data.objects):
    if o not in [arm, mesh]:
        bpy.data.objects.remove(o, do_unlink=True)

# 1. Aplica rotação inicial
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
mesh.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(rotation=True)

# 2. Mede altura e escala
mesh_bbox = [mesh.matrix_world @ mathutils.Vector(c) for c in mesh.bound_box]
cur_h = max(c.z for c in mesh_bbox) - min(c.z for c in mesh_bbox)
target_h = 1.000
sf = target_h / cur_h

# Aplica escala apenas no Armature (o mesh herda como filho)
arm.scale = (sf, sf, sf)

bpy.context.view_layer.update()
mesh_bbox_scaled = [mesh.matrix_world @ mathutils.Vector(c) for c in mesh.bound_box]
cur_min_z = min(c.z for c in mesh_bbox_scaled)
cur_mid_x = (min(c.x for c in mesh_bbox_scaled) + max(c.x for c in mesh_bbox_scaled)) / 2.0
cur_mid_y = (min(c.y for c in mesh_bbox_scaled) + max(c.y for c in mesh_bbox_scaled)) / 2.0

arm.location.x -= cur_mid_x
arm.location.y -= cur_mid_y
arm.location.z -= cur_min_z

# Aplica transforms no Armature e Mesh
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True)
mesh.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# 3. PBR Material
mat = bpy.data.materials.new(name="M_Dr_Peste")
mat.use_nodes = True
nodes = mat.node_tree.nodes
links = mat.node_tree.links
nodes.clear()

output_node = nodes.new(type='ShaderNodeOutputMaterial')
principled = nodes.new(type='ShaderNodeBsdfPrincipled')
links.new(principled.outputs['BSDF'], output_node.inputs['Surface'])

basecolor_path = os.path.join(scratch_dir, "dp2_basecolor.png")
if os.path.exists(basecolor_path):
    tex_img = bpy.data.images.load(basecolor_path)
    node_tex = nodes.new(type='ShaderNodeTexImage')
    node_tex.image = tex_img
    links.new(node_tex.outputs['Color'], principled.inputs['Base Color'])

rm_path = os.path.join(scratch_dir, "dp2_rm.png")
if os.path.exists(rm_path):
    tex_rm = bpy.data.images.load(rm_path)
    node_rm = nodes.new(type='ShaderNodeTexImage')
    node_rm.image = tex_rm
    node_rm.image.colorspace_settings.name = 'Non-Color'
    node_sep = nodes.new(type='ShaderNodeSeparateColor')
    links.new(node_rm.outputs['Color'], node_sep.inputs['Color'])
    links.new(node_sep.outputs['Green'], principled.inputs['Roughness'])
    links.new(node_sep.outputs['Blue'], principled.inputs['Metallic'])

normal_path = os.path.join(scratch_dir, "dp2_normal.png")
if os.path.exists(normal_path):
    tex_norm = bpy.data.images.load(normal_path)
    node_norm_img = nodes.new(type='ShaderNodeTexImage')
    node_norm_img.image = tex_norm
    node_norm_img.image.colorspace_settings.name = 'Non-Color'
    node_norm_map = nodes.new(type='ShaderNodeNormalMap')
    links.new(node_norm_img.outputs['Color'], node_norm_map.inputs['Color'])
    links.new(node_norm_map.outputs['Normal'], principled.inputs['Normal'])

mesh.data.materials.clear()
mesh.data.materials.append(mat)

for act in bpy.data.actions:
    act.name = "idle"

# 4. Exporta GLBs
targets = [
    r"C:\Users\marcu\Raven\apps\dungeon\assets\characters\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\dungeon\assets\characters\models\dr_plague.glb",
    r"C:\Users\marcu\Raven\apps\dungeon\assets\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\fbx-forge\assets\characters\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\fbx-forge\assets\characters\models\dr_plague.glb",
    r"C:\Users\marcu\Downloads\dr_peste_perfeito.glb"
]

for t in targets:
    os.makedirs(os.path.dirname(t), exist_ok=True)
    if os.path.exists(t):
        os.remove(t)
    print(f"Exportando: {t}")
    bpy.ops.export_scene.gltf(
        filepath=t,
        export_format='GLB',
        use_selection=False,
        export_animations=True,
        export_skins=True,
        export_morph=False
    )

print("=== EXPORTACAO CANONICA CONCLUIDA ===")
