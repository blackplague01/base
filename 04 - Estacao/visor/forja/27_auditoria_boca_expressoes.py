import bpy
import json
import os
import math
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mestre.blend")
REPORT = os.path.join(WORK, "report_27_auditoria.json")
RENDER_DIR = os.path.join(WORK, "renders_auditoria")
os.makedirs(RENDER_DIR, exist_ok=True)

rep = {}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    face = next(o for o in bpy.data.objects if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m])
    teeth = next(o for o in bpy.data.objects if o.type == "MESH" and "Teeth.003" in [m.name for m in o.data.materials if m])
    lips = next(o for o in bpy.data.objects if o.type == "MESH" and "Lips-1.003" in [m.name for m in o.data.materials if m])
    
    # 1. Analisar osso mixamorig:Jaw no Pose Mode
    pb_jaw = rig.pose.bones.get("mixamorig:Jaw")
    pb_jaw.rotation_mode = "XYZ"
    
    dg = bpy.context.evaluated_depsgraph_get()
    
    def get_queixo_e_dentes():
        ev_face = face.evaluated_get(dg)
        me_face = ev_face.to_mesh()
        vs_face = [ev_face.matrix_world @ v.co for v in me_face.vertices]
        ev_face.to_mesh_clear()
        
        ev_teeth = teeth.evaluated_get(dg)
        me_teeth = ev_teeth.to_mesh()
        vs_teeth = [ev_teeth.matrix_world @ v.co for v in me_teeth.vertices]
        ev_teeth.to_mesh_clear()
        
        # Ponto mais inferior e anterior do queixo (Z menor, Y anterior/negativo no mundo)
        # No mundo: X ~ 0, Z ~ 1.67, Y ~ -0.06
        queixo_vs = [v for v in vs_face if abs(v.x) < 0.02 and v.z < 1.69]
        p_queixo = min(queixo_vs, key=lambda v: v.y) if queixo_vs else Vector((0,0,0))
        
        # Dentes inferiores: Z menor
        dentes_inf = min(vs_teeth, key=lambda v: v.z)
        dentes_sup = max(vs_teeth, key=lambda v: v.z)
        gap = (dentes_sup.z - dentes_inf.z) * 1000.0 # mm
        
        return p_queixo, gap
        
    p_q0, gap0 = get_queixo_e_dentes()
    rep["repouso"] = {
        "queixo_xyz": [round(c, 4) for c in p_q0],
        "gap_dentes_mm": round(gap0, 2)
    }
    
    # Testar rotacao nos 3 eixos: +5 e -5 graus
    testes_rot = {}
    for eixo in ("x", "y", "z"):
        for ang in (+5, -5, +10, -10):
            setattr(pb_jaw.rotation_euler, eixo, math.radians(ang))
            bpy.context.view_layer.update()
            dg.update()
            pq, gap = get_queixo_e_dentes()
            testes_rot[f"{eixo}_{ang:+d}"] = {
                "d_gap_mm": round(gap - gap0, 2),
                "dy_mm": round((pq.y - p_q0.y) * 1000, 2),
                "dz_mm": round((pq.z - p_q0.z) * 1000, 2),
                # no mundo: dy negativo = queixo vai para a frente; dy positivo = queixo vai para tras/dentro
                # dz negativo = queixo desse/abre; dz positivo = queixo sobe/esmaga
                "vai_para_tras": (pq.y - p_q0.y) > 0.001,
                "desce_abre": (pq.z - p_q0.z) < -0.001
            }
            setattr(pb_jaw.rotation_euler, eixo, 0.0)
            bpy.context.view_layer.update()
            
    rep["testes_rotacao_mandibula"] = testes_rot
    
    # 2. Inspecionar Shape Keys de Alegria, Tristeza e Visemas
    skeys = face.data.shape_keys.key_blocks
    rep["morphs_presentes_face"] = list(skeys.keys())
    
    def testar_morph(nome_morph):
        if nome_morph not in skeys:
            return None
        kb = skeys[nome_morph]
        kb.value = 1.0
        bpy.context.view_layer.update()
        dg.update()
        pq, gap = get_queixo_e_dentes()
        
        ev_lips = lips.evaluated_get(dg)
        me_lips = ev_lips.to_mesh()
        vs_lips = [ev_lips.matrix_world @ v.co for v in me_lips.vertices]
        ev_lips.to_mesh_clear()
        c_lips = sum(vs_lips, Vector((0,0,0))) / len(vs_lips)
        
        kb.value = 0.0
        bpy.context.view_layer.update()
        return {
            "d_gap_mm": round(gap - gap0, 2),
            "lips_dy_mm": round((c_lips.y - p_q0.y) * 1000, 2),
            "lips_dz_mm": round((c_lips.z - p_q0.z) * 1000, 2)
        }
        
    rep["efeito_morphs"] = {
        "eJCMSmileFullFace_HD_div2": testar_morph("eJCMSmileFullFace_HD_div2"),
        "eJCMSmileOpenFullFace_HD_div2": testar_morph("eJCMSmileOpenFullFace_HD_div2"),
        "eJCMFrown_HD_div2": testar_morph("eJCMFrown_HD_div2"),
        "viseme_aa": testar_morph("viseme_aa"),
        "viseme_oh": testar_morph("viseme_oh")
    }
    
    rep["ok"] = True

except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("AUDITORIA_WRITTEN", REPORT)
