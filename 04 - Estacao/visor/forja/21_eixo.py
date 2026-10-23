import bpy, json, os, math, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_21_eixo.json")
OSSO = "mixamorig:Jaw"

rep = {"ok": False, "passo": "21_eixo"}


def por_material(nome):
    for o in bpy.data.objects:
        if o.type == "MESH" and nome in [m.name for m in o.data.materials if m]:
            return o
    return None


def verts_aval(o):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    vs = [ev.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    return vs


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    dentes = por_material("Teeth.003")
    face = por_material("Face-1.003")
    labios = por_material("Lips-1.003")

    # indices fixos: incisivo de cima e de baixo = os mais a frente de cada arcada
    vs0 = verts_aval(dentes)
    vf0 = verts_aval(face)
    rep["diag"] = {
        "dentes_verts": len(vs0),
        "face_verts": len(vf0),
        "dentes_z": [round(min(p.z for p in vs0), 4), round(max(p.z for p in vs0), 4)] if vs0 else None,
        "face_z": [round(min(p.z for p in vf0), 4), round(max(p.z for p in vf0), 4)] if vf0 else None,
    }
    if not vs0 or not vf0:
        raise RuntimeError("malha avaliada vazia: " + json.dumps(rep["diag"]))
    zs = sorted(p.z for p in vs0)
    meio = zs[len(zs) // 2]
    baixos = [i for i, p in enumerate(vs0) if p.z < meio]
    cimas = [i for i, p in enumerate(vs0) if p.z >= meio]
    rep["diag"]["dentes_baixo"] = len(baixos)
    rep["diag"]["dentes_cima"] = len(cimas)
    if not baixos or not cimas:
        raise RuntimeError("arcadas vazias: " + json.dumps(rep["diag"]))
    i_baixo = min(baixos, key=lambda i: vs0[i].y)
    i_cima = min(cimas, key=lambda i: vs0[i].y)
    # queixo: vertice mais a frente da cara abaixo da linha da boca
    abaixo = [i for i, p in enumerate(vf0) if p.z < 1.6253]
    rep["diag"]["face_abaixo_da_boca"] = len(abaixo)
    if not abaixo:
        raise RuntimeError("nenhum vertice da cara abaixo da linha da boca")
    i_queixo = min(abaixo, key=lambda i: vf0[i].y)
    # boca: o par de labios (referencia visual)

    def estado():
        vs = verts_aval(dentes)
        gap = (vs[i_cima].z - vs[i_baixo].z) * 1000.0
        vf = verts_aval(face)
        q = vf[i_queixo]
        return gap, q

    pb = rig.pose.bones.get(OSSO)
    if pb is None:
        raise RuntimeError("osso " + OSSO + " ausente")
    pb.rotation_mode = "XYZ"

    gap0, q0 = estado()
    rep["base"] = {"gap_mm": round(gap0, 2), "queixo": [round(q0.y, 4), round(q0.z, 4)]}

    linhas = []
    for eixo in ("x", "y", "z"):
        for graus in (3, 5, 10, -3, -5, -10):
            setattr(pb.rotation_euler, eixo, math.radians(graus))
            bpy.context.view_layer.update()
            gap, q = estado()
            linhas.append({
                "eixo": eixo, "graus": graus,
                "gap_mm": round(gap, 2), "delta_gap_mm": round(gap - gap0, 2),
                "queixo_dy_mm": round((q.y - q0.y) * 1000, 2),
                "queixo_dz_mm": round((q.z - q0.z) * 1000, 2),
            })
            setattr(pb.rotation_euler, eixo, 0.0)
            bpy.context.view_layer.update()
    rep["linhas"] = linhas

    # maxilar natural = o queixo desce (dz<0) e recua (dy>0) com o gap a abrir
    bons = [l for l in linhas if l["delta_gap_mm"] > 1.0 and l["queixo_dz_mm"] < -0.2]
    bons.sort(key=lambda l: -l["delta_gap_mm"])
    rep["naturais"] = bons[:6]
    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
