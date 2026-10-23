import bpy
import json

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

info = {
    "objetos": [],
    "armatures": [],
    "actions": [],
    "nla_tracks": []
}

for obj in bpy.data.objects:
    item = {
        "nome": obj.name,
        "tipo": obj.type,
        "visible": not obj.hide_viewport,
    }
    if obj.type == 'MESH':
        item["num_verts"] = len(obj.data.vertices)
        item["materials"] = [m.name for m in obj.data.materials if m]
        item["shape_keys"] = [k.name for k in obj.data.shape_keys.key_blocks] if obj.data.shape_keys else []
    info["objetos"].append(item)

for arm in bpy.data.armatures:
    arm_data = {
        "nome": arm.name,
        "num_bones": len(arm.bones),
        "bones_sample": [b.name for b in arm.bones[:30]],
        "tem_pernas": any("leg" in b.name.lower() or "thigh" in b.name.lower() or "foot" in b.name.lower() for b in arm.bones),
        "tem_bracos": any("arm" in b.name.lower() or "hand" in b.name.lower() for b in arm.bones),
        "tem_face": any("jaw" in b.name.lower() or "eye" in b.name.lower() or "lip" in b.name.lower() for b in arm.bones),
    }
    info["armatures"].append(arm_data)

for act in bpy.data.actions:
    act_data = {
        "nome": act.name,
        "frame_range": [act.frame_range[0], act.frame_range[1]],
        "num_fcurves": len(act.fcurves)
    }
    info["actions"].append(act_data)

for obj in bpy.data.objects:
    if obj.animation_data and obj.animation_data.nla_tracks:
        for track in obj.animation_data.nla_tracks:
            info["nla_tracks"].append({
                "objeto": obj.name,
                "track": track.name,
                "strips": [s.name for s in track.strips]
            })

print("\n--- RESULTADO_INSPECAO_INICIO ---")
print(json.dumps(info, indent=2))
print("--- RESULTADO_INSPECAO_FIM ---\n")
