import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_24_armature_check.json")

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    
    rep["rig_matrix_world"] = [[round(v, 4) for v in row] for row in rig.matrix_world]
    rep["rig_scale"] = [round(c, 4) for c in rig.scale]
    rep["rig_location"] = [round(c, 4) for c in rig.location]
    
    # Inspecionar EditBones
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    ebs = rig.data.edit_bones
    
    rep["edit_head"] = {
        "head": [round(c, 4) for c in ebs["mixamorig:Head"].head],
        "tail": [round(c, 4) for c in ebs["mixamorig:Head"].tail],
        "roll": round(ebs["mixamorig:Head"].roll, 4),
        "parent": ebs["mixamorig:Head"].parent.name if ebs["mixamorig:Head"].parent else None
    }
    
    if "mixamorig:Jaw" in ebs:
        rep["edit_jaw"] = {
            "head": [round(c, 4) for c in ebs["mixamorig:Jaw"].head],
            "tail": [round(c, 4) for c in ebs["mixamorig:Jaw"].tail],
            "roll": round(ebs["mixamorig:Jaw"].roll, 4),
            "parent": ebs["mixamorig:Jaw"].parent.name if ebs["mixamorig:Jaw"].parent else None
        }
        
    bpy.ops.object.mode_set(mode="OBJECT")
    
    # Checar se as malhas dos olhos possuem vertex groups de bones
    olho_materiais = ["Pupils-1.003", "Irises-1.003", "Sclera-1.003", "Cornea-1.003"]
    olho_objs = [o for o in bpy.data.objects if o.type == "MESH" and any(m.name in olho_materiais for m in o.data.materials if m)]
    rep["olhos_mesh_names"] = [o.name for o in olho_objs]
    
    pesos_olho = {}
    for o in olho_objs:
        pesos_olho[o.name] = {}
        for vg in o.vertex_groups:
            # Pegar max peso desse vg
            max_w = 0.0
            for v in o.data.vertices:
                for g in v.groups:
                    if g.group == vg.index:
                        if g.weight > max_w:
                            max_w = g.weight
            if max_w > 0.001:
                pesos_olho[o.name][vg.name] = round(max_w, 3)
    rep["pesos_olhos_atuais"] = pesos_olho
    rep["ok"] = True

except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("ARMATURE_CHECK_WRITTEN", REPORT)
