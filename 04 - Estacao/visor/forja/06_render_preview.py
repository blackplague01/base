import bpy, json, os, math, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_06_render.json")

rep = {"ok": False, "passo": "06_render"}


def setup_render():
    sc = bpy.context.scene
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "BLENDER_WORKBENCH"):
        try:
            sc.render.engine = eng
            rep["engine"] = eng
            break
        except Exception:
            continue
    sc.render.resolution_x = 640
    sc.render.resolution_y = 640
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    try:
        sc.eevee.taa_render_samples = 16
    except Exception:
        pass
    # fundo cinza escuro
    w = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.05, 0.05, 0.07, 1)
        bg.inputs[1].default_value = 1.0


def add_lights(centro, tam):
    def luz(nome, tipo, loc, energia, tamanho=None):
        d = bpy.data.lights.new(nome, tipo)
        d.energy = energia
        if tamanho and hasattr(d, "size"):
            d.size = tamanho
        o = bpy.data.objects.new(nome, d)
        o.location = loc
        bpy.context.collection.objects.link(o)
        direcao = Vector(centro) - Vector(loc)
        o.rotation_euler = direcao.to_track_quat("-Z", "Y").to_euler()
        return o

    d = tam * 3.0
    luz("Key", "AREA", (centro[0] + d * 0.6, centro[1] - d, centro[2] + d * 0.5), 400, tam)
    luz("Fill", "AREA", (centro[0] - d * 0.9, centro[1] - d * 0.7, centro[2]), 150, tam)
    luz("Rim", "AREA", (centro[0], centro[1] + d * 1.1, centro[2] + d * 0.6), 250, tam)


def camera_para(centro, tam, ang=0.0, elev=0.15):
    """ang: 0 = frente (-Y). elev: subida relativa."""
    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 50
    cam = bpy.data.objects.new("Cam", cam_d)
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam
    dist = tam * 2.6
    x = centro[0] + math.sin(ang) * dist
    y = centro[1] - math.cos(ang) * dist
    z = centro[2] + dist * elev
    cam.location = (x, y, z)
    direcao = Vector(centro) - Vector(cam.location)
    cam.rotation_euler = direcao.to_track_quat("-Z", "Y").to_euler()
    return cam


def aplicar_morphs(nomes_valores):
    for o in bpy.data.objects:
        if o.type != "MESH" or not o.data.shape_keys:
            continue
        for nome, val in nomes_valores.items():
            kb = o.data.shape_keys.key_blocks.get(nome)
            if kb:
                kb.value = val
    bpy.context.view_layer.update()


def limpar_morphs():
    for o in bpy.data.objects:
        if o.type == "MESH" and o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks:
                if kb.name != "Basis":
                    kb.value = 0.0
    bpy.context.view_layer.update()


def render(nome):
    caminho = os.path.join(WORK, f"preview_{nome}.png")
    bpy.context.scene.render.filepath = caminho
    bpy.ops.render.render(write_still=True)
    return caminho


def main():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    setup_render()

    alvo = None
    for o in bpy.data.objects:
        if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m]:
            alvo = o
            break
    if alvo is None:
        rep["erro"] = "parte Face-1.003 nao encontrada"
        return

    # centro e tamanho do rosto em espaco de mundo
    pts = [alvo.matrix_world @ Vector(c) for c in alvo.bound_box]
    minv = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    maxv = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    centro = (minv + maxv) / 2
    tam = max(maxv.x - minv.x, maxv.y - minv.y, maxv.z - minv.z)
    rep["rosto_bbox"] = {"min": list(minv), "max": list(maxv),
                         "centro": list(centro), "tamanho": tam}

    add_lights(centro, tam)
    cam = camera_para(centro, tam)

    rep["imagens"] = []
    rep["imagens"].append(render("01_neutro"))

    aplicar_morphs({"eJCMSmileOpenFullFace_HD_div2": 1.0,
                    "ePHMCheekCreaseL": 1.0, "ePHMCheekCreaseR": 1.0})
    rep["imagens"].append(render("02_sorriso"))
    limpar_morphs()

    aplicar_morphs({"eJCMAfraid_HD_div2": 1.0})
    rep["imagens"].append(render("03_medo"))
    limpar_morphs()

    aplicar_morphs({"eJCMAngry_HD_div2": 1.0, "PHMBrowCompression_HD_div2": 1.0})
    rep["imagens"].append(render("04_raiva"))
    limpar_morphs()

    # vista de 3/4
    bpy.data.objects.remove(cam, do_unlink=True)
    cam2 = camera_para(centro, tam, ang=math.radians(35), elev=0.10)
    rep["imagens"].append(render("05_tres_quartos"))

    rep["ok"] = True


try:
    main()
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
