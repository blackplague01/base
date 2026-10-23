import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_24_orbita.json")

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    face = next(o for o in bpy.data.objects if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m])
    eyelash = bpy.data.objects.get("Genesis8FemaleEyelashes")
    
    # Vertices no espaco local da malha Face
    # Olho esquerdo (X > 0): centro do olho raw eh X=0.0303, Y=-0.0559, Z=1.686
    # Vamos encontrar todos os vertices da face proximos da esfera do olho esquerdo (raio < 0.02)
    c_olho_l = Vector((0.0303, -0.0559, 1.686))
    
    vs_face = [v.co for v in face.data.vertices]
    
    # Distancia horizontal e vertical ao centro do olho esquerdo
    verts_olho_l = []
    for i, v in enumerate(vs_face):
        d = (v - c_olho_l).length
        if d < 0.022 and v.y < c_olho_l.y: # vertices na frente da esfera do olho
            verts_olho_l.append({
                "idx": i,
                "co": [round(c, 4) for c in v],
                "dz": round(v.z - c_olho_l.z, 4),
                "dy": round(v.y - c_olho_l.y, 4),
                "dx": round(v.x - c_olho_l.x, 4),
                "dist": round(d, 4)
            })
            
    # Classificar em palpebra superior (dz > 0.002) e palpebra inferior (dz < -0.002)
    superior = [v for v in verts_olho_l if v["dz"] > 0.001]
    inferior = [v for v in verts_olho_l if v["dz"] < -0.001]
    
    rep["face_orbita_l"] = {
        "total": len(verts_olho_l),
        "superior_count": len(superior),
        "inferior_count": len(inferior),
        "superior_z_min_max": [min(v["dz"] for v in superior) if superior else 0, max(v["dz"] for v in superior) if superior else 0],
        "inferior_z_min_max": [min(v["dz"] for v in inferior) if inferior else 0, max(v["dz"] for v in inferior) if inferior else 0],
        "amostra_sup": superior[:5],
        "amostra_inf": inferior[:5]
    }
    
    # Inspecionar cilios
    if eyelash:
        vs_lash = [v.co for v in eyelash.data.vertices]
        rep["eyelashes_stats"] = {
            "total_verts": len(vs_lash),
            "z_min_max": [round(min(v.z for v in vs_lash), 4), round(max(v.z for v in vs_lash), 4)],
            "y_min_max": [round(min(v.y for v in vs_lash), 4), round(max(v.y for v in vs_lash), 4)],
        }
        
    rep["ok"] = True
except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("ORBITA_CHECK_WRITTEN", REPORT)
