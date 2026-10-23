import bpy, json, os, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_17_boca.json")

rep = {"ok": False, "passo": "17_boca"}

M = {
    "sorriso": "eJCMSmileFullFace_HD_div2",
    "sorrisoAbre": "eJCMSmileOpenFullFace_HD_div2",
    "medo": "eJCMAfraid_HD_div2",
    "raiva": "eJCMAngry_HD_div2",
    "sobralho": "eJCMFrown_HD_div2",
    "choque": "eJCMShock_HD_div2",
    "flerte": "eJCMFlirting_HD_div2",
    "surpresa": "eJCMSurprise_HD_div2",
    "sobComp": "PHMBrowCompression_HD_div2",
    "bochechaL": "ePHMCheekCreaseL",
    "bochechaR": "ePHMCheekCreaseR",
    "covinhaL": "PHMCheeksDimpleCreaseL_HD_div2",
    "covinhaR": "PHMCheeksDimpleCreaseR_HD_div2",
}

# O que testar: cada morph sozinho + os estados reais do visor
TESTES = [("(base)", {})]
for chave, nome in M.items():
    TESTES.append(("morph:" + chave, {nome: 1.0}))
TESTES += [
    ("estado:Foco", {M["sobComp"]: 0.06}),
    ("estado:Alegria", {M["sorrisoAbre"]: 0.70, M["sorriso"]: 0.35, M["bochechaL"]: 0.45,
                        M["bochechaR"]: 0.45, M["covinhaL"]: 0.30, M["covinhaR"]: 0.30}),
    ("estado:Divertida", {M["sorrisoAbre"]: 0.85, M["bochechaL"]: 0.55, M["bochechaR"]: 0.55}),
    ("estado:Surpresa", {M["surpresa"]: 0.85, M["choque"]: 0.25}),
    ("estado:Medo", {M["medo"]: 0.85, M["choque"]: 0.35}),
    ("estado:Dor", {M["choque"]: 0.45, M["sobComp"]: 0.80}),
    ("estado:Afeto", {M["flerte"]: 0.70, M["sorriso"]: 0.30}),
]


def zerar():
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                kb.value = 0.0
    bpy.context.view_layer.update()


def aplicar(pesos):
    zerar()
    for nome, v in pesos.items():
        for o in bpy.data.objects:
            if o.type == "MESH" and o.data.shape_keys:
                kb = o.data.shape_keys.key_blocks.get(nome)
                if kb:
                    kb.value = v
    bpy.context.view_layer.update()


def malha(nome_mat):
    for o in bpy.data.objects:
        if o.type == "MESH" and nome_mat in [m.name for m in o.data.materials if m]:
            return o
    return None


def verts_aval(o):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    vs = [ev.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    return vs


def abertura_dentes():
    """Distancia vertical entre a arcada de cima e a de baixo, em mm.
    E o maxilar a abrir, medido na anatomia."""
    o = malha("Teeth.003")
    if not o:
        return None
    vs = verts_aval(o)
    zs = sorted(v.z for v in vs)
    meio = zs[len(zs) // 2]
    cima = [v for v in vs if v.z >= meio]
    baixo = [v for v in vs if v.z < meio]
    if not cima or not baixo:
        return None
    zc = sum(v.z for v in cima) / len(cima)
    zb = sum(v.z for v in baixo) / len(baixo)
    return (zc - zb) * 1000.0


def abertura_labios():
    """Folga entre o bordo interno do labio de cima e o de baixo, em mm."""
    o = malha("Lips-1.003")
    if not o:
        return None
    vs = verts_aval(o)
    zs = sorted(v.z for v in vs)
    meio = zs[len(zs) // 2]
    cima = [v.z for v in vs if v.z >= meio]
    baixo = [v.z for v in vs if v.z < meio]
    if not cima or not baixo:
        return None
    return (min(cima) - max(baixo)) * 1000.0


def altura_boca():
    o = malha("Mouth-1.003")
    if not o:
        return None
    vs = verts_aval(o)
    zs = [v.z for v in vs]
    return (max(zs) - min(zs)) * 1000.0


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    linhas = []
    base_d = base_l = base_a = None
    for nome, pesos in TESTES:
        aplicar(pesos)
        d, l, a = abertura_dentes(), abertura_labios(), altura_boca()
        if nome == "(base)":
            base_d, base_l, base_a = d, l, a
        linhas.append({
            "teste": nome,
            "dentes_mm": round(d, 2) if d is not None else None,
            "delta_dentes_mm": round(d - base_d, 2) if (d is not None and base_d is not None) else None,
            "labios_mm": round(l, 2) if l is not None else None,
            "delta_labios_mm": round(l - base_l, 2) if (l is not None and base_l is not None) else None,
            "boca_altura_mm": round(a, 2) if a is not None else None,
        })
    zerar()
    rep["linhas"] = linhas
    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
