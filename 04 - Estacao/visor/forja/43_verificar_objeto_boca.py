import bpy

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

mouth_obj = bpy.data.objects.get("Mouth")
print(f"=== OBJETO MOUTH ===")
if mouth_obj:
    print(f"Pai: {mouth_obj.parent}")
    print(f"Parent type: {mouth_obj.parent_type}")
    print(f"Parent bone: {mouth_obj.parent_bone}")
    print(f"Modificadores: {[m.name + ' (' + m.type + ')' for m in mouth_obj.modifiers]}")
    if mouth_obj.data.shape_keys:
        print(f"Shape keys em Mouth: {len(mouth_obj.data.shape_keys.key_blocks)}")
    else:
        print("Mouth não tem Shape Keys próprias.")
    print(f"Vertex Groups em Mouth: {[vg.name for vg in mouth_obj.vertex_groups][:20]}")
