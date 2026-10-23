import bpy, json, os, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_11_eixos.json")

rep = {"ok": False, "passo": "11_eixos"}

INTERESSA = ["Face-1.003", "Pupils-1.003", "Sclera-1.003", "Irises-1.003",
             "Cornea-1.003", "EyeMoisture-2.003", "Ears-1.003", "Lips-1.003",
             "EyeSocket-1.003"]


def por_material(nome_mat):
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        if nome_mat in [m.name for m in o.data.materials if m]:
            return o
    return None


def centro_mundo(objeto):
    pts = [objeto.matrix_world @ Vector(c) for c in objeto.bound_box]
    mn = Vector((min(p[i] for p in pts) for i in range(3)))
    mx = Vector((max(p[i] for p in pts) for i in range(3)))
    return (mn + mx) / 2, mn, mx


def centro_vertices(objeto):
    """Centro pela media dos vertices (o bound_box mente com geometria oca)."""
    mat = objeto.matrix_world
    vs = [mat @ v.co for v in objeto.data.vertices]
    return sum(vs, Vector((0, 0, 0))) / len(vs)


def em_three(v):
    """Blender (X,Y,Z) -> three.js (X, Z, -Y)  [glTF: Blender Z -> Y_up]"""
    return [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]


def para_three(v):
    return Vector((v.x, v.z, -v.y))


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND)

    centros = {}
    for nome in INTERESSA:
        o = por_material(nome)
        if not o:
            continue
        cb, mn, mx = centro_mundo(o)
        centros[nome] = {
            "obj": o.name,
            "centro_bbox_blender": [round(c, 5) for c in cb],
            "centro_bbox_three": em_three(cb),
            "centro_media_blender": [round(c, 5) for c in centro_vertices(o)],
            "centro_media_three": em_three(centro_vertices(o)),
            "dims_blender": [round(mx[i] - mn[i], 5) for i in range(3)],
        }
    rep["centros"] = centros

    pup = por_material("Pupils-1.003")
    scl = por_material("Sclera-1.003")

    # Olhos separados por X: o centro de cada pupila.
    if pup:
        mat = pup.matrix_world
        vs = [mat @ v.co for v in pup.data.vertices]
        xs = [v.x for v in vs]
        meio = (min(xs) + max(xs)) / 2
        esq = [v for v in vs if v.x < meio]
        dir_ = [v for v in vs if v.x >= meio]
        if esq and dir_:
            ce = sum(esq, Vector((0, 0, 0))) / len(esq)
            cd = sum(dir_, Vector((0, 0, 0))) / len(dir_)
            lat = (cd - ce).normalized()
            rep["olho_esq_three"] = em_three(ce)
            rep["olho_dir_three"] = em_three(cd)
            rep["lateral_three"] = [round(x, 5) for x in para_three(lat)]
            rep["eixo_y_three"] = [0.0, 1.0, 0.0]

            # pergunta: a pupila esta a frente da esclerotica?
            if scl:
                dif = centro_vertices(pup) - centro_vertices(scl)
                rep["pupila_menos_esclerotica_three"] = [round(x, 5) for x in para_three(dif)]
                rep["pupila_menos_esclerotica_norm"] = round(dif.length, 5)
                d3 = para_three(dif).normalized()
                rep["frente_por_olho_three"] = [round(x, 4) for x in d3]
                rep["frente_por_olho_dot_+Z"] = round(d3.z, 3)

    # O nariz: o vertice da cara mais saliente. Se a figura olha para -Y
    # (convencao Daz/Genesis), o nariz e o extremo de -Y.
    face = por_material("Face-1.003")
    if face:
        mat = face.matrix_world
        vs = [mat @ v.co for v in face.data.vertices]
        ymin = min(vs, key=lambda v: v.y)
        ymax = max(vs, key=lambda v: v.y)
        rep["vertice_mais_-Y_blender"] = [round(c, 5) for c in ymin]
        rep["vertice_mais_+Y_blender"] = [round(c, 5) for c in ymax]

    # Testar cada eixo candidato: quanto do volume da cara esta a frente do
    # plano que passa pelo centro? O lado da cara e mais ACHATADO a frente
    # (o nariz sai) e mais redondo atras. Medimos os extremos.
    if face:
        cb, mn, mx = centro_mundo(face)
        rep["face_min_blender"] = [round(c, 5) for c in mn]
        rep["face_max_blender"] = [round(c, 5) for c in mx]
        rep["face_dist_-Y"] = round(cb.y - mn.y, 5)
        rep["face_dist_+Y"] = round(mx.y - cb.y, 5)

    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
