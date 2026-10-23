import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_24_pose_check.json")

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    
    # Inspecionar EditBone Head
    eb_head = rig.data.bones.get("mixamorig:Head")
    if eb_head:
        rep["head_bone"] = {
            "head_local": [round(c, 4) for c in eb_head.head_local],
            "tail_local": [round(c, 4) for c in eb_head.tail_local],
            "matrix_local": [[round(v, 4) for v in row] for row in eb_head.matrix_local]
        }
    
    # Checar se rig tem pose ativa (non-zero)
    pose_rotations = {}
    for pb in rig.pose.bones:
        eul = pb.rotation_euler
        if abs(eul.x) > 0.001 or abs(eul.y) > 0.001 or abs(eul.z) > 0.001:
            pose_rotations[pb.name] = {
                "mode": pb.rotation_mode,
                "euler": [round(c, 4) for c in eul]
            }
        elif pb.rotation_mode == 'QUATERNION' and (abs(pb.rotation_quaternion.w - 1.0) > 0.001 or abs(pb.rotation_quaternion.x) > 0.001 or abs(pb.rotation_quaternion.y) > 0.001 or abs(pb.rotation_quaternion.z) > 0.001):
            pose_rotations[pb.name] = {
                "mode": pb.rotation_mode,
                "quat": [round(c, 4) for c in pb.rotation_quaternion]
            }
    rep["pose_rotations_ativas"] = pose_rotations
    
    # Checar coordenadas puras na malha raw (sem evaluated depsgraph) dos olhos
    olho_materiais = ["Pupils-1.003", "Irises-1.003", "Sclera-1.003", "Cornea-1.003"]
    raw_olhos = {}
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        mats = [m.name for m in o.data.materials if m]
        for mat in mats:
            if mat in olho_materiais:
                vs = [o.matrix_world @ v.co for v in o.data.vertices]
                vl = [v for v in vs if v.x > 0]
                vr = [v for v in vs if v.x < 0]
                raw_olhos[mat] = {
                    "vl_centro": [round(sum(c)/len(vl), 4) for c in zip(*(v for v in vl))] if vl else None,
                    "vr_centro": [round(sum(c)/len(vr), 4) for c in zip(*(v for v in vr))] if vr else None,
                }
    rep["raw_olhos"] = raw_olhos
    rep["ok"] = True

except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("POSE_CHECK_WRITTEN", REPORT)
