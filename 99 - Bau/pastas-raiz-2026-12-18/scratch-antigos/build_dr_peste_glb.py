import bpy
import os

fbx_path = r"C:\Users\marcu\Downloads\Dr_peste_idle.fbx"
raw_glb_path = r"C:\Users\marcu\Downloads\tripo_convert_b655feeb-d65a-4ce6-9e26-985c84d7c4c3.glb"
output_glb_dungeon = r"C:\Users\marcu\Raven\apps\dungeon\assets\models\dr_peste.glb"
output_glb_forge = r"C:\Users\marcu\Raven\apps\fbx-forge\assets\dr_peste.glb"
output_glb_downloads = r"C:\Users\marcu\Downloads\dr_peste_rigado.glb"
scratch_dir = r"C:\Users\marcu\Raven\scratch\textures"
os.makedirs(scratch_dir, exist_ok=True)

print("=== 1. EXTRAINDO TEXTURAS DO GLB ORIGINAL ===")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=raw_glb_path)

tex_paths = {}
for img in bpy.data.images:
    if img.size[0] > 0 and img.size[1] > 0:
        save_path = os.path.join(scratch_dir, f"{img.name}.png")
        img.filepath_raw = save_path
        img.file_format = 'PNG'
        img.save()
        print(f"Salva textura: {img.name} -> {save_path}")
        tex_paths[img.name] = save_path

print("=== 2. IMPORTANDO FBX RIGADO ===")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx_path)

mesh_obj = [o for o in bpy.data.objects if o.type == 'MESH'][0]
arm_obj = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]

# Renomeia animação Mixamo para 'idle'
for act in bpy.data.actions:
    print(f"Renomeando acao '{act.name}' -> 'idle'")
    act.name = "idle"

# Configura material PBR com as texturas salvas
mat = bpy.data.materials.new(name="M_Dr_Peste")
mat.use_nodes = True
nodes = mat.node_tree.nodes
links = mat.node_tree.links
nodes.clear()

output_node = nodes.new(type='ShaderNodeOutputMaterial')
principled = nodes.new(type='ShaderNodeBsdfPrincipled')
links.new(principled.outputs['BSDF'], output_node.inputs['Surface'])

# Base Color
if 'dp2_basecolor' in tex_paths:
    tex_img = bpy.data.images.load(tex_paths['dp2_basecolor'])
    node_tex = nodes.new(type='ShaderNodeTexImage')
    node_tex.image = tex_img
    links.new(node_tex.outputs['Color'], principled.inputs['Base Color'])
    print("Linkado Base Color")

# Roughness / Metallic
if 'dp2_rm' in tex_paths:
    tex_rm = bpy.data.images.load(tex_paths['dp2_rm'])
    node_rm = nodes.new(type='ShaderNodeTexImage')
    node_rm.image = tex_rm
    node_rm.image.colorspace_settings.name = 'Non-Color'
    node_sep = nodes.new(type='ShaderNodeSeparateColor')
    links.new(node_rm.outputs['Color'], node_sep.inputs['Color'])
    # Tripo padrão: G=Roughness, B=Metallic
    links.new(node_sep.outputs['Green'], principled.inputs['Roughness'])
    links.new(node_sep.outputs['Blue'], principled.inputs['Metallic'])
    print("Linkado Roughness & Metallic")

# Normal Map
if 'dp2_normal' in tex_paths:
    tex_norm = bpy.data.images.load(tex_paths['dp2_normal'])
    node_norm_img = nodes.new(type='ShaderNodeTexImage')
    node_norm_img.image = tex_norm
    node_norm_img.image.colorspace_settings.name = 'Non-Color'
    node_norm_map = nodes.new(type='ShaderNodeNormalMap')
    links.new(node_norm_img.outputs['Color'], node_norm_map.inputs['Color'])
    links.new(node_norm_map.outputs['Normal'], principled.inputs['Normal'])
    print("Linkado Normal Map")

mesh_obj.data.materials.clear()
mesh_obj.data.materials.append(mat)

# Exporta GLB com texturas embutidas e animação idle
bpy.ops.object.select_all(action='DESELECT')
arm_obj.select_set(True)
mesh_obj.select_set(True)
bpy.context.view_layer.objects.active = arm_obj

for out_path in [output_glb_dungeon, output_glb_forge, output_glb_downloads]:
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    print(f"Exportando GLB: {out_path}")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_animations=True,
        export_skins=True,
        export_morph=False
    )

print("=== FINALIZADO COM SUCESSO! ===")
