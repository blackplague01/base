import bpy, json, os, math, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_face.blend")
BLEND_OUT = os.path.join(WORK, "work_mandibula.blend")
GLB_OUT = os.path.join(WORK, "raven_face_mandibula.glb")
REPORT = os.path.join(WORK, "report_23_mandibula2.json")
OSSO = "mixamorig:Jaw"
TRANSICAO = 0.010

rep = {"ok": False}


def por_material(nome):
    for o in bpy.data.objects:
        if o.type == "MESH" and nome in [m.name for m in o.data.materials if m]:
            return o
    return None


def aval(o):
    """Posicoes AVALIADAS (com a pele aplicada) — o espaco onde o deform
    acontece e onde o osso vive. A malha crua esta 5,4 cm abaixo: foi o meu
    erro da primeira tentativa."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    vs = [ev.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    return vs


def ss(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3.0 - 2.0 * x)


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    textos = {n: por_material(n) for n in ("Face-1.003", "Lips-1.003", "Mouth-1.003",
                                           "Teeth.003", "Ears-1.003")}
    p = {n: aval(o) for n, o in textos.items() if o}

    z_boca = sum(q.z for q in p["Lips-1.003"]) / len(p["Lips-1.003"])
    z_orelha = sum(q.y for q in p["Ears-1.003"]) / len(p["Ears-1.003"]) if "Ears-1.003" in p else 0.0
    vd = p["Teeth.003"]
    z_med = sorted(q.z for q in vd)[len(vd) // 2]
    abaixo = [q for q in p["Face-1.003"] if q.z < z_boca]
    queixo = min(abaixo, key=lambda q: q.y) if abaixo else min(p["Face-1.003"], key=lambda q: q.z)
    y_queixo, z_queixo = queixo.y, queixo.z
    y_gonion = z_orelha
    z_gonion = z_boca + 0.028

    rep["marcos_avaliados"] = {
        "linha_boca_z": round(z_boca, 4), "orelha_y": round(y_gonion, 4),
        "queixo_yz": [round(y_queixo, 4), round(z_queixo, 4)],
        "gonion_yz": [round(y_gonion, 4), round(z_gonion, 4)],
        "dentes_z": [round(min(q.z for q in vd), 4), round(max(q.z for q in vd), 4)],
        "mediana_dentes_z": round(z_med, 4),
    }

    # 1) osso
    bpy.context.view_layer.objects.active = rig
    rig.hide_set(False)
    rig.select_set(True)
    ctx = dict(active_object=rig, object=rig, selected_objects=[rig], selected_editable_objects=[rig])
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.mode_set(mode="EDIT")
    eb = rig.data.edit_bones
    if OSSO in eb:
        eb.remove(eb[OSSO])
    novo = eb.new(OSSO)
    novo.head = Vector((0.0, y_gonion, z_gonion))
    novo.tail = Vector((0.0, y_queixo, z_queixo))
    novo.roll = 0.0
    novo.use_deform = True
    pai = eb.get("mixamorig:Head")
    if pai:
        novo.parent = pai
        novo.use_connect = False
    with bpy.context.temp_override(**ctx):
        bpy.ops.object.mode_set(mode="OBJECT")
    rep["osso"] = {"head": [round(c, 4) for c in (0.0, y_gonion, z_gonion)],
                   "tail": [round(c, 4) for c in (0.0, y_queixo, z_queixo)],
                   "comprimento_mm": round((Vector((0.0, y_queixo, z_queixo)) -
                                            Vector((0.0, y_gonion, z_gonion))).length * 1000, 1)}

    # 2) pesos (posicoes avaliadas)
    def aplicar(o, regra):
        vg = o.vertex_groups.get(OSSO) or o.vertex_groups.new(name=OSSO)
        n = 0
        soma = 0.0
        for i, v in enumerate(o.data.vertices):
            w = max(0.0, min(1.0, regra(p[mat][i])))
            antigos = [(g.group, g.weight) for g in v.groups]
            vg.add([i], w, "REPLACE")
            for gi, gw in antigos:
                if gi != vg.index:
                    o.vertex_groups[gi].add([i], gw * (1.0 - w), "REPLACE")
            if w > 0.01:
                n += 1
                soma += w
        return {"verts": len(o.data.vertices), "com_peso": n,
                "peso_medio": round(soma / max(1, n), 3)}

    resumo = {}
    mat = "Teeth.003"
    resumo[mat] = aplicar(textos[mat], lambda q: 1.0 if q.z < z_med else 0.0)
    for mat in ("Face-1.003", "Lips-1.003", "Mouth-1.003"):
        resumo[mat] = aplicar(textos[mat], lambda q: ss((z_boca - q.z) / TRANSICAO) *
                              max(0.0, min(1.0, (y_gonion - q.y) / max(y_gonion - y_queixo, 1e-6))))
    rep["pesos"] = resumo
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    rep["blend"] = BLEND_OUT

    # 3) prova: incisivos por INDICE fixo
    vs0 = aval(textos["Teeth.003"])
    abaixo_i = [i for i, q in enumerate(vs0) if q.z < z_med]
    cima_i = [i for i, q in enumerate(vs0) if q.z >= z_med]
    i_baixo = min(abaixo_i, key=lambda i: vs0[i].y)
    i_cima = min(cima_i, key=lambda i: vs0[i].y)
    iq = min((i for i, q in enumerate(p["Face-1.003"]) if q.z < z_boca),
             key=lambda i: p["Face-1.003"][i].y)

    pb = rig.pose.bones.get(OSSO)
    pb.rotation_mode = "XYZ"

    def estado():
        vs = aval(textos["Teeth.003"])
        return (vs[i_cima].z - vs[i_baixo].z) * 1000.0, aval(textos["Face-1.003"])[iq]

    gap0, q0 = estado()
    rep["base"] = {"gap_mm": round(gap0, 2), "queixo_yz": [round(q0.y, 4), round(q0.z, 4)]}
    linhas = []
    for eixo in ("x", "y", "z"):
        for g in (3, 6, 10, -3, -6, -10):
            setattr(pb.rotation_euler, eixo, math.radians(g))
            bpy.context.view_layer.update()
            gap, q = estado()
            linhas.append({"eixo": eixo, "graus": g, "gap_mm": round(gap, 2),
                           "d_gap": round(gap - gap0, 2),
                           "dy": round((q.y - q0.y) * 1000, 2),
                           "dz": round((q.z - q0.z) * 1000, 2)})
            setattr(pb.rotation_euler, eixo, 0.0)
            bpy.context.view_layer.update()
    rep["linhas"] = linhas
    naturais = [l for l in linhas if l["d_gap"] > 1 and l["dz"] < -0.2]
    naturais.sort(key=lambda l: -l["d_gap"])
    rep["naturais"] = naturais[:6]
    # repouso garantido antes de exportar
    for eixo in ("x", "y", "z"):
        setattr(pb.rotation_euler, eixo, 0.0)
    bpy.context.view_layer.update()

    # 4) exportar
    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {k: v for k, v in {"filepath": GLB_OUT, "export_format": "GLB", "use_selection": False,
                            "export_morph": True, "export_morph_normal": True,
                            "export_morph_animation": False, "export_skins": True,
                            "export_animations": False, "export_apply": False,
                            "export_yup": True}.items() if k in props}
    op(**kw)
    rep["glb_mb"] = round(os.path.getsize(GLB_OUT) / 1048576, 2)
    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
