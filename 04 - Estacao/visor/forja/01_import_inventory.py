import bpy, json, os, traceback

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
GLB = os.path.join(WORK, "raven_v2_original.glb")
OUT_BLEND = os.path.join(WORK, "work_import.blend")
REPORT = os.path.join(WORK, "report_01_import.json")

rep = {"ok": False, "passo": "01_import_inventory"}


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rep["cena_vazia"] = len(bpy.data.objects) == 0

    bpy.ops.import_scene.gltf(filepath=GLB)

    objs = []
    for o in bpy.data.objects:
        d = {"nome": o.name, "tipo": o.type,
             "parent": o.parent.name if o.parent else None}
        if o.type == "MESH":
            me = o.data
            d["verts"] = len(me.vertices)
            d["polys"] = len(me.polygons)
            d["materiais"] = [m.name if m else None for m in me.materials]
            if me.shape_keys:
                kb = me.shape_keys.key_blocks
                d["shape_keys"] = len(kb)
                d["shape_keys_amostra"] = [k.name for k in kb[:8]]
            else:
                d["shape_keys"] = 0
            d["modificadores"] = [m.type for m in o.modifiers]
        if o.type == "ARMATURE":
            d["bones"] = len(o.data.bones)
            d["bones_faciais"] = [
                b.name for b in o.data.bones
                if any(k in b.name.lower() for k in
                       ("head", "neck", "jaw", "eye", "brow", "mouth", "tongue", "face"))
            ]
        objs.append(d)
    rep["objetos"] = objs

    imgs = []
    for i in bpy.data.images:
        imgs.append({
            "nome": i.name,
            "w": i.size[0], "h": i.size[1],
            "packed": bool(i.packed_file),
            "packed_mb": round(i.packed_file.size / 1048576, 3) if i.packed_file else 0,
        })
    imgs.sort(key=lambda x: -x["packed_mb"])
    rep["imagens"] = imgs
    rep["imagens_total_mb"] = round(sum(i["packed_mb"] for i in imgs), 2)
    rep["acoes"] = [a.name for a in bpy.data.actions]
    rep["materiais"] = len(bpy.data.materials)

    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    rep["blend_salvo"] = OUT_BLEND
    rep["blend_mb"] = round(os.path.getsize(OUT_BLEND) / 1048576, 2) if os.path.exists(OUT_BLEND) else None
    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
