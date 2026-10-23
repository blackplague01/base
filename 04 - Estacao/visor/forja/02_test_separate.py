import bpy, json, os, traceback

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_import.blend")
REPORT = os.path.join(WORK, "report_02_separate_test.json")

rep = {"ok": False, "passo": "02_separate_test"}


def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    body = bpy.data.objects.get("Genesis 8 Female Mesh")
    if body is None:
        rep["erro"] = "objeto corpo nao encontrado"
        return
    me = body.data
    rep["antes"] = {
        "nome": body.name,
        "verts": len(me.vertices),
        "materiais": [m.name if m else None for m in me.materials],
        "shape_keys": len(me.shape_keys.key_blocks) if me.shape_keys else 0,
    }

    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")

    novos = []
    for o in bpy.data.objects:
        if o.type == "MESH" and (o.name == body.name or o.name.startswith(body.name)):
            sk = len(o.data.shape_keys.key_blocks) if o.data.shape_keys else 0
            novos.append({
                "nome": o.name,
                "verts": len(o.data.vertices),
                "materiais": [m.name if m else None for m in o.data.materials],
                "shape_keys": sk,
            })
    novos.sort(key=lambda x: x["nome"])
    rep["apos_separar"] = novos
    rep["total_objetos_novos"] = len(novos)
    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
