import bpy, json, os, math, traceback
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND = os.path.join(WORK, "work_face.blend")
REPORT = os.path.join(WORK, "report_13_retratos.json")

# A mesma paleta do rosto3d.js: o retrato tem de mostrar o que o visor mostra.
PALETA = {
    "Face-1.003": (0xd9 / 255, 0xb3 / 255, 0x9a / 255, 0.62),
    "Torso-1.003": (0xd9 / 255, 0xb3 / 255, 0x9a / 255, 0.66),
    "Ears-1.003": (0xd9 / 255, 0xb3 / 255, 0x9a / 255, 0.62),
    "EyeSocket-1.003": (0xd2 / 255, 0xab / 255, 0x93 / 255, 0.70),
    "Lips-1.003": (0x8e / 255, 0x3d / 255, 0x48 / 255, 0.42),
    "Mouth-1.003": (0x2a / 255, 0x14 / 255, 0x18 / 255, 0.85),
    "Teeth.003": (0xf2 / 255, 0xee / 255, 0xe6 / 255, 0.30),
    "Irises-1.003": (0x3f / 255, 0x3a / 255, 0x4d / 255, 0.25),
    "Pupils-1.003": (0x0b / 255, 0x0b / 255, 0x0e / 255, 0.20),
    "Sclera-1.003": (0xec / 255, 0xe7 / 255, 0xe3 / 255, 0.35),
}

M = {
    "sorriso": "eJCMSmileFullFace_HD_div2",
    "sorrisoAbre": "eJCMSmileOpenFullFace_HD_div2",
    "medo": "eJCMAfraid_HD_div2",
    "raiva": "eJCMAngry_HD_div2",
    "sobComp": "PHMBrowCompression_HD_div2",
    "bochechaL": "ePHMCheekCreaseL",
    "bochechaR": "ePHMCheekCreaseR",
    "covinhaL": "PHMCheeksDimpleCreaseL_HD_div2",
    "covinhaR": "PHMCheeksDimpleCreaseR_HD_div2",
}

# Cada retrato: nome, morphs (como no rosto3d.js), graus de viragem
RETRATOS = [
    ("01_neutro", {}, 0),
    ("02_alegria", {M["sorrisoAbre"]: 0.70, M["sorriso"]: 0.35, M["bochechaL"]: 0.45,
                    M["bochechaR"]: 0.45, M["covinhaL"]: 0.30, M["covinhaR"]: 0.30}, 0),
    ("03_medo", {M["medo"]: 0.85, "eJCMShock_HD_div2": 0.35, M["sobComp"]: 0.20}, 0),
    ("04_raiva", {M["raiva"]: 0.85, M["sobComp"]: 0.65}, 0),
    ("05_tres_quartos", {M["sorriso"]: 0.30, "eJCMFlirting_HD_div2": 0.35}, 35),
]

rep = {"ok": False, "passo": "13_retratos"}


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


def centro_olhos():
    alvo = []
    for o in bpy.data.objects:
        if o.type == "MESH" and "Pupils-1.003" in [m.name for m in o.data.materials if m]:
            alvo.append(o)
    if not alvo:
        return None
    o = alvo[0]
    return sum((o.matrix_world @ v.co for v in o.data.vertices), Vector((0, 0, 0))) / len(o.data.vertices)


try:
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    cena = bpy.context.scene

    # paleta do visor
    for m in bpy.data.materials:
        if m.name in PALETA and m.use_nodes:
            r, g, b, rug = PALETA[m.name]
            bsdf = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
                bsdf.inputs["Roughness"].default_value = rug
                bsdf.inputs["Metallic"].default_value = 0.0

    cena.render.engine = "BLENDER_EEVEE"
    cena.render.image_settings.media_type = "IMAGE"
    cena.render.image_settings.file_format = "PNG"
    cena.render.resolution_x = 560
    cena.render.resolution_y = 560
    cena.view_settings.view_transform = "Standard"
    cena.render.film_transparent = False

    for o in list(bpy.data.objects):
        if o.type in ("CAMERA", "LIGHT"):
            bpy.data.objects.remove(o, do_unlink=True)

    if not cena.world:
        cena.world = bpy.data.worlds.new("W")
    cena.world.use_nodes = True
    fundo = cena.world.node_tree.nodes.get("Background")
    fundo.inputs[0].default_value = (0.02, 0.025, 0.035, 1.0)
    fundo.inputs[1].default_value = 0.35

    # Os olhos: centro e frente (a cara olha para -Y no Blender, medido)
    olhos = centro_olhos()
    frente = Vector((0, -1, 0))
    direita = Vector((1, 0, 0))
    cima = Vector((0, 0, 1))
    rep["olhos"] = [round(c, 4) for c in olhos]

    # alvo do retrato: um pouco acima dos olhos, entre olhos e centro da cara
    alvo = Vector((olhos.x, olhos.y, olhos.z + 0.028))
    d = 0.58

    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = 85.0
    cam = bpy.data.objects.new("cam", cam_d)
    cena.collection.objects.link(cam)
    cena.camera = cam
    vazio = bpy.data.objects.new("alvo", None)
    cena.collection.objects.link(vazio)
    vazio.location = alvo
    tr = cam.constraints.new("TRACK_TO")
    tr.target = vazio
    tr.track_axis = "TRACK_NEGATIVE_Z"
    tr.up_axis = "UP_Y"

    # tres pontos, curtos (a cara mede 20 cm: as luzes ficam a ~70 cm)
    def luz(nome, off, energia, cor):
        L = bpy.data.lights.new(nome, "POINT")
        L.energy = energia
        L.color = cor
        L.shadow_soft_size = 0.12
        ob = bpy.data.objects.new(nome, L)
        ob.location = alvo + off
        cena.collection.objects.link(ob)
    luz("chave", direita * -0.32 + frente * 0.42 + cima * 0.34, 9.0, (1.0, 0.95, 0.88))
    luz("preench", direita * 0.42 + frente * 0.30 + cima * 0.02, 3.2, (0.72, 0.80, 1.0))
    luz("contra", direita * 0.16 + frente * -0.40 + cima * 0.30, 5.5, (0.72, 0.80, 1.0))

    imagens = []
    for nome, pesos, graus in RETRATOS:
        aplicar(pesos)
        a = math.radians(graus)
        desloc = (frente * math.cos(a) + direita * math.sin(a)).normalized()
        cam.location = alvo + desloc * d
        bpy.context.view_layer.update()
        caminho = os.path.join(WORK, f"retrato_{nome}.png")
        cena.render.filepath = caminho
        bpy.ops.render.render(write_still=True)
        imagens.append(caminho)
    zerar()
    rep["imagens"] = imagens
    rep["ok"] = True
except Exception as e:
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=1)
print("REPORT_WRITTEN", REPORT)
