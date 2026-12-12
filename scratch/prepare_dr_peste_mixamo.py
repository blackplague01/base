import bpy
import bmesh
import mathutils

input_glb = r"C:\Users\marcu\Downloads\tripo_convert_b655feeb-d65a-4ce6-9e26-985c84d7c4c3.glb"
output_fbx = r"C:\Users\marcu\Downloads\dr_peste_para_mixamo.fbx"
output_glb = r"C:\Users\marcu\Downloads\dr_peste_sem_rig.glb"

print(f"=== CARREGANDO: {input_glb} ===")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=input_glb)

# Remove tudo que não for MESH
for obj in list(bpy.data.objects):
    if obj.type != 'MESH':
        print(f"Removendo objeto não-mesh: {obj.name} ({obj.type})")
        bpy.data.objects.remove(obj, do_unlink=True)

# Limpa animações órfãs
for act in list(bpy.data.actions):
    bpy.data.actions.remove(act)

meshes = [o for o in bpy.data.objects if o.type == 'MESH']
print(f"Meshes encontrados: {[m.name for m in meshes]}")

bpy.ops.object.select_all(action='DESELECT')
for m in meshes:
    m.select_set(True)

if len(meshes) > 1:
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()

main_obj = bpy.context.view_layer.objects.active
main_obj.name = "Dr_Peste"

# Remove todos modifiers e vertex groups
main_obj.modifiers.clear()
main_obj.vertex_groups.clear()
if main_obj.data.shape_keys:
    main_obj.shape_key_clear()

# Aplica transforms iniciais
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# Calcula Bounding Box inicial
bbox = [main_obj.matrix_world @ mathutils.Vector(c) for c in main_obj.bound_box]
min_x = min(c.x for c in bbox)
max_x = max(c.x for c in bbox)
min_y = min(c.y for c in bbox)
max_y = max(c.y for c in bbox)
min_z = min(c.z for c in bbox)
max_z = max(c.z for c in bbox)

cur_height = max_z - min_z
print(f"Dimensões originais: X={max_x - min_x:.3f}m, Y={max_y - min_y:.3f}m, Z={cur_height:.3f}m")

# Centraliza pés em Z=0 e centro em X=0, Y=0
center_x = (min_x + max_x) / 2.0
center_y = (min_y + max_y) / 2.0
main_obj.location.x -= center_x
main_obj.location.y -= center_y
main_obj.location.z -= min_z
bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)

# Escalar para altura canônica humana de 1.82m (ideal para marcadores do Mixamo)
TARGET_HEIGHT = 1.82
scale_factor = TARGET_HEIGHT / cur_height
print(f"Aplicando escala proporcional {scale_factor:.4f} para atingir {TARGET_HEIGHT:.2f}m")
main_obj.scale = (scale_factor, scale_factor, scale_factor)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

# Auditoria e limpeza em BMesh
bpy.ops.object.mode_set(mode='EDIT')
bm = bmesh.from_edit_mesh(main_obj.data)

# Remove vértices duplicados/degenerados
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0002)

# Recalcula normais para fora
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

# Estatísticas finais de integridade
boundary_edges = [e for e in bm.edges if e.is_boundary]
non_manifold_edges = [e for e in bm.edges if not e.is_manifold]
print(f"Auditoria pós-limpeza:")
print(f" - Vértices: {len(bm.verts)}")
print(f" - Faces: {len(bm.faces)}")
print(f" - Bordas abertas (Boundary): {len(boundary_edges)}")
print(f" - Bordas não-manifold: {len(non_manifold_edges)}")

bmesh.update_edit_mesh(main_obj.data)
bpy.ops.object.mode_set(mode='OBJECT')

# Medição final
bbox = [main_obj.matrix_world @ mathutils.Vector(c) for c in main_obj.bound_box]
print(f"Dimensões Finais:")
print(f" - Altura Z: {max(c.z for c in bbox) - min(c.z for c in bbox):.3f}m")
print(f" - Pés em Z: {min(c.z for c in bbox):.3f}m")
print(f" - Largura X: {max(c.x for c in bbox) - min(c.x for c in bbox):.3f}m")

# Exporta FBX para o Mixamo
print(f"Exportando FBX para Mixamo: {output_fbx}")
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

# Exporta GLB estático limpo
print(f"Exportando GLB: {output_glb}")
bpy.ops.export_scene.gltf(
    filepath=output_glb,
    export_format='GLB',
    use_selection=True,
    export_animations=False,
    export_skins=False,
    export_morph=False
)

print("=== CONCLUÍDO COM SUCESSO! ===")
