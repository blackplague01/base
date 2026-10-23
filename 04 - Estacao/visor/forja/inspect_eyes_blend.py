import bpy

blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

print("=== OBJETOS COM EYE OU TEAR ===")
for obj in bpy.data.objects:
    if any(k in obj.name.lower() for k in ["eye", "tear", "cornea", "moist", "sclera", "iris"]):
        print(f"Objeto: {obj.name}, Tipo: {obj.type}, Parent: {obj.parent.name if obj.parent else None}")
        if obj.type == 'MESH':
            print(f"  Vertices: {len(obj.data.vertices)}, Faces: {len(obj.data.polygons)}")
            print(f"  UV layers: {[uv.name for uv in obj.data.uv_layers]}")
            print(f"  Materials: {[s.material.name if s.material else 'None' for s in obj.material_slots]}")
            for i, slot in enumerate(obj.material_slots):
                mat = slot.material
                if mat:
                    print(f"    Slot {i}: {mat.name}")
                    if mat.use_nodes:
                        for n in mat.node_tree.nodes:
                            if n.type == 'TEX_IMAGE' and n.image:
                                print(f"      Node {n.name}: Image = {n.image.name} ({n.image.filepath})")
                            elif n.type == 'BSDF_PRINCIPLED':
                                print(f"      BSDF: BaseColor={n.inputs['Base Color'].default_value[:]}, Roughness={n.inputs['Roughness'].default_value}")

print("\n=== VERIFICAR FACES POR MATERIAL EM 'Eyes' ===")
eyes = bpy.data.objects.get("Eyes")
if eyes:
    poly_mat_counts = {}
    for p in eyes.data.polygons:
        poly_mat_counts[p.material_index] = poly_mat_counts.get(p.material_index, 0) + 1
    print(f"Eyes material face count: {poly_mat_counts}")
