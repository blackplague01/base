import bpy, json, os, statistics, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_08_stats.json")

rep = {"ok": False, "passo": "08_stats"}

ALVOS = ["eJCMSmileFullFace_HD_div2", "eJCMSmileOpenFullFace_HD_div2",
         "eJCMAfraid_HD_div2", "eJCMAngry_HD_div2", "eJCMFrown_HD_div2",
         "eJCMShock_HD_div2", "eJCMFlirting_HD_div2", "eJCMSurprise_HD_div2",
         "PHMBrowCompression_HD_div2", "pJCMHeadFwd_25"]


def zerar():
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                kb.value = 0.0
    bpy.context.view_layer.update()


def verts_aval(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    vs = [Vector(v.co) for v in me.vertices]
    ev.to_mesh_clear()
    return vs


def bbox(vs):
    return ([min(v[i] for v in vs) for i in range(3)],
            [max(v[i] for v in vs) for i in range(3)])


def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND)

    alvo = None
    for o in bpy.data.objects:
        if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m]:
            alvo = o
            break
    if alvo is None:
        rep["erro"] = "Face-1.003 nao encontrada"
        return

    # valores com que os morphs vieram importados
    rep["valores_importados"] = {
        kb.name: round(kb.value, 4)
        for kb in alvo.data.shape_keys.key_blocks if kb.value != 0.0
    }

    zerar()
    base = verts_aval(alvo)
    bmin, bmax = bbox(base)
    rep["bbox_basis_m"] = {"min": [round(x, 4) for x in bmin],
                           "max": [round(x, 4) for x in bmax]}
    rep["dimensoes_basis_m"] = [round(bmax[i] - bmin[i], 4) for i in range(3)]

    linhas = []
    for nome in ALVOS:
        zerar()
        existe = False
        for o in bpy.data.objects:
            if o.type == "MESH" and o.data.shape_keys:
                kb = o.data.shape_keys.key_blocks.get(nome)
                if kb:
                    kb.value = 1.0
                    if o is alvo:
                        existe = True
        if not existe:
            continue
        bpy.context.view_layer.update()
        atual = verts_aval(alvo)
        d = sorted((atual[i] - base[i]).length for i in range(len(base)))
        amin, amax = bbox(atual)
        linhas.append({
            "morph": nome,
            "mm_max": round(d[-1] * 1000, 2),
            "mm_p95": round(d[int(len(d) * 0.95)] * 1000, 2),
            "mm_mediana": round(statistics.median(d) * 1000, 2),
            "mm_media": round(statistics.fmean(d) * 1000, 2),
            "n_gt_1mm": sum(1 for x in d if x > 0.001),
            "n_gt_5mm": sum(1 for x in d if x > 0.005),
            "n_gt_20mm": sum(1 for x in d if x > 0.020),
            "dims_m": [round(amax[i] - amin[i], 4) for i in range(3)],
        })
        zerar()

    rep["medidas"] = linhas
    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
