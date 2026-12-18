import bpy
import os

fbx_path = r"C:\Users\marcu\Downloads\Dr_peste_idle.fbx"
raw_glb_path = r"C:\Users\marcu\Downloads\tripo_convert_b655feeb-d65a-4ce6-9e26-985c84d7c4c3.glb"
scratch_dir = r"C:\Users\marcu\Raven\scratch\textures"

# Extrai texturas se não existirem
if not os.path.exists(os.path.join(scratch_dir, "dp2_basecolor.png")):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=raw_glb_path)
    for img in bpy.data.images:
        if img.size[0] > 0 and img.size[1] > 0:
            save_path = os.path.join(scratch_dir, f"{img.name}.png")
            img.filepath_raw = save_path
            img.file_format = 'PNG'
            img.save()

# Cria cena absolutamente vazia
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx_path)

# Confirma que só temos Armature e Dr_Peste
print("Cena limpa importada:", [o.name for o in bpy.data.objects])

arm_obj = bpy.data.objects.get('Armature')
mesh_obj = bpy.data.objects.get('Dr_Peste')

# Renomeia ação para 'idle'
for act in bpy.data.actions:
    act.name = "idle"

# Configura material PBR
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

# Exporta para os 3 destinos
targets = [
    r"C:\Users\marcu\Raven\apps\dungeon\assets\models\dr_peste.glb",
    r"C:\Users\marcu\Raven\apps\fbx-forge\assets\dr_peste.glb",
    r"C:\Users\marcu\Downloads\dr_peste_rigado.glb"
]

for target in targets:
    os.makedirs(os.path.dirname(target), exist_ok=True)
    if os.path.exists(target):
        os.remove(target)
    print(f"Exportando: {target}")
    bpy.ops.export_scene.gltf(
        filepath=target,
        export_format='GLB',
        use_selection=False,
        export_animations=True,
        export_skins=True,
        export_morph=False
    )

print("=== FINALIZADO COM SUCESSO ABSOLUTO ===")
