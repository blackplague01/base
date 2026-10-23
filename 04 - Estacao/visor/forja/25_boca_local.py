import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_olhos.blend")
REPORT = os.path.join(WORK, "report_25_boca_local.json")

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    lips = next(o for o in bpy.data.objects if o.type == "MESH" and "Lips-1.003" in [m.name for m in o.data.materials if m])
    face = next(o for o in bpy.data.objects if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m])
    
    vs_lips = [v.co for v in lips.data.vertices]
    c_lips = sum(vs_lips, Vector((0,0,0))) / len(vs_lips)
    
    rep["lips_centro_local"] = [round(c, 3) for c in c_lips]
    rep["lips_bbox_min"] = [round(min(v[i] for v in vs_lips), 3) for i in range(3)]
    rep["lips_bbox_max"] = [round(max(v[i] for v in vs_lips), 3) for i in range(3)]
    
    # Vertices superiores vs inferiores dos labios
    # Y eh altura
    sup_lips = [v for v in vs_lips if v.y > c_lips.y]
    inf_lips = [v for v in vs_lips if v.y < c_lips.y]
    
    rep["lips_divisao"] = {
        "sup_count": len(sup_lips),
        "inf_count": len(inf_lips),
        "y_centro": round(c_lips.y, 3),
        "x_abertura": round(max(v.x for v in vs_lips) - min(v.x for v in vs_lips), 3)
    }
    
    rep["ok"] = True
except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("BOCA_LOCAL_WRITTEN", REPORT)
