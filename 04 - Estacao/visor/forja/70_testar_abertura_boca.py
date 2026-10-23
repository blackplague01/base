import bpy
import math

blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

serena = bpy.data.objects.get("Serena Mesh")
rig = bpy.data.objects.get("Rig")

# 1. Testar o que o shape key facs_bs_JawOpen faz por si só
kb_jaw = serena.data.shape_keys.key_blocks.get("facs_bs_JawOpen")
kb_jaw_wide = serena.data.shape_keys.key_blocks.get("facs_bs_JawOpenWide")

print(f"facs_bs_JawOpen encontrado: {kb_jaw is not None}")
print(f"facs_bs_JawOpenWide encontrado: {kb_jaw_wide is not None}")

# Medir deslocamento máximo dos vértices no shape key
if kb_jaw:
    basis = serena.data.shape_keys.key_blocks[0]
    deslocamentos = []
    for i in range(len(serena.data.vertices)):
        p0 = basis.data[i].co
        p1 = kb_jaw.data[i].co
        d = (p1 - p0).length
        if d > 0.001:
            deslocamentos.append((i, d, p0, p1))
    
    print(f"facs_bs_JawOpen afeta {len(deslocamentos)} vértices.")
    deslocamentos.sort(key=lambda x: x[1], reverse=True)
    for i, d, p0, p1 in deslocamentos[:5]:
        print(f"  Vert {i}: move {d*1000:.2f}mm de {p0} para {p1}")

# Verificar quem é parent do osso lowerteeth e lowerjaw
print("\n--- HIERARQUIA DE OSSOS NA ARMATURE RIG ---")
for bname in ['lowerjaw', 'lowerteeth', 'chin', 'upperteeth', 'head']:
    b = rig.data.bones.get(bname)
    if b:
        print(f"Bone: {b.name}, Parent: {b.parent.name if b.parent else 'None'}, Head: {b.head}, Tail: {b.tail}")

# Verificar se existem DRIVERS na Rig ou na Serena Mesh
print("\n--- DRIVERS NA SERENA MESH ---")
if serena.data.shape_keys and serena.data.shape_keys.animation_data:
    for d in serena.data.shape_keys.animation_data.drivers:
        print(f"Driver shape key: {d.data_path}")

print("\n--- DRIVERS NA RIG ---")
if rig.animation_data:
    for d in rig.animation_data.drivers:
        print(f"Driver Rig: {d.data_path}")

# Verificar a pose atual da Rig
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
p_jaw = rig.pose.bones.get('lowerjaw')
p_teeth = rig.pose.bones.get('lowerteeth')
print(f"Pose lowerjaw: rot_mode={p_jaw.rotation_mode}, rot={p_jaw.rotation_euler if p_jaw.rotation_mode=='XYZ' else p_jaw.rotation_quaternion}")
print(f"Pose lowerteeth: rot_mode={p_teeth.rotation_mode}, loc={p_teeth.location}")
