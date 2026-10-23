import bpy

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

serena = bpy.data.objects.get("Serena Mesh")
print("=== INVESTIGANDO DRIVERS EM SERENA MESH ===")
if serena.data.shape_keys and serena.data.shape_keys.animation_data:
    anim = serena.data.shape_keys.animation_data
    print(f"Drivers encontrados em shape_keys: {len(anim.drivers)}")
    for d in anim.drivers[:30]:
        print(f"  * Driver Target: {d.data_path} | Expr: {d.driver.expression} | Vars: {[v.name for v in d.driver.variables]}")
else:
    print("Nenhum driver de shape_keys detectado na animação direta.")

print("\n=== INVESTIGANDO MODIFICADORES DE SERENA MESH ===")
for mod in serena.modifiers:
    print(f"Modificador: {mod.name} ({mod.type}) - show_viewport={mod.show_viewport}, show_render={mod.show_render}")

print("\n=== INVESTIGANDO BONE CONTROLS NO RIG ===")
rig = bpy.data.objects.get("Rig")
if rig and rig.pose:
    for pb in rig.pose.bones:
        if any(k in pb.name.lower() for k in ['jaw', 'mouth', 'smile']):
            print(f"PoseBone: {pb.name} | Loc: {pb.location} | Rot: {pb.rotation_euler}")
