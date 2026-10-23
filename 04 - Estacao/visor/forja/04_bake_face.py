import bpy, json, os, traceback

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_import.blend")
OUT_BLEND = os.path.join(WORK, "work_face.blend")
OUT_GLB = os.path.join(WORK, "raven_face.glb")
REPORT = os.path.join(WORK, "report_04_bake.json")

# Peças da cara que ficam (materiais do corpo)
KEEP_MATS = {
    "Torso-1.003", "Face-1.003", "Lips-1.003", "Teeth.003", "Ears-1.003",
    "EyeSocket-1.003", "Mouth-1.003", "Pupils-1.003", "EyeMoisture-2.003",
    "Cornea-1.003", "Irises-1.003", "Sclera-1.003",
}
# Objetos soltos que ficam (sobrancelhas, cílios, cabelo) + a armature
KEEP_OBJS = {"Dia Eyebrows", "Dia Eyeleashes", "Genesis8FemaleEyelashes",
             "Dia Hair Mesh", "Armature"}

# Morphs que valem a pena manter: 14 de expressao + 8 de cabeca/pescoco + 4 de silhueta
KEEP_MORPHS = {
    # expressao
    "PHMBrowCompression_HD_div2", "ePHMCheekCreaseL", "ePHMCheekCreaseR",
    "PHMCheeksDimpleCreaseL_HD_div2", "PHMCheeksDimpleCreaseR_HD_div2",
    "PHMNoseCompression_HD_div2",
    "eJCMAfraid_HD_div2", "eJCMAngry_HD_div2", "eJCMFlirting_HD_div2",
    "eJCMFrown_HD_div2", "eJCMShock_HD_div2",
    "eJCMSmileFullFace_HD_div2", "eJCMSmileOpenFullFace_HD_div2",
    "eJCMSurprise_HD_div2",
    # cabeca / pescoco
    "pJCMHeadBack_27", "pJCMHeadFwd_25", "pJCMNeckBack_27", "pJCMNeckFwd_35",
    "pJCMNeckLowerSide_40_L", "pJCMNeckLowerSide_40_R",
    "pJCMNeckTwist_22_L", "pJCMNeckTwist_22_R",
    # silhueta do rosto
    "FBMBodySize", "FBMFitnessSize", "FBMVoluptuous", "FBMFitnessDetails",
}

MAX_TEX = 1024

rep = {"ok": False, "passo": "04_bake"}


def prune(obj):
    """Remove shape keys fora do conjunto facial. Devolve (removidos, ficaram)."""
    if not obj.data.shape_keys:
        return 0, 0
    nomes = [k.name for k in obj.data.shape_keys.key_blocks]
    if not any(n in KEEP_MORPHS for n in nomes):
        return 0, len(nomes)  # nao e objeto de expressao (ex.: cabelo) - intacto
    alvos = [n for n in nomes if n != "Basis" and n not in KEEP_MORPHS]
    removidos = 0
    for nome in alvos:
        kb = obj.data.shape_keys.key_blocks.get(nome)
        if kb:
            obj.shape_key_remove(kb)
            removidos += 1
    return removidos, len(obj.data.shape_keys.key_blocks)


def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND)

    body = bpy.data.objects.get("Genesis 8 Female Mesh")
    if body is None:
        rep["erro"] = "corpo nao encontrado"
        return

    # 1) separar o corpo por material
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")

    # 2) decidir o que morre
    partes_corpo = [o for o in bpy.data.objects
                    if o.type == "MESH" and o.name.startswith("Genesis 8 Female Mesh")]
    rep["partes_do_corpo"] = len(partes_corpo)

    manter = set()
    for o in partes_corpo:
        mats = [m.name for m in o.data.materials if m]
        if len(mats) == 1 and mats[0] in KEEP_MATS:
            manter.add(o.name)

    morrer = []
    for o in list(bpy.data.objects):
        if o.name in manter:
            continue
        if o.name in KEEP_OBJS:
            continue
        morrer.append(o.name)

    rep["morrer"] = sorted(morrer)
    rep["manter"] = sorted(manter | KEEP_OBJS)

    for nome in morrer:
        o = bpy.data.objects.get(nome)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)

    # 3) podar os morphs
    poda = []
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        rem, fic = prune(o)
        poda.append({"nome": o.name, "removidos": rem, "ficaram": fic})
    rep["poda_morphs"] = poda

    # 4) limpar acoes (animacoes mixamo: corpo inteiro, inuteis aqui)
    for a in list(bpy.data.actions):
        bpy.data.actions.remove(a)
    rep["acoes_restantes"] = len(bpy.data.actions)

    # 5) limpar materiais e imagens orfaos
    usados = set()
    for o in bpy.data.objects:
        if o.type == "MESH":
            for m in o.data.materials:
                if m:
                    usados.add(m.name)
    mats_removidos = 0
    for m in list(bpy.data.materials):
        if m.name not in usados:
            bpy.data.materials.remove(m)
            mats_removidos += 1
    rep["materiais_removidos"] = mats_removidos

    # 6) encolher texturas mantidas
    tex = []
    for img in list(bpy.data.images):
        if img.users == 0:
            bpy.data.images.remove(img)
            continue
        w, h = img.size
        if max(w, h) > MAX_TEX:
            esc = MAX_TEX / max(w, h)
            nw, nh = max(1, int(w * esc)), max(1, int(h * esc))
            img.scale(nw, nh)
            try:
                img.pack()
            except Exception:
                pass
            tex.append({"nome": img.name, "de": [w, h], "para": [nw, nh]})
        else:
            tex.append({"nome": img.name, "de": [w, h], "para": [w, h]})
    rep["texturas"] = tex
    rep["texturas_total"] = len(tex)

    # 7) inventario final
    final = []
    total_verts = 0
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        sk = len(o.data.shape_keys.key_blocks) if o.data.shape_keys else 0
        total_verts += len(o.data.vertices)
        final.append({"nome": o.name, "verts": len(o.data.vertices),
                      "shape_keys": sk,
                      "materiais": [m.name for m in o.data.materials if m]})
    final.sort(key=lambda x: x["nome"])
    rep["final"] = final
    rep["total_verts"] = total_verts
    rep["total_objetos"] = len(bpy.data.objects)

    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    rep["blend_face_mb"] = round(os.path.getsize(OUT_BLEND) / 1048576, 2)

    # 8) exportar GLB (so os argumentos que o operador aceitar)
    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {
        "filepath": OUT_GLB,
        "export_format": "GLB",
        "use_selection": False,
        "export_morph": True,
        "export_morph_normal": True,
        "export_morph_animation": False,
        "export_skins": True,
        "export_animations": False,
        "export_apply": False,
        "export_yup": True,
        "export_cameras": False,
        "export_lights": False,
        "export_extras": False,
        "export_image_format": "AUTO",
        "export_materials": "EXPORT",
    }
    kw = {k: v for k, v in kw.items() if k in props or k == "filepath"}
    rep["export_kwargs"] = sorted(kw.keys())
    rep["export_ignorados"] = sorted(set(
        ["export_morph", "export_skins", "export_animations", "export_apply",
         "export_yup", "export_morph_normal", "export_image_format",
         "export_materials", "export_cameras", "export_lights", "export_extras",
         "export_morph_animation", "use_selection"]) - set(kw.keys()))
    op(**kw)

    rep["glb_saida"] = OUT_GLB
    rep["glb_mb"] = round(os.path.getsize(OUT_GLB) / 1048576, 2) if os.path.exists(OUT_GLB) else None
    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
