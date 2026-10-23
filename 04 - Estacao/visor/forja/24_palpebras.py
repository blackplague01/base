import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_24_palpebras.json")

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    
    # Inspecionar Genesis 8 Female Mesh.011 (EyeMoisture)
    moist = bpy.data.objects.get("Genesis 8 Female Mesh.011")
    if moist:
        vs = [moist.matrix_world @ v.co for v in moist.data.vertices]
        rep["moisture"] = {
            "num_verts": len(vs),
            "vl_centro": [round(sum(c)/max(1, len([v for v in vs if v.x > 0])), 4) for c in zip(*(v for v in vs if v.x > 0))],
            "vr_centro": [round(sum(c)/max(1, len([v for v in vs if v.x < 0])), 4) for c in zip(*(v for v in vs if v.x < 0))],
        }
        
    # Inspecionar pálpebras na malha Face (Genesis 8 Female Mesh.002)
    face = next(o for o in bpy.data.objects if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m])
    vs_face = [face.matrix_world @ v.co for v in face.data.vertices]
    
    # Vertices da face proximos aos olhos (Z entre 1.72 e 1.77, Y < -0.03, abs(X) entre 0.015 e 0.045)
    palpebras_l = [i for i, v in enumerate(vs_face) if v.x > 0.015 and v.x < 0.05 and v.z > 1.72 and v.z < 1.77 and v.y < -0.04]
    palpebras_r = [i for i, v in enumerate(vs_face) if v.x < -0.015 and v.x > -0.05 and v.z > 1.72 and v.z < 1.77 and v.y < -0.04]
    
    rep["palpebras_candidatas"] = {
        "l_count": len(palpebras_l),
        "r_count": len(palpebras_r),
        "l_sample_coords": [[round(c, 4) for c in vs_face[i]] for i in palpebras_l[:5]]
    }
    
    # Inspecionar cílios: Genesis8FemaleEyelashes e Dia Eyeleashes
    cilios = [o for o in bpy.data.objects if "eyelash" in o.name.lower() or "eyelease" in o.name.lower()]
    rep["cilios"] = [{"name": o.name, "num_verts": len(o.data.vertices), "shape_keys": [kb.name for kb in o.data.shape_keys.key_blocks] if o.data.shape_keys else []} for o in cilios]
    
    # Checar todas as shape keys existentes na malha Face
    if face.data.shape_keys:
        rep["face_shape_keys"] = [kb.name for kb in face.data.shape_keys.key_blocks]
        
    rep["ok"] = True

except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("PALPEBRAS_CHECK_WRITTEN", REPORT)
