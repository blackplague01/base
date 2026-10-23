import bpy, json
from collections import Counter
R = {}
def sf(x):
    try:
        if hasattr(x, "__len__"): return [round(float(v), 3) for v in x][:3]
        return round(float(x), 3)
    except Exception:
        return str(x)
try:
    bpy.ops.wm.open_mainfile(filepath=r"C:\Users\marcu\Downloads\FacePractice\FacePractice\FacePractice.blend")

    # --- MATERIAIS ---
    R["materiais"] = []
    for m in bpy.data.materials:
        info = {"nome": m.name, "nos": len(m.node_tree.nodes) if m.use_nodes else 0}
        if m.use_nodes:
            imgs = []
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    imgs.append({"imagem": n.image.name, "tam": list(n.image.size),
                                 "nao_cor": bool(n.image.colorspace_settings.name != "sRGB")})
            info["imagens"] = imgs
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                for e in ("Base Color", "Roughness", "Metallic", "Normal", "Subsurface Weight", "Specular IOR Level"):
                    if e in bsdf.inputs:
                        inp = bsdf.inputs[e]
                        if inp.is_linked:
                            de = inp.links[0].from_node
                            info[e] = "LIGADO:" + de.type + ("/" + de.image.name if getattr(de, "image", None) else "")
                        else:
                            info[e] = sf(inp.default_value)
        R["materiais"].append(info)

    # --- RIG ---
    rig = bpy.data.objects.get("rig")
    if rig:
        arm = rig.data
        deform = [b.name for b in arm.bones if b.use_deform]
        controlo = [b.name for b in arm.bones if not b.use_deform]
        R["rig"] = {
            "bones_total": len(arm.bones),
            "deform": len(deform),
            "controlo": len(controlo),
            "deform_nomes": sorted(deform),
            "controlo_nomes": sorted(controlo),
            "raizes": [b.name for b in arm.bones if b.parent is None],
            "com_custom_shape": sum(1 for pb in rig.pose.bones if pb.custom_shape),
            "pose_bones_com_chave": sum(1 for pb in rig.pose.bones if pb.rotation_quaternion[:] != (1,0,0,0) or pb.location[:] != (0,0,0)),
        }
        # filhos de bones-chave (para ver a hierarquia facial)
        for chave in ("rig_root", "rig_head", "rig_jaw_master", "rig_eye_common"):
            b = arm.bones.get(chave)
            if b:
                R["rig"]["filhos_de_" + chave] = [c.name for c in b.children]
    # --- MALHAS: grupos, UVs, modificadores, medidas ---
    R["malhas"] = []
    for o in bpy.data.objects:
        if o.type != "MESH" or o.name.startswith("WGT-"):
            continue
        vg = [g.name for g in o.vertex_groups]
        d = {"nome": o.name, "verts": len(o.data.vertices),
             "uvs": [u.name for u in o.data.uv_layers],
             "grupos": len(vg), "grupos_amostra": sorted(vg)[:12],
             "mods": [(m.type, getattr(m, "object", None).name if getattr(m, "object", None) else None) for m in o.modifiers],
             "dims": sf([o.dimensions[i] for i in range(3)]),
             "mundo_centro": [round(c, 4) for c in (sum((o.matrix_world @ v.co for v in o.data.vertices), __import__("mathutils").Vector((0,0,0))) / len(o.data.vertices))][:3],
             "materiais": [m.name for m in o.data.materials if m],
             "shade_smooth": bool(o.data.polygons[0].use_smooth) if o.data.polygons else None}
        # verificacao de pesos: algum vertice sem peso?
        sem_peso = sum(1 for v in o.data.vertices if not v.groups)
        d["verts_sem_peso"] = sem_peso
        R["malhas"].append(d)
    R["acoes"] = {a.name: len(a.fcurves) for a in bpy.data.actions}
    R["n_acoes_por_objeto"] = {o.name: len(o.animation_data.action.fcurves) if o.animation_data and o.animation_data.action else 0 for o in bpy.data.objects if o.animation_data}
except Exception as e:
    import traceback
    R["erro"] = str(e)
    R["tb"] = traceback.format_exc()
open(r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face\report_fp2.json", "w", encoding="utf-8").write(json.dumps(R, ensure_ascii=False, indent=1, default=str))
