import bpy
import bmesh

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"

print("=" * 60)
print("TESTE DE CORTE ANATÔMICO Z >= 0.75m")
print("=" * 60)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

serena = bpy.data.objects.get("Serena Mesh")
print(f"Serena Mesh original: {len(serena.data.vertices)} vértices, {len(serena.data.polygons)} polígonos.")

# Materiais originais da Serena Mesh
for i, s in enumerate(serena.material_slots):
    polys = [p for p in serena.data.polygons if p.material_index == i]
    if polys:
        min_z = min(serena.data.vertices[v].co.z for p in polys for v in p.vertices)
        max_z = max(serena.data.vertices[v].co.z for p in polys for v in p.vertices)
        print(f"  Slot {i}: {s.name} | Polígonos: {len(polys)} | Z: [{min_z:.2f} a {max_z:.2f}]")

# Roupas
for rname in ["Serena_Chest Mesh", "Serena_Neck Mesh", "Serena_Lace Mesh", "Serena_Dress Mesh", "Serena_Arm Mesh"]:
    obj = bpy.data.objects.get(rname)
    if obj:
        min_z = min(v.co.z for v in obj.data.vertices)
        max_z = max(v.co.z for v in obj.data.vertices)
        print(f"Roupa: {rname} | Vértices: {len(obj.data.vertices)} | Z: [{min_z:.2f} a {max_z:.2f}]")
