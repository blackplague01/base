import bpy
import json
import os
import traceback

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mestre.blend")
GLB_TEMP = os.path.join(WORK, "raven_face_mestre.glb")
GLB_PROD = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_face.glb"
REPORT = os.path.join(WORK, "report_26_export.json")

rep = {"ok": False}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    
    # Garantir repouso de todos os pose bones novos
    for osso_nome in ("mixamorig:Jaw", "mixamorig:LeftEye", "mixamorig:RightEye"):
        pb = rig.pose.bones.get(osso_nome)
        if pb:
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0.0, 0.0, 0.0)
            
    bpy.context.view_layer.update()
    
    # Exportar para GLB no TEMP primeiro
    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {
        k: v for k, v in {
            "filepath": GLB_TEMP,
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
    
    temp_size = os.path.getsize(GLB_TEMP)
    rep["temp_size_mb"] = round(temp_size / (1024 * 1024), 2)
    
    # Copiar com atomicidade para GLB_PROD
    import shutil
    shutil.copy2(GLB_TEMP, GLB_PROD)
    prod_size = os.path.getsize(GLB_PROD)
    rep["prod_size_mb"] = round(prod_size / (1024 * 1024), 2)
    rep["prod_path"] = GLB_PROD
    
    # Auditoria de integridade do arquivo GLB binário
    with open(GLB_PROD, "rb") as f:
        magic = f.read(4)
        version = int.from_bytes(f.read(4), "little")
        length = int.from_bytes(f.read(4), "little")
        chunk_len = int.from_bytes(f.read(4), "little")
        chunk_type = f.read(4)
        json_bytes = f.read(chunk_len)
        gltf_dict = json.loads(json_bytes.decode("utf-8"))
        
    rep["gltf_header"] = {
        "magic": magic.decode("latin1"),
        "version": version,
        "length": length
    }
    
    # Inspecionar nos e skins
    nodes = gltf_dict.get("nodes", [])
    node_names = [n.get("name", "") for n in nodes]
    
    rep["tem_jaw"] = any("jaw" in n.lower() for n in node_names)
    rep["tem_left_eye"] = any("lefteye" in n.lower() or "eye.l" in n.lower() for n in node_names)
    rep["tem_right_eye"] = any("righteye" in n.lower() or "eye.r" in n.lower() for n in node_names)
    rep["matching_nodes"] = [n for n in node_names if any(k in n.lower() for k in ("jaw", "eye", "head"))]
    
    # Inspecionar morph targets
    morph_names_all = set()
    for mesh in gltf_dict.get("meshes", []):
        for prim in mesh.get("primitives", []):
            targets = prim.get("targets", [])
            target_names = prim.get("extras", {}).get("targetNames", [])
            for tn in target_names:
                morph_names_all.add(tn)
                
    rep["morph_targets_encontrados"] = sorted(list(morph_names_all))
    rep["tem_eJCMBlink"] = "eJCMBlink" in morph_names_all
    rep["tem_eJCMBlink_L"] = "eJCMBlink_L" in morph_names_all
    rep["tem_eJCMBlink_R"] = "eJCMBlink_R" in morph_names_all
    rep["tem_viseme_aa"] = "viseme_aa" in morph_names_all
    rep["tem_viseme_oh"] = "viseme_oh" in morph_names_all
    rep["tem_viseme_ee"] = "viseme_ee" in morph_names_all
    
    rep["ok"] = True

except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("EXPORT_MASTER_WRITTEN", REPORT)
