import bpy
import os
import math
import bmesh

input_glb = r"C:\Users\marcu\Downloads\tripo_convert_b655feeb-d65a-4ce6-9e26-985c84d7c4c3.glb"
output_fbx = r"C:\Users\marcu\Downloads\dr_peste_para_mixamo.fbx"
output_glb = r"C:\Users\marcu\Downloads\dr_peste_sem_rig.glb"

print(f"=== INICIANDO PROCESSAMENTO: {input_glb} ===")

# 1. Limpa cena existente
bpy.ops.wm.read_factory_settings(use_empty=True)

# 2. Importa GLB
bpy.ops.import_scene.gltf(filepath=input_glb)

# Inspeciona objetos importados
print("\n--- OBJETOS IMPORTADOS ---")
for obj in bpy.data.objects:
    print(f" - {obj.name} ({obj.type})")

# 3. Identifica e remove armatures
armatures = [obj for obj in bpy.data.objects if obj.type == 'ARMATURE']
meshes = [obj for obj in bpy.data.objects if obj.type == 'MESH']

print(f"\nArmatures encontradas: {len(armatures)}")
print(f"Meshes encontradas: {len(meshes)}")

# Remove modifiers de Armature e limpa vertex groups das malhas
for mesh_obj in meshes:
    # Remove armature modifiers
    arm_mods = [m for m in mesh_obj.modifiers if m.type == 'ARMATURE']
    for m in arm_mods:
        mesh_obj.modifiers.remove(m)
    
    # Limpa vertex groups (pesos antigos)
    mesh_obj.vertex_groups.clear()
    
    # Desvincula parent se for armature
    if mesh_obj.parent and mesh_obj.parent.type == 'ARMATURE':
        mesh_obj.parent = None

# Deleta todos os objetos de Armature
for arm in armatures:
    bpy.data.objects.remove(arm, do_unlink=True)

# 4. Seleciona e unifica as malhas em um único mesh para o Mixamo (se houver mais de uma)
bpy.ops.object.select_all(action='DESELECT')
for m in meshes:
    m.select_set(True)

if meshes:
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        print(f"Unificando {len(meshes)} malhas em um único objeto...")
        bpy.ops.object.join()
    
    main_mesh = bpy.context.view_layer.objects.active
    main_mesh.name = "Dr_Peste_Mesh"
    
    # 5. Aplica transformações iniciais
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    
    # 6. Centraliza bouding box no plano X=0, Y=0 e ancora os pés no chão (Z=0)
    bbox_corners = [main_mesh.matrix_world @ mathutils.Vector(corner) for corner in main_mesh.bound_box] if 'mathutils' in globals() else []
else:
    main_mesh = None

# Recalcula com mathutils
import mathutils
bbox_corners = [main_mesh.matrix_world @ mathutils.Vector(corner) for corner in main_mesh.bound_box]
min_x = min(c.x for c in bbox_corners)
max_x = max(c.x for c in bbox_corners)
min_y = min(c.y for c in bbox_corners)
max_y = max(c.y for c in bbox_corners)
min_z = min(c.z for c in bbox_corners)
max_z = max(c.z for c in bbox_corners)

center_x = (min_x + max_x) / 2.0
center_y = (min_y + max_y) / 2.0
height = max_z - min_z
width = max_x - min_x
depth = max_y - min_y

print(f"\nDimensões originais da malha:")
print(f" - Altura Z: {height:.3f}m")
print(f" - Largura X: {width:.3f}m")
print(f" - Profundidade Y: {depth:.3f}m")
print(f" - Ponto mais baixo Z (pés): {min_z:.3f}m")

# Move para o centro (X=0, Y=0) e pés em Z=0
main_mesh.location.x -= center_x
main_mesh.location.y -= center_y
main_mesh.location.z -= min_z
bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)

# Escala se necessário para altura humana canônica de auto-rigging (~1.85m no Mixamo)
if height > 0 and (height < 0.5 or height > 5.0):
    scale_factor = 1.85 / height
    print(f"Ajustando escala métrica: fator {scale_factor:.4f} (para atingir 1.85m)")
    main_mesh.scale = (scale_factor, scale_factor, scale_factor)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
elif height > 0:
    print(f"Altura já dentro de limiar realista ({height:.2f}m).")

# 7. Limpeza e Verificação de Malha Fechada (Manifold / Non-Manifold)
bpy.ops.object.mode_set(mode='EDIT')
bm = bmesh.from_edit_mesh(main_mesh.data)

total_verts = len(bm.verts)
total_faces = len(bm.faces)

# Checa non-manifold edges (buracos ou bordas abertas)
non_manifold_edges = [e for e in bm.edges if not e.is_manifold]
boundary_edges = [e for e in bm.edges if e.is_boundary]

print(f"\n--- AUDITORIA DE TOPOLOGIA & FECHAMENTO ---")
print(f" - Vértices: {total_verts}")
print(f" - Faces: {total_faces}")
print(f" - Bordas Non-Manifold: {len(non_manifold_edges)}")
print(f" - Bordas de Fronteira Aberta (Buracos): {len(boundary_edges)}")

# Recalcula normais para fora
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)

bmesh.update_edit_mesh(main_mesh.data)
bpy.ops.object.mode_set(mode='OBJECT')

# 8. Exporta FBX limpo para o Mixamo
print(f"\nExportando FBX limpo sem esqueleto: {output_fbx}")
bpy.ops.export_scene.fbx(
    filepath=output_fbx,
    use_selection=True,
    global_scale=1.0,
    apply_unit_scale=True,
    apply_scale_options='FBX_SCALE_ALL',
    bake_space_transform=True,
    object_types={'MESH'},
    mesh_smooth_type='FACE',
    add_leaf_bones=False,
    bake_anim=False
)

# 9. Exporta GLB limpo também
print(f"Exportando GLB limpo: {output_glb}")
bpy.ops.export_scene.gltf(
    filepath=output_glb,
    export_format='GLB',
    use_selection=True,
    export_animations=False,
    export_skins=False,
    export_morph=False
)

print("\n=== FINALIZADO COM SUCESSO! ARQUIVO PRONTO PARA O MIXAMO ===")
