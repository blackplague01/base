import bpy, json, os, math, traceback
from mathutils import Vector, Quaternion

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_face.blend")
BLEND_OUT = os.path.join(WORK, "work_mandibula.blend")
GLB_OUT = os.path.join(WORK, "raven_face_mandibula.glb")
REPORT = os.path.join(WORK, "report_20_mandibula.json")

OSSO = "mixamorig:Jaw"
LINHA_Z = None       # nivel da linha da boca (calculado)
TRANSICAO = 0.010    # 1 cm de transicao entre "maxilar" e "cabeca"

rep = {"ok": False, "passo": "20_mandibula"}


def malha(nome_mat):
    for o in bpy.data.objects:
        if o.type == "MESH" and nome_mat in [m.name for m in o.data.materials if m]:
            return o
    return None


def mundo(o, vs=None):
    return [o.matrix_world @ v.co for v in (vs if vs is not None else o.data.vertices)]


def smoothstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3.0 - 2.0 * x)


def peso_maxilar(p, z_linha, y_gonion, y_queixo):
    acima = smoothstep((z_linha - p.z) / TRANSICAO)
    frente = max(0.0, min(1.0, (y_gonion - p.y) / max(y_gonion - y_queixo, 1e-6)))
    return acima * frente


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    cena = bpy.context.scene
    rig = (bpy.data.objects.get("rig") or bpy.data.objects.get("Armature")
           or next((o for o in bpy.data.objects if o.type == "ARMATURE"), None))
    if rig is None:
        raise RuntimeError("armadura nao encontrada")
    rep["armadura"] = rig.name
    rep["bones_antes"] = len(rig.data.bones)

    m_face, m_labios, m_boca, m_dentes = (malha("Face-1.003"), malha("Lips-1.003"),
                                          malha("Mouth-1.003"), malha("Teeth.003"))
    m_orelhas = malha("Ears-1.003")
    if not all([m_face, m_labios, m_boca, m_dentes]):
        raise RuntimeError("faltam malhas")

    vf, vl, vb, vd = (mundo(m_face), mundo(m_labios), mundo(m_boca), mundo(m_dentes))
    vo = mundo(m_orelhas) if m_orelhas else []

    # --- marcos anatomicos (medidos, nao inventados) ---
    z_linha = sum(p.z for p in vl) / len(vl)          # linha da boca
    z_med_dentes = sorted(p.z for p in vd)[len(vd) // 2]   # separa arcada de cima/baixo
    y_gonion = sum(p.y for p in vo) / len(vo) if vo else -0.005   # profundidade da orelha
    # queixo: o vertice MAIS A FRENTE da regiao abaixo da boca (o mais baixo
    # seria o pescoco — o primeiro erro deste script)
    abaixo = [p for p in vf if p.z < z_linha]
    p_queixo = min(abaixo, key=lambda p: p.y) if abaixo else min(vf, key=lambda p: p.z)
    z_queixo = p_queixo.z
    y_queixo = p_queixo.y

    z_gonion = z_linha + 0.028     # articulacao ~2,8 cm acima da linha da boca

    rep["marcos"] = {
        "linha_boca_z": round(z_linha, 4),
        "mediana_dentes_z": round(z_med_dentes, 4),
        "orelha_y": round(y_gonion, 4),
        "queixo": [round(y_queixo, 4), round(z_queixo, 4)],
        "gonion": [round(y_gonion, 4), round(z_gonion, 4)],
        "abertura_base_mm": round((sum(p.z for p in vd if p.z >= z_med_dentes) / max(1, len([p for p in vd if p.z >= z_med_dentes]))
                                   - sum(p.z for p in vd if p.z < z_med_dentes) / max(1, len([p for p in vd if p.z < z_med_dentes]))) * 1000, 2),
    }

    # --- 1) criar o osso ---
    # Em background nao ha janela: o mode_set exige contexto de objecto, e o
    # `temp_override` e a forma certa de o dar.
    bpy.context.view_layer.objects.active = rig
    rig.hide_set(False)
    rig.select_set(True)
    contexto = dict(active_object=rig, object=rig,
                    selected_objects=[rig], selected_editable_objects=[rig])
    with bpy.context.temp_override(**contexto):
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
    with bpy.context.temp_override(**contexto):
        bpy.ops.object.mode_set(mode="OBJECT")
    rep["osso"] = {"head": [round(c, 4) for c in (0.0, y_gonion, z_gonion)],
                   "tail": [round(c, 4) for c in (0.0, y_queixo, z_queixo)],
                   "pai": "mixamorig:Head",
                   "comprimento_mm": round((Vector((0.0, y_queixo, z_queixo)) - Vector((0.0, y_gonion, z_gonion))).length * 1000, 1)}

    # --- 2) pesos ---
    resumo = {}
    # dentes: corte duro (sao rigidos; a mascara de frente ia atrasar a arcada)
    vg = m_dentes.vertex_groups.get(OSSO) or m_dentes.vertex_groups.new(name=OSSO)
    n_dent = 0
    for i, v in enumerate(m_dentes.data.vertices):
        w = 1.0 if (m_dentes.matrix_world @ v.co).z < z_med_dentes else 0.0
        antigos = [(g.group, g.weight) for g in v.groups]
        vg.add([i], w, "REPLACE")
        for gi, gw in antigos:
            if gi != vg.index:
                m_dentes.vertex_groups[gi].add([i], gw * (1.0 - w), "REPLACE")
        if w > 0:
            n_dent += 1
    resumo["Teeth.003"] = {"verts": len(m_dentes.data.vertices), "com_peso": n_dent}

    # cara, labios, boca: rampa suave + mascara de frente
    for nome, o in (("Face-1.003", m_face), ("Lips-1.003", m_labios), ("Mouth-1.003", m_boca)):
        vg = o.vertex_groups.get(OSSO) or o.vertex_groups.new(name=OSSO)
        n_pos = 0
        soma = 0.0
        for i, v in enumerate(o.data.vertices):
            p = o.matrix_world @ v.co
            w = peso_maxilar(p, z_linha, y_gonion, y_queixo)
            antigos = [(g.group, g.weight) for g in v.groups]
            vg.add([i], w, "REPLACE")
            for gi, gw in antigos:
                if gi != vg.index:
                    o.vertex_groups[gi].add([i], gw * (1.0 - w), "REPLACE")
            if w > 0.01:
                n_pos += 1
                soma += w
        resumo[nome] = {"verts": len(o.data.vertices), "com_peso": n_pos,
                        "peso_medio": round(soma / max(1, n_pos), 3)}
    rep["pesos"] = resumo

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    rep["blend_salvo"] = BLEND_OUT

    # --- 3) PROVA: rodar o osso e medir a abertura dos dentes ---
    def abertura():
        dg = bpy.context.evaluated_depsgraph_get()
        ev = m_dentes.evaluated_get(dg)
        me = ev.to_mesh()
        vs = [ev.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
        zs = sorted(p.z for p in vs)
        meio = zs[len(zs) // 2]
        cima = [p.z for p in vs if p.z >= meio]
        baixo = [p.z for p in vs if p.z < meio]
        return (sum(cima) / len(cima) - sum(baixo) / len(baixo)) * 1000.0

    pb = rig.pose.bones.get(OSSO)
    pb.rotation_mode = "XYZ"
    base = abertura()
    ensaios = {}
    for eixo in ("x", "y", "z"):
        for graus in (10, -10):
            setattr(pb.rotation_euler, eixo, math.radians(graus))
            bpy.context.view_layer.update()
            ensaios[f"{eixo}{graus:+d}"] = round(abertura() - base, 2)
            setattr(pb.rotation_euler, eixo, 0.0)
            bpy.context.view_layer.update()
    rep["teste_rotacao"] = {"abertura_base_mm": round(base, 2), "delta_mm_por_eixo": ensaios}

    melhor = max(ensaios.items(), key=lambda kv: abs(kv[1]))
    rep["melhor_eixo"] = melhor[0]
    rep["melhor_delta_mm"] = melhor[1]
    # deixa a boca aberta no ficheiro exportado? nao: repouso
    setattr(pb.rotation_euler, melhor[0][0], 0.0)
    bpy.context.view_layer.update()

    # --- 4) exportar ---
    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {k: v for k, v in {
        "filepath": GLB_OUT, "export_format": "GLB", "use_selection": False,
        "export_morph": True, "export_morph_normal": True, "export_morph_animation": False,
        "export_skins": True, "export_animations": False, "export_apply": False, "export_yup": True,
    }.items() if k in props}
    op(**kw)
    rep["glb"] = GLB_OUT
    rep["glb_mb"] = round(os.path.getsize(GLB_OUT) / 1048576, 2)
    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
