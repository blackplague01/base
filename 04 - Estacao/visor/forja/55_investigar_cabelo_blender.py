import bpy

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

hair_mesh = bpy.data.objects.get("Serena_HaIR Mesh")
hair_arm = bpy.data.objects.get("Serena_HaIR")

print("=== INVESTIGANDO CABELO NO BLENDER ===")
if hair_mesh:
    print(f"Objeto: {hair_mesh.name}")
    print(f"  Pai: {hair_mesh.parent.name if hair_mesh.parent else None}")
    print(f"  Parent type: {hair_mesh.parent_type}")
    print(f"  Visible get: {hair_mesh.visible_get()}")
    print(f"  Hide render: {hair_mesh.hide_render}")
    print(f"  Hide viewport: {hair_mesh.hide_viewport}")
    print(f"  Location: {hair_mesh.location}")
    print(f"  Scale: {hair_mesh.scale}")
    print(f"  Matrix World:\n{hair_mesh.matrix_world}")
    print(f"  Modificadores: {[m.name + ' (' + m.type + ')' for m in hair_mesh.modifiers]}")
    for m in hair_mesh.modifiers:
        if m.type == 'ARMATURE':
            print(f"    Armature target: {m.object.name if m.object else None}")
    print(f"  Materiais: {[s.material.name if s.material else None for s in hair_mesh.material_slots]}")

if hair_arm:
    print(f"\nArmature do Cabelo: {hair_arm.name}")
    print(f"  Pai: {hair_arm.parent.name if hair_arm.parent else None}")
    print(f"  Parent bone: {hair_arm.parent_bone}")
    print(f"  Location: {hair_arm.location}")
    print(f"  Scale: {hair_arm.scale}")
    print(f"  Matrix World:\n{hair_arm.matrix_world}")
