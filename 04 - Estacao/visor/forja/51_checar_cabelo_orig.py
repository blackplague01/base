import bpy

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

print("=== INSPEÇÃO DO CABELO NO BLEND ORIGINAL ===")
for obj in bpy.data.objects:
    if "hair" in obj.name.lower():
        print(f"Objeto: {obj.name} (tipo: {obj.type}) | Pai: {obj.parent} | Modificadores: {[m.name + ' (' + m.type + ')' for m in obj.modifiers]}")
        if obj.type == 'MESH':
            print(f"  Vértices: {len(obj.data.vertices)} | Materiais: {[s.material.name if s.material else None for s in obj.material_slots]}")
