import bpy
import json
import os
import math
import traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_olhos.blend")
BLEND_OUT = os.path.join(WORK, "work_mestre.blend")
REPORT = os.path.join(WORK, "report_25_pestanejo_visemes.json")

rep = {"ok": False}

def smoothstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3.0 - 2.0 * x)

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    
    # -------------------------------------------------------------
    # 1. PESTANEJO (BLINK): eJCMBlink_L, eJCMBlink_R, eJCMBlink
    # -------------------------------------------------------------
    # Malhas afetadas pelo piscar: Face, EyeSocket, Eyelashes
    palpebra_materiais = ["Face-1.003", "EyeSocket-1.003", "EyeMoisture-3", "Eyelashes-1", "Dia_EyeBrows-1"]
    palpebra_objs = [
        o for o in bpy.data.objects
        if o.type == "MESH" and (
            any(m and m.name in palpebra_materiais for m in o.data.materials) or
            "eyelash" in o.name.lower()
        )
    ]
    
    c_olho_l = Vector((3.03, 168.60, 5.59))
    c_olho_r = Vector((-3.03, 168.60, 5.59))
    r_globo = 1.25 # raio medio do globo ocular em cm
    
    blink_stats = {}
    
    for o in palpebra_objs:
        if not o.data.shape_keys:
            o.shape_key_add(name="Basis")
            
        basis = o.data.shape_keys.key_blocks["Basis"]
        
        # Garantir criacao das chaves
        sk_l = o.data.shape_keys.key_blocks.get("eJCMBlink_L") or o.shape_key_add(name="eJCMBlink_L")
        sk_r = o.data.shape_keys.key_blocks.get("eJCMBlink_R") or o.shape_key_add(name="eJCMBlink_R")
        sk_all = o.data.shape_keys.key_blocks.get("eJCMBlink") or o.shape_key_add(name="eJCMBlink")
        
        verts_mod_l = 0
        verts_mod_r = 0
        
        for i, v in enumerate(o.data.vertices):
            b_co = basis.data[i].co
            
            # Olho Esquerdo (X > 0)
            if b_co.x > 0.0:
                dx = b_co.x - c_olho_l.x
                dy = b_co.y - c_olho_l.y
                dz = b_co.z - c_olho_l.z
                dist_radial = math.sqrt(dx*dx + dy*dy)
                
                # Afeta palpebra superior e cilios superiores
                if dist_radial < 2.4 and dy > -0.15 and b_co.z > (c_olho_l.z - 0.2):
                    # Fator de proximidade orbital
                    fator_raio = smoothstep((2.4 - dist_radial) / 2.4)
                    fator_altura = min(1.0, max(0.0, (dy - (-0.15)) / 0.85))
                    w = fator_raio * fator_altura
                    
                    if w > 0.005:
                        # Alvo: descer ate o encontro com a palpebra inferior (c.y - 0.32)
                        target_y = (c_olho_l.y - 0.32)
                        novo_y = b_co.y + (target_y - b_co.y) * w
                        
                        # Acompanhar a curvatura esferica do globo ocular no eixo Z
                        # z_esfera = c.z + sqrt(max(0.1, r^2 - dx^2 - (y - c.y)^2))
                        dy_alvo = novo_y - c_olho_l.y
                        radicando = max(0.01, (r_globo * r_globo) - (dx * dx) - (dy_alvo * dy_alvo))
                        target_z = c_olho_l.z + math.sqrt(radicando) + 0.08 # folga milimetrica sobre cornea
                        novo_z = b_co.z + (target_z - b_co.z) * (w * 0.75)
                        
                        nova_pos = Vector((b_co.x, novo_y, novo_z))
                        sk_l.data[i].co = nova_pos
                        sk_all.data[i].co = nova_pos
                        verts_mod_l += 1
                        
            # Olho Direito (X < 0)
            elif b_co.x < 0.0:
                dx = b_co.x - c_olho_r.x
                dy = b_co.y - c_olho_r.y
                dz = b_co.z - c_olho_r.z
                dist_radial = math.sqrt(dx*dx + dy*dy)
                
                if dist_radial < 2.4 and dy > -0.15 and b_co.z > (c_olho_r.z - 0.2):
                    fator_raio = smoothstep((2.4 - dist_radial) / 2.4)
                    fator_altura = min(1.0, max(0.0, (dy - (-0.15)) / 0.85))
                    w = fator_raio * fator_altura
                    
                    if w > 0.005:
                        target_y = (c_olho_r.y - 0.32)
                        novo_y = b_co.y + (target_y - b_co.y) * w
                        
                        dy_alvo = novo_y - c_olho_r.y
                        radicando = max(0.01, (r_globo * r_globo) - (dx * dx) - (dy_alvo * dy_alvo))
                        target_z = c_olho_r.z + math.sqrt(radicando) + 0.08
                        novo_z = b_co.z + (target_z - b_co.z) * (w * 0.75)
                        
                        nova_pos = Vector((b_co.x, novo_y, novo_z))
                        sk_r.data[i].co = nova_pos
                        sk_all.data[i].co = nova_pos
                        verts_mod_r += 1
                        
        blink_stats[o.name] = {
            "total_verts": len(o.data.vertices),
            "modificados_l": verts_mod_l,
            "modificados_r": verts_mod_r
        }
        
    rep["blink_stats"] = blink_stats
    
    # -------------------------------------------------------------
    # 2. VISEMAS FONÉTICOS: viseme_aa, viseme_oh, viseme_ee
    # -------------------------------------------------------------
    # Malhas afetadas pela boca: Face, Lips, Mouth
    boca_materiais = ["Face-1.003", "Lips-1.003", "Mouth-1.003"]
    boca_objs = [
        o for o in bpy.data.objects
        if o.type == "MESH" and any(m and m.name in boca_materiais for m in o.data.materials)
    ]
    
    c_boca = Vector((0.0, 162.53, 7.61))
    viseme_stats = {}
    
    for o in boca_objs:
        if not o.data.shape_keys:
            o.shape_key_add(name="Basis")
            
        basis = o.data.shape_keys.key_blocks["Basis"]
        
        sk_aa = o.data.shape_keys.key_blocks.get("viseme_aa") or o.shape_key_add(name="viseme_aa")
        sk_oh = o.data.shape_keys.key_blocks.get("viseme_oh") or o.shape_key_add(name="viseme_oh")
        sk_ee = o.data.shape_keys.key_blocks.get("viseme_ee") or o.shape_key_add(name="viseme_ee")
        
        n_aa = 0
        n_oh = 0
        n_ee = 0
        
        for i, v in enumerate(o.data.vertices):
            b_co = basis.data[i].co
            d_boca = (b_co - c_boca).length
            
            if d_boca < 4.2:
                w_boca = smoothstep((4.2 - d_boca) / 4.2)
                
                # --- VISEME AA (Abertura fonética natural de fala 'A') ---
                # Labio inferior desce, labio superior sobe suavemente
                delta_y_aa = (-0.75 if b_co.y < c_boca.y else 0.20) * w_boca
                delta_z_aa = -0.15 * w_boca
                sk_aa.data[i].co = Vector((b_co.x, b_co.y + delta_y_aa, b_co.z + delta_z_aa))
                n_aa += 1
                
                # --- VISEME OH (Formato circular projetado 'O') ---
                # Projecao em Z para frente (+0.45 cm), fechamento horizontal dos cantos
                delta_z_oh = 0.45 * w_boca
                delta_x_oh = -b_co.x * 0.32 * w_boca
                delta_y_oh = (-0.30 if b_co.y < c_boca.y else 0.15) * w_boca
                sk_oh.data[i].co = Vector((b_co.x + delta_x_oh, b_co.y + delta_y_oh, b_co.z + delta_z_oh))
                n_oh += 1
                
                # --- VISEME EE (Alargamento horizontal fonético 'E') ---
                # Cantos da boca abertos lateralmente, labios entreabertos
                fator_lado = 1.0 if b_co.x >= 0.0 else -1.0
                delta_x_ee = (fator_lado * 0.38) * w_boca
                delta_y_ee = (-0.16 if b_co.y < c_boca.y else 0.10) * w_boca
                delta_z_ee = -0.10 * w_boca
                sk_ee.data[i].co = Vector((b_co.x + delta_x_ee, b_co.y + delta_y_ee, b_co.z + delta_z_ee))
                n_ee += 1
                
        viseme_stats[o.name] = {
            "total_verts": len(o.data.vertices),
            "mod_aa": n_aa,
            "mod_oh": n_oh,
            "mod_ee": n_ee
        }
        
    rep["viseme_stats"] = viseme_stats
    
    # Salvar o blend final mestre
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    rep["blend_out"] = BLEND_OUT
    rep["ok"] = True

except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("PESTANEJO_VISEMES_WRITTEN", REPORT)
