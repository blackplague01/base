import bpy, json, os, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_07_measure.json")

rep = {"ok": False, "passo": "07_measure"}

# morphs que importam medir
ALVOS = [
    "eJCMSmileFullFace_HD_div2", "eJCMSmileOpenFullFace_HD_div2",
    "eJCMAfraid_HD_div2", "eJCMAngry_HD_div2", "eJCMFrown_HD_div2",
    "eJCMShock_HD_div2", "eJCMFlirting_HD_div2", "eJCMSurprise_HD_div2",
    "PHMBrowCompression_HD_div2", "PHMNoseCompression_HD_div2",
    "ePHMCheekCreaseL", "ePHMCheekCreaseR",
    "pJCMHeadFwd_25", "pJCMNeckTwist_22_L",
]


def zerar():
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                kb.value = 0.0
    bpy.context.view_layer.update()


def verts_avaliados(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    vs = [Vector(v.co) for v in me.vertices]
    ev.to_mesh_clear()
    return vs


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

    zerar()
    base = verts_avaliados(alvo)
    rep["verts_face"] = len(base)

    medidas = []
    for nome in ALVOS:
        zerar()
        tocou = False
        for o in bpy.data.objects:
            if o.type == "MESH" and o.data.shape_keys:
                kb = o.data.shape_keys.key_blocks.get(nome)
                if kb:
                    kb.value = 1.0
                    if o is alvo:
                        tocou = True
        if not tocou:
            medidas.append({"morph": nome, "erro": "nao existe na face"})
            continue
        bpy.context.view_layer.update()
        atual = verts_avaliados(alvo)
        deltas = [(atual[i] - base[i]).length for i in range(len(base))]
        mx = max(deltas)
        n_movidos = sum(1 for d in deltas if d > 1e-5)
        idx = deltas.index(mx)
        v = atual[idx] - base[idx]
        medidas.append({
            "morph": nome,
            "max_mm": round(mx * 1000, 3),
            "verts_movidos": n_movidos,
            "pct_verts": round(100.0 * n_movidos / len(base), 1),
            "delta_xyz_mm": [round(c * 1000, 2) for c in v],
        })
        zerar()

    medidas.sort(key=lambda x: -x.get("max_mm", 0))
    rep["medidas"] = medidas
    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
