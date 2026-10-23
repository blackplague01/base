import bpy, json, os, math, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_12_vistas.json")

rep = {"ok": False, "passo": "12_vistas"}

# Cada vista: nome, angulo em graus (0 = camera a -Y do Blender, que a
# convencao Daz/Genesis diz ser a frente).
VISTAS = [("a000", 0), ("a090", 90), ("a180", 180), ("a270", 270), ("a315", 315)]


def por_material(nome_mat):
    for o in bpy.data.objects:
        if o.type == "MESH" and nome_mat in [m.name for m in o.data.materials if m]:
            return o
    return None


def caixa_mundo(objeto):
    pts = [objeto.matrix_world @ Vector(c) for c in objeto.bound_box]
    return (Vector((min(p[i] for p in pts) for i in range(3))),
            Vector((max(p[i] for p in pts) for i in range(3))))


def limpar_auxiliares():
    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o, do_unlink=True)


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND)

    face = por_material("Face-1.003")
    if face is None:
        raise RuntimeError("Face-1.003 nao encontrada")
    mn, mx = caixa_mundo(face)
    centro = (mn + mx) / 2
    dims = mx - mn
    rep["face_centro_blender"] = [round(c, 5) for c in centro]
    rep["face_dims_blender"] = [round(d, 5) for d in dims]

    # Eixo lateral pelos olhos (duas pupilas, separadas por X)
    pup = por_material("Pupils-1.003")
    eixos = {}
    if pup:
        mat = pup.matrix_world
        vs = [mat @ v.co for v in pup.data.vertices]
        xs = [v.x for v in vs]
        meio = (min(xs) + max(xs)) / 2
        esq = [v for v in vs if v.x < meio]
        dir_ = [v for v in vs if v.x >= meio]
        ce = sum(esq, Vector((0, 0, 0))) / len(esq)
        cd = sum(dir_, Vector((0, 0, 0))) / len(dir_)
        eixos["olho_esq_blender"] = [round(c, 5) for c in ce]
        eixos["olho_dir_blender"] = [round(c, 5) for c in cd]
        eixos["meio_olhos_blender"] = [round(c, 5) for c in (ce + cd) / 2]
        eixos["separacao_olhos_m"] = round((cd - ce).length, 5)
    scl = por_material("Sclera-1.003")
    if pup and scl:
        cp = sum([pup.matrix_world @ v.co for v in pup.data.vertices],
                 Vector((0, 0, 0))) / len(pup.data.vertices)
        cs = sum([scl.matrix_world @ v.co for v in scl.data.vertices],
                 Vector((0, 0, 0))) / len(scl.data.vertices)
        dif = cp - cs
        eixos["pupila_menos_esclerotica_blender"] = [round(c, 5) for c in dif]
        eixos["pupila_menos_esclerotica_m"] = round(dif.length, 5)
    nariz = por_material("Mouth-1.003")
    if nariz:
        cm = sum([nariz.matrix_world @ v.co for v in nariz.data.vertices],
                 Vector((0, 0, 0))) / len(nariz.data.vertices)
        eixos["boca_centro_blender"] = [round(c, 5) for c in cm]
    rep["eixos"] = eixos

    limpar_auxiliares()
    cena = bpy.context.scene
    cena.render.engine = "BLENDER_EEVEE"
    cena.render.resolution_x = 512
    cena.render.resolution_y = 512
    cena.render.film_transparent = False
    cena.view_settings.view_transform = "Standard"

    # Fundo escuro neutro (para a pontuacao por cor ser limpa)
    mundo = cena.world or bpy.data.worlds.new("W")
    cena.world = mundo
    mundo.use_nodes = True
    fundo = mundo.node_tree.nodes.get("Background")
    if fundo:
        fundo.inputs[0].default_value = (0.02, 0.03, 0.05, 1.0)
        fundo.inputs[1].default_value = 1.0

    # Alvo no meio dos olhos (e para lá que a camera olha)
    alvo_pos = Vector(eixos.get("meio_olhos_blender", centro))
    alvo = bpy.data.objects.new("alvo", None)
    cena.collection.objects.link(alvo)
    alvo.location = alvo_pos

    # Tres pontos de luz, fixos no mundo (a cara roda, a luz nao):
    # a vista que mostrar a cara iluminada e a frente.
    for nome, pos, energia in [
        ("luz_chave", alvo_pos + Vector((0.35, -0.55, 0.35)), 300),
        ("luz_preench", alvo_pos + Vector((-0.5, -0.3, 0.0)), 120),
        ("luz_contra", alvo_pos + Vector((0.0, 0.6, 0.25)), 180),
    ]:
        lamp = bpy.data.lights.new(nome, "POINT")
        lamp.energy = energia
        lamp.shadow_soft_size = 0.15
        obj = bpy.data.objects.new(nome, lamp)
        obj.location = pos
        cena.collection.objects.link(obj)

    cam_dados = bpy.data.cameras.new("cam")
    cam_dados.lens = 85.0
    cam = bpy.data.objects.new("cam", cam_dados)
    cena.collection.objects.link(cam)
    cena.camera = cam
    tr = cam.constraints.new("TRACK_TO")
    tr.target = alvo
    tr.track_axis = "TRACK_NEGATIVE_Z"
    tr.up_axis = "UP_Y"

    d = 0.62
    imagens = []
    for nome, ang in VISTAS:
        a = math.radians(ang)
        # orbita no plano XY; ang=0 -> camera a -Y (frente pela convencao Daz)
        cam.location = alvo_pos + Vector((math.sin(a) * d, -math.cos(a) * d, 0.0))
        bpy.context.view_layer.update()
        caminho = os.path.join(WORK, f"vista_{nome}.png")
        cena.render.filepath = caminho
        bpy.ops.render.render(write_still=True)
        imagens.append(caminho)

    rep["imagens"] = imagens
    rep["distancia_camera_m"] = d
    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
