import bpy
import json
import os
import math
import traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mestre.blend")
BLEND_OUT = os.path.join(WORK, "work_mestre_v2.blend")
GLB_OUT = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_face.glb"
REPORT = os.path.join(WORK, "report_30_mandibula_corrigida.json")

rep = {"ok": False}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    
    # Localizar objetos
    def achar_por_mat(nome_mat):
        for o in bpy.data.objects:
            if o.type == "MESH" and any(m and m.name == nome_mat for m in o.data.materials):
                return o
        return None
        
    obj_teeth = achar_por_mat("Teeth.003")
    obj_face = achar_por_mat("Face-1.003")
    obj_lips = achar_por_mat("Lips-1.003")
    obj_mouth = achar_por_mat("Mouth-1.003")
    obj_ears = achar_por_mat("Ears-1.003")
    
    # 1. Medir pontos anatomicos no espaco LOCAL dos dados (centímetros)
    vs_teeth = [v.co for v in obj_teeth.data.vertices]
    z_teeth_med = sorted(v.y for v in vs_teeth)[len(vs_teeth) // 2] # em espaço local DAZ, Y eh altura!
    
    # Em espaço local DAZ/Rigify:
    # X = largura (esquerda/direita)
    # Y = altura (chao ate topo da cabeca)
    # Z = profundidade (frente/costas)
    
    vs_ears = [v.co for v in obj_ears.data.vertices] if obj_ears else []
    y_orelha = sum(v.y for v in vs_ears) / len(vs_ears) if vs_ears else 168.0
    z_orelha = sum(v.z for v in vs_ears) / len(vs_ears) if vs_ears else 1.5
    
    # Queixo na malha Face
    vs_face = [v.co for v in obj_face.data.vertices]
    queixo_candidatos = [v for v in vs_face if abs(v.x) < 1.5 and v.y < 162.0]
    queixo_local = min(queixo_candidatos, key=lambda v: v.y) if queixo_candidatos else Vector((0.0, 158.0, 6.5))
    
    # Articulacao Temporomandibular (ATM): na altura da orelha, ligeiramente abaixo
    y_atm = y_orelha - 3.5  # ~164.5 cm
    z_atm = z_orelha - 1.0  # ~0.5 cm
    
    rep["medidas_locais_cm"] = {
        "atm_yz": [round(y_atm, 2), round(z_atm, 2)],
        "queixo_xyz": [round(queixo_local.x, 2), round(queixo_local.y, 2), round(queixo_local.z, 2)],
        "comprimento_mandibula_cm": round((Vector((0.0, queixo_local.y, queixo_local.z)) - Vector((0.0, y_atm, z_atm))).length, 2)
    }
    
    # 2. Reconstruir o osso mixamorig:Jaw no Armature com as coordenadas locais CORRETAS
    bpy.context.view_layer.objects.active = rig
    rig.hide_set(False)
    rig.select_set(True)
    
    ctx = dict(active_object=rig, object=rig, selected_objects=[rig], selected_editable_objects=[rig])
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.mode_set(mode="EDIT")
        
    eb = rig.data.edit_bones
    pai = eb.get("mixamorig:Head")
    if not pai:
        raise RuntimeError("mixamorig:Head nao encontrado")
        
    if "mixamorig:Jaw" in eb:
        eb.remove(eb["mixamorig:Jaw"])
        
    jaw_bone = eb.new("mixamorig:Jaw")
    jaw_bone.head = Vector((0.0, y_atm, z_atm))
    jaw_bone.tail = Vector((0.0, queixo_local.y, queixo_local.z))
    jaw_bone.roll = 0.0
    jaw_bone.use_deform = True
    jaw_bone.parent = pai
    jaw_bone.use_connect = False
    
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.mode_set(mode="OBJECT")
        
    rep["novo_osso_mandibula"] = {
        "head": [round(c, 2) for c in jaw_bone.head],
        "tail": [round(c, 2) for c in jaw_bone.tail]
    }
    
    # 3. Aplicar pesos limpos e proporcionais
    # Dentes inferiores (Y < z_teeth_med) recebem peso 1.0 no osso Jaw
    def aplicar_pesos(obj, regra):
        if not obj:
            return
        vg = obj.vertex_groups.get("mixamorig:Jaw") or obj.vertex_groups.new(name="mixamorig:Jaw")
        vg_head = obj.vertex_groups.get("mixamorig:Head")
        n = 0
        for i, v in enumerate(obj.data.vertices):
            w = max(0.0, min(1.0, regra(v.co)))
            if w > 0.001:
                vg.add([i], w, "REPLACE")
                if vg_head:
                    # Manter soma = 1.0
                    w_head_antigo = 0.0
                    for g in v.groups:
                        if g.group == vg_head.index:
                            w_head_antigo = g.weight
                    vg_head.add([i], max(0.0, (1.0 - w)), "REPLACE")
                n += 1
            else:
                vg.add([i], 0.0, "REPLACE")
        return n

    # Dentes inferiores
    n_teeth = aplicar_pesos(obj_teeth, lambda c: 1.0 if c.y < z_teeth_med else 0.0)
    
    # Queixo e lábio inferior na malha Face
    # Y entre 158 (queixo) e 162.5 (lábio inferior)
    def peso_face(c):
        if c.y > 162.8 or abs(c.x) > 3.0:
            return 0.0
        # Transição suave
        fator_y = max(0.0, min(1.0, (162.8 - c.y) / 4.8))
        fator_x = max(0.0, min(1.0, (3.0 - abs(c.x)) / 3.0))
        return fator_y * fator_x * 0.75
        
    n_face = aplicar_pesos(obj_face, peso_face)
    n_lips = aplicar_pesos(obj_lips, lambda c: 0.55 if c.y < 162.5 else 0.0)
    n_mouth = aplicar_pesos(obj_mouth, lambda c: 0.60 if c.y < 162.5 else 0.0)
    
    rep["pesos_aplicados"] = {
        "teeth": n_teeth,
        "face": n_face,
        "lips": n_lips,
        "mouth": n_mouth
    }
    
    # 4. Criar Shape Key correspondente nos dentes para sincronia perfeita com sorriso aberto
    if not obj_teeth.data.shape_keys:
        obj_teeth.shape_key_add(name="Basis")
    basis_teeth = obj_teeth.data.shape_keys.key_blocks["Basis"]
    sk_smile_open = obj_teeth.data.shape_keys.key_blocks.get("eJCMSmileOpenFullFace_HD_div2") or obj_teeth.shape_key_add(name="eJCMSmileOpenFullFace_HD_div2")
    
    # Dentes inferiores descem 0.8 cm quando o sorriso abre
    for i, v in enumerate(obj_teeth.data.vertices):
        b_co = basis_teeth.data[i].co
        if b_co.y < z_teeth_med: # dente inferior
            sk_smile_open.data[i].co = Vector((b_co.x, b_co.y - 0.75, b_co.z))
        else:
            sk_smile_open.data[i].co = b_co
            
    rep["shape_key_dentes"] = "eJCMSmileOpenFullFace_HD_div2 adicionada"
    
    # 5. Salvar blend e exportar GLB
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    
    # Repouso absoluto em todos os pose bones antes da exportação
    for pb in rig.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    
    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {
        k: v for k, v in {
            "filepath": GLB_OUT,
            "export_format": "GLB",
            "use_selection": False,
            "export_morph": True,
            "export_morph_normal": True,
            "export_morph_animation": False,
            "export_skins": True,
            "export_animations": False,
            "export_apply": False,
            "export_yup": True
        }.items() if k in props
    }
    op(**kw)
    
    rep["glb_mb"] = round(os.path.getsize(GLB_OUT) / (1024 * 1024), 2)
    rep["ok"] = True

except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("MANDIBULA_CORRIGIDA_WRITTEN", REPORT)
