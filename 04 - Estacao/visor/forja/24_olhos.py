import bpy
import json
import os
import math
import traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
BLEND_OUT = os.path.join(WORK, "work_olhos.blend")
REPORT = os.path.join(WORK, "report_24_olhos.json")

rep = {"ok": False}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    
    # 1. Adicionar ossos mixamorig:LeftEye e mixamorig:RightEye no Armature
    bpy.context.view_layer.objects.active = rig
    rig.hide_set(False)
    rig.select_set(True)
    
    ctx = dict(active_object=rig, object=rig, selected_objects=[rig], selected_editable_objects=[rig])
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.mode_set(mode="EDIT")
        
    eb = rig.data.edit_bones
    pai = eb.get("mixamorig:Head")
    if not pai:
        raise RuntimeError("Osso mixamorig:Head nao encontrado no esqueleto.")
        
    # Coordenadas locais exatas dos centros oculares
    # Olho Esquerdo: X = +3.03 cm, Y = 168.60 cm, Z = 5.59 cm
    # Olho Direito:  X = -3.03 cm, Y = 168.60 cm, Z = 5.59 cm
    # Apontando para frente (+Z local) ate Z = 8.59 cm
    olhos_def = {
        "mixamorig:LeftEye": {
            "head": Vector((3.03, 168.60, 5.59)),
            "tail": Vector((3.03, 168.60, 8.59))
        },
        "mixamorig:RightEye": {
            "head": Vector((-3.03, 168.60, 5.59)),
            "tail": Vector((-3.03, 168.60, 8.59))
        }
    }
    
    for nome_osso, coords in olhos_def.items():
        if nome_osso in eb:
            eb.remove(eb[nome_osso])
        osso = eb.new(nome_osso)
        osso.head = coords["head"]
        osso.tail = coords["tail"]
        osso.roll = 0.0
        osso.use_deform = True
        osso.parent = pai
        osso.use_connect = False
        
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.mode_set(mode="OBJECT")
        
    rep["ossos_adicionados"] = list(olhos_def.keys())
    
    # 2. Atribuir pesos de deformação para as malhas dos olhos
    # Malhas oculares: Pupils, EyeMoisture, Cornea, Irises, Sclera
    olho_materiais = [
        "Pupils-1.003",
        "EyeMoisture-2.003",
        "Cornea-1.003",
        "Irises-1.003",
        "Sclera-1.003"
    ]
    
    malhas_olhos = [
        o for o in bpy.data.objects
        if o.type == "MESH" and any(m and m.name in olho_materiais for m in o.data.materials)
    ]
    
    resumo_pesos = {}
    for o in malhas_olhos:
        vg_l = o.vertex_groups.get("mixamorig:LeftEye") or o.vertex_groups.new(name="mixamorig:LeftEye")
        vg_r = o.vertex_groups.get("mixamorig:RightEye") or o.vertex_groups.new(name="mixamorig:RightEye")
        
        vg_head = o.vertex_groups.get("mixamorig:Head")
        vg_neck = o.vertex_groups.get("mixamorig:Neck")
        
        count_l = 0
        count_r = 0
        for i, v in enumerate(o.data.vertices):
            # v.co.x positivo = Olho Esquerdo (anatomico)
            # v.co.x negativo = Olho Direito (anatomico)
            if v.co.x >= 0.0:
                vg_l.add([i], 1.0, "REPLACE")
                vg_r.add([i], 0.0, "REPLACE")
                if vg_head:
                    vg_head.add([i], 0.0, "REPLACE")
                if vg_neck:
                    vg_neck.add([i], 0.0, "REPLACE")
                count_l += 1
            else:
                vg_r.add([i], 1.0, "REPLACE")
                vg_l.add([i], 0.0, "REPLACE")
                if vg_head:
                    vg_head.add([i], 0.0, "REPLACE")
                if vg_neck:
                    vg_neck.add([i], 0.0, "REPLACE")
                count_r += 1
                
        resumo_pesos[o.name] = {
            "total_verts": len(o.data.vertices),
            "verts_left_eye": count_l,
            "verts_right_eye": count_r
        }
        
    rep["pesos_atribuidos"] = resumo_pesos
    
    # 3. Teste funcional de rotação dos ossos dos olhos em Pose Mode
    pb_l = rig.pose.bones.get("mixamorig:LeftEye")
    pb_r = rig.pose.bones.get("mixamorig:RightEye")
    
    pb_l.rotation_mode = "XYZ"
    pb_r.rotation_mode = "XYZ"
    
    # Girar 10 graus no eixo X e Y e verificar se os vertices das pupilas se movem conforme o arco esferico
    pupils_obj = next((o for o in bpy.data.objects if o.type == "MESH" and any(m and "Pupils" in m.name for m in o.data.materials)), None)
    
    dg = bpy.context.evaluated_depsgraph_get()
    
    def get_pupils_centers():
        ev = pupils_obj.evaluated_get(dg)
        me = ev.to_mesh()
        world_vs = [ev.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
        vl = [v for v in world_vs if v.x > 0]
        vr = [v for v in world_vs if v.x < 0]
        cl = sum(vl, Vector((0,0,0))) / max(1, len(vl))
        cr = sum(vr, Vector((0,0,0))) / max(1, len(vr))
        return cl, cr
        
    c_l_repouso, c_r_repouso = get_pupils_centers()
    
    # Testar rotacao nos olhos: +10 graus em X
    pb_l.rotation_euler.x = math.radians(10.0)
    pb_r.rotation_euler.x = math.radians(10.0)
    bpy.context.view_layer.update()
    dg.update()
    c_l_rot, c_r_rot = get_pupils_centers()
    
    # Resetar para repouso
    pb_l.rotation_euler.x = 0.0
    pb_r.rotation_euler.x = 0.0
    bpy.context.view_layer.update()
    
    rep["teste_cinematica_olhos"] = {
        "repouso_l": [round(c, 4) for c in c_l_repouso],
        "repouso_r": [round(c, 4) for c in c_r_repouso],
        "delta_rot_x10_l_mm": [round((c_l_rot[i] - c_l_repouso[i]) * 1000, 2) for i in range(3)],
        "delta_rot_x10_r_mm": [round((c_r_rot[i] - c_r_repouso[i]) * 1000, 2) for i in range(3)]
    }
    
    # Salvar blend
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    rep["blend_out"] = BLEND_OUT
    rep["ok"] = True

except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("OLHOS_WRITTEN", REPORT)
