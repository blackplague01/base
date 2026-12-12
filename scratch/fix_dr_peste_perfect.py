import bpy
import os
import mathutils

fbx_path = r"C:\Users\marcu\Downloads\Dr_peste_idle.fbx"
scratch_dir = r"C:\Users\marcu\Raven\scratch\textures"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx_path)

arm_obj = bpy.data.objects.get('Armature')
mesh_obj = bpy.data.objects.get('Dr_Peste')

# Remove qualquer outro objeto
for o in list(bpy.data.objects):
    if o not in [arm_obj, mesh_obj]:
        bpy.data.objects.remove(o, do_unlink=True)

print("Objetos na cena:", [o.name for o in bpy.data.objects])

# 1. Garante que o Armature e o Mesh estejam alinhados
# Mixamo importa com Armature rotacionado 90 graus X
# Vamos colocar a pose de descanso padrão e aplicar rotações
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.select_all(action='DESELECT')
arm_obj.select_set(True)
mesh_obj.select_set(True)

# Aplica rotação e escala
bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

# 2. Medir Bounding Box da Malha
bbox = [mesh_obj.matrix_world @ mathutils.Vector(c) for c in mesh_obj.bound_box]
min_z = min(c.z for c in bbox)
max_z = max(c.z for c in bbox)
cur_height = max_z - min_z
min_x = min(c.x for c in bbox)
max_x = max(c.x for c in bbox)
min_y = min(c.y for c in bbox)
max_y = max(c.y for c in bbox)

print(f"Dimensões pré-normalização: X={max_x-min_x:.3f}, Y={max_y-min_y:.3f}, Z={cur_height:.3f}")

# 3. Escala para exatamente 1.000m (Padrão exato do Cavaleiro Negro e Profanador!)
# Cavaleiro Negro e Profanador têm Z = 1.00m e Hips em Z = 0.54m
TARGET_HEIGHT = 1.000
scale_factor = TARGET_HEIGHT / cur_height

arm_obj.scale = (scale_factor, scale_factor, scale_factor)
mesh_obj.scale = (scale_factor, scale_factor, scale_factor)

# Move para centrar em X=0, Y=0 e pés em Z=0
arm_obj.location.x -= (min_x + max_x) / 2.0 * scale_factor
arm_obj.location.y -= (min_y + max_y) / 2.0 * scale_factor
arm_obj.location.z -= min_z * scale_factor

mesh_obj.location.x = arm_obj.location.x
mesh_obj.location.y = arm_obj.location.y
mesh_obj.location.z = arm_obj.location.z

bpy.ops.object.select_all(action='DESELECT')
arm_obj.select_set(True)
mesh_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# 4. Verifica altura e Hips finais
bbox_post = [mesh_obj.matrix_world @ mathutils.Vector(c) for c in mesh_obj.bound_box]
final_height = max(c.z for c in bbox_post) - min(c.z for c in bbox_post)
hips_bone = arm_obj.data.bones.get('mixamorig:Hips')
hips_z = hips_bone.head_local.z if hips_bone else -1
print(f"Dimensões FINAIS NORMALIZADAS:")
print(f" - Altura Z: {final_height:.4f}m (Esperado: 1.0000m)")
print(f" - Pés em Z: {min(c.z for c in bbox_post):.4f}m (Esperado: 0.0000m)")
print(f" - Hips Z: {hips_z:.4f}m (Esperado ~0.5400m)")

# 5. Configura Material PBR com texturas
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

mesh_obj.data.materials.clear()
mesh_obj.data.materials.append(mat)

# Renomeia ações
for act in bpy.data.actions:
    act.name = "idle"

# 6. Exporta
targets = [
    r"C:\Users\marcu\Raven\apps\dungeon\assets\characters\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\dungeon\assets\characters\models\dr_plague.glb", # substitui o legado bugado!
    r"C:\Users\marcu\Raven\apps\dungeon\assets\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\fbx-forge\assets\characters\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\fbx-forge\assets\characters\models\dr_plague.glb", # substitui o legado no fbx-forge!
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

print("=== DR PESTE PERFEITO EXPORTADO COM SUCESSO! ===")
