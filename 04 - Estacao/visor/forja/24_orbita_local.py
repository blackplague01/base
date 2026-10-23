import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_24_orbita_local.json")

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    face = next(o for o in bpy.data.objects if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m])
    socket = next((o for o in bpy.data.objects if o.type == "MESH" and "EyeSocket-1.003" in [m.name for m in o.data.materials if m]), None)
    eyelash = bpy.data.objects.get("Genesis8FemaleEyelashes")
    
    # Centro do olho esquerdo no espaco LOCAL da malha:
    # X ~ 3.03, Y ~ 168.60, Z ~ 5.59
    c_local_l = Vector((3.03, 168.60, 5.59))
    
    def inspecionar_malha(o):
        if not o:
            return None
        vs = [v.co for v in o.data.vertices]
        olho_l = []
        for i, v in enumerate(vs):
            d = (v - c_local_l).length
            if d < 3.0: # dentro de 3 cm do centro do olho
                olho_l.append({
                    "idx": i,
                    "co": [round(c, 3) for c in v],
                    "dy": round(v.y - c_local_l.y, 3), # altura local
                    "dz": round(v.z - c_local_l.z, 3), # profundidade local
                    "dx": round(v.x - c_local_l.x, 3), # largura local
                    "dist": round(d, 3)
                })
        sup = [v for v in olho_l if v["dy"] > 0.2] # palpebra superior
        inf = [v for v in olho_l if v["dy"] < -0.2] # palpebra inferior
        return {
            "nome": o.name,
            "total_perto": len(olho_l),
            "sup_count": len(sup),
            "inf_count": len(inf),
            "sup_amostra": sup[:4],
            "inf_amostra": inf[:4]
        }
        
    rep["face"] = inspecionar_malha(face)
    rep["socket"] = inspecionar_malha(socket)
    rep["eyelash"] = inspecionar_malha(eyelash)
    rep["ok"] = True

except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("ORBITA_LOCAL_WRITTEN", REPORT)
