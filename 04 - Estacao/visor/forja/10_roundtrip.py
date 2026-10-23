import bpy, json, os, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
GLB = os.path.join(WORK, "raven_face.glb")
REPORT = os.path.join(WORK, "report_10_roundtrip.json")

rep = {"ok": False, "passo": "10_roundtrip"}


def bbox_mundo(obj):
    pts = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = [min(p[i] for p in pts) for i in range(3)]
    mx = [max(p[i] for p in pts) for i in range(3)]
    return mn, mx


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=GLB)

    objs = []
    gmin = [1e9] * 3
    gmax = [-1e9] * 3
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        mn, mx = bbox_mundo(o)
        for i in range(3):
            gmin[i] = min(gmin[i], mn[i])
            gmax[i] = max(gmax[i], mx[i])
        sk = len(o.data.shape_keys.key_blocks) if o.data.shape_keys else 0
        objs.append({
            "nome": o.name,
            "verts": len(o.data.vertices),
            "shape_keys": sk,
            "dims_m": [round(mx[i] - mn[i], 4) for i in range(3)],
            "escala_objeto": [round(v, 5) for v in o.matrix_world.to_scale()],
            "materiais": [m.name for m in o.data.materials if m],
        })
    objs.sort(key=lambda x: -max(x["dims_m"]))
    rep["malhas"] = objs
    rep["bbox_mundo_min"] = [round(v, 4) for v in gmin]
    rep["bbox_mundo_max"] = [round(v, 4) for v in gmax]
    rep["dims_mundo_m"] = [round(gmax[i] - gmin[i], 4) for i in range(3)]
    rep["total_malhas"] = len(objs)
    rep["total_objetos"] = len(bpy.data.objects)
    rep["armaduras"] = [o.name for o in bpy.data.objects if o.type == "ARMATURE"]
    rep["bones"] = sum(len(o.data.bones) for o in bpy.data.objects if o.type == "ARMATURE")
    rep["imagens"] = [i.name for i in bpy.data.images]
    rep["acoes"] = len(bpy.data.actions)

    # o rosto, isolado
    rosto = None
    for o in bpy.data.objects:
        if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m]:
            rosto = o
            break
    if rosto:
        mn, mx = bbox_mundo(rosto)
        rep["rosto_dims_m"] = [round(mx[i] - mn[i], 4) for i in range(3)]
        rep["rosto_centro_m"] = [round((mx[i] + mn[i]) / 2, 4) for i in range(3)]

    # os morphs funcionam depois do round-trip?
    def valor(nome, v):
        for o in bpy.data.objects:
            if o.type == "MESH" and o.data.shape_keys:
                kb = o.data.shape_keys.key_blocks.get(nome)
                if kb:
                    kb.value = v
        bpy.context.view_layer.update()

    if rosto:
        base = [Vector(c) for c in rosto.bound_box]
        valor("eJCMSmileFullFace_HD_div2", 1.0)
        mn2, mx2 = bbox_mundo(rosto)
        rep["rosto_dims_sorriso_m"] = [round(mx2[i] - mn2[i], 4) for i in range(3)]
        dg = bpy.context.evaluated_depsgraph_get()
        ev = rosto.evaluated_get(dg)
        me = ev.to_mesh()
        vs = [rosto.matrix_world @ Vector(v.co) for v in me.vertices]
        ev.to_mesh_clear()
        mnv = [min(v[i] for v in vs) for i in range(3)]
        mxv = [max(v[i] for v in vs) for i in range(3)]
        rep["rosto_dims_sorriso_avaliado_m"] = [round(mxv[i] - mnv[i], 4) for i in range(3)]
        valor("eJCMSmileFullFace_HD_div2", 0.0)

    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
