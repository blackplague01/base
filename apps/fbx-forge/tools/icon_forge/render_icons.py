# -*- coding: utf-8 -*-
"""
ICON FORGE · render de coletaveis para PNG de inventario (100% background)
-------------------------------------------------------------------------
Le uma pasta de .glb, assa cada um num PNG RGBA com camera ortografica 3/4,
fundo transparente e enquadramento normalizado (cada peca preenche a mesma
area do quadro), e grava um icons_manifest.json ao lado.

Uso:
  blender --background --python render_icons.py -- --pasta "<dir glb>" [opcoes]

Opcoes:
  --out <dir>        pasta de saida (default: <pasta>/icons)
  --size 512         lado do PNG em px
  --samples 48       amostras do Cycles (CPU)
  --padding 0.08     folga em volta da peca (fracao do maior lado)
  --azim 45          azimute da camera (graus)
  --elev 28          elevacao da camera (graus)
  --only a,b,c       so estes nomes (sem extensao)
  --shadow           liga sombra de contacto (shadow catcher)
  --force            re-renderiza mesmo que o PNG ja exista

Sem interface, sem janela: corre e devolve um relatorio JSON no stdout.
"""

import bpy
import sys
import os
import json
import math
import argparse
from mathutils import Vector

MARCA = "[ICON_FORGE]"


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    p = argparse.ArgumentParser(prog="icon_forge")
    p.add_argument("--pasta", required=True)
    p.add_argument("--out", default="")
    p.add_argument("--size", type=int, default=512)
    p.add_argument("--samples", type=int, default=48)
    p.add_argument("--padding", type=float, default=0.05)
    p.add_argument("--azim", type=float, default=45.0)
    p.add_argument("--elev", type=float, default=28.0)
    p.add_argument("--only", default="")
    p.add_argument("--shadow", action="store_true")
    p.add_argument("--force", action="store_true")
    p.add_argument("--exposicao", type=float, default=None,
                   help="EV fixo; por omissao calibra automaticamente por peca")
    return p.parse_args(argv)


def limpar_cena():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def bbox_dos_malhas(objetos):
    minimo = Vector((float("inf"),) * 3)
    maximo = Vector((float("-inf"),) * 3)
    for obj in objetos:
        for canto in obj.bound_box:
            ponto = obj.matrix_world @ Vector(canto)
            for i in range(3):
                minimo[i] = min(minimo[i], ponto[i])
                maximo[i] = max(maximo[i], ponto[i])
    return minimo, maximo


def criar_camera(centro, maior_lado, ortho_scale, azim, elev):
    dados = bpy.data.cameras.new("IconCam")
    dados.type = "ORTHO"
    dados.ortho_scale = ortho_scale
    dados.clip_start = max(maior_lado * 0.01, 0.001)
    dados.clip_end = maior_lado * 100.0
    cam = bpy.data.objects.new("IconCam", dados)
    bpy.context.scene.collection.objects.link(cam)

    az = math.radians(azim)
    el = math.radians(elev)
    direcao = Vector((math.cos(el) * math.cos(az),
                      math.cos(el) * math.sin(az),
                      math.sin(el)))
    cam.location = centro + direcao * (maior_lado * 6.0)
    olhar = centro - cam.location
    cam.rotation_euler = olhar.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    return cam


def enquadrar_projetado(cam, minimo, maximo, padding):
    """Ajusta ortho_scale e centra a camera no bbox PROJETADO (nao no 3D).

    Uma peca longa e fina vista a 45 graus ocupa menos ecra do que o seu
    maior lado 3D; sem isto a espada fica pequena no meio do quadro.
    """
    cantos = [
        Vector((x, y, z))
        for x in (minimo.x, maximo.x)
        for y in (minimo.y, maximo.y)
        for z in (minimo.z, maximo.z)
    ]
    ortho = None
    for _ in range(3):
        bpy.context.view_layer.update()
        inv = cam.matrix_world.inverted()
        projetados = [inv @ c for c in cantos]
        xs = [p.x for p in projetados]
        ys = [p.y for p in projetados]
        largura = max(xs) - min(xs)
        altura = max(ys) - min(ys)
        if largura <= 0 and altura <= 0:
            break
        ortho = max(largura, altura) * (1.0 + padding * 2.0)
        cam.data.ortho_scale = ortho
        # desloca a camera no plano do ecra para centrar o que se ve
        dx = (max(xs) + min(xs)) * 0.5
        dy = (max(ys) + min(ys)) * 0.5
        cam.location = cam.location + cam.matrix_world.to_quaternion() @ Vector((dx, dy, 0.0))
    bpy.context.view_layer.update()
    return ortho


def criar_mundo_estudio():
    """Mundo em gradiente (alto claro / baixo escuro): da horizonte ao metal."""
    mundo = bpy.data.worlds.new("IconWorld")
    if not mundo.node_tree:
        mundo.use_nodes = True
    nos = mundo.node_tree.nodes
    ligas = mundo.node_tree.links
    for n in list(nos):
        nos.remove(n)

    saida = nos.new("ShaderNodeOutputWorld")
    fundo = nos.new("ShaderNodeBackground")
    rampa = nos.new("ShaderNodeValToRGB")
    separar = nos.new("ShaderNodeSeparateXYZ")
    coords = nos.new("ShaderNodeTexCoord")

    rampa.color_ramp.elements[0].position = 0.0
    rampa.color_ramp.elements[0].color = (0.045, 0.05, 0.065, 1.0)
    rampa.color_ramp.elements[1].position = 1.0
    rampa.color_ramp.elements[1].color = (0.95, 0.97, 1.0, 1.0)
    meio = rampa.color_ramp.elements.new(0.52)
    meio.color = (0.42, 0.45, 0.52, 1.0)
    fundo.inputs[1].default_value = 0.9

    ligas.new(coords.outputs["Generated"], separar.inputs["Vector"])
    ligas.new(separar.outputs["Z"], rampa.inputs["Fac"])
    ligas.new(rampa.outputs["Color"], fundo.inputs["Color"])
    ligas.new(fundo.outputs["Background"], saida.inputs["Surface"])
    return mundo


def criar_luz(nome, azim, elev, energia, tamanho, centro, dist):
    dados = bpy.data.lights.new(nome, type="AREA")
    dados.energy = energia
    dados.size = tamanho
    luz = bpy.data.objects.new(nome, dados)
    bpy.context.scene.collection.objects.link(luz)
    az = math.radians(azim)
    el = math.radians(elev)
    direcao = Vector((math.cos(el) * math.cos(az),
                      math.cos(el) * math.sin(az),
                      math.sin(el)))
    luz.location = centro + direcao * dist
    olhar = centro - luz.location
    luz.rotation_euler = olhar.to_track_quat("-Z", "Y").to_euler()
    return luz


def preparar_motor(size, samples):
    cena = bpy.context.scene
    cena.render.engine = "CYCLES"
    cena.cycles.device = "CPU"
    cena.cycles.samples = samples
    cena.cycles.use_denoising = True
    try:
        cena.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    cena.cycles.use_adaptive_sampling = True
    cena.render.resolution_x = size
    cena.render.resolution_y = size
    cena.render.resolution_percentage = 100
    cena.render.film_transparent = True
    cena.render.image_settings.file_format = "PNG"
    cena.render.image_settings.color_mode = "RGBA"
    cena.render.image_settings.color_depth = "8"
    cena.render.image_settings.compression = 15
    cena.view_settings.view_transform = "Standard"
    cena.view_settings.look = "None"
    cena.view_settings.exposure = 0.0
    cena.view_settings.gamma = 1.0
    return cena


def _medir_sonda(cena, sonda_png):
    """Renderiza uma sonda barata (96px, 8 spp) e devolve a luminancia media
    dos pixeis opacos. None se nao houver pixeis opacos."""
    cena.render.filepath = sonda_png
    bpy.ops.render.render(write_still=True)
    media = None
    estouro = 0.0
    escuro = 0.0
    try:
        img = bpy.data.images.load(sonda_png)
        img.colorspace_settings.name = "Non-Color"
        px = list(img.pixels)
        soma = 0.0
        peso = 0.0
        queimados = 0.0
        mortos = 0.0
        for i in range(0, len(px), 4):
            if px[i + 3] > 0.5:
                lum = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]
                soma += lum
                peso += 1.0
                if lum > 0.96:
                    queimados += 1.0
                elif lum < 0.03:
                    mortos += 1.0
        if peso > 0:
            media = soma / peso
            estouro = queimados / peso
            escuro = mortos / peso
        bpy.data.images.remove(img)
    except Exception as exc:  # noqa: BLE001
        print("%s sonda falhou: %s" % (MARCA, exc), flush=True)
    return {"media": media, "estouro": estouro, "escuro": escuro}


def calibrar_exposicao(cena, sonda_png, estouro_max=0.06, media_min=0.10,
                       min_ev=-3.0, max_ev=1.5, iteracoes=5):
    """Sonda a 96px e corrige SO o que esta queimado ou morto.

    A media sozinha mente: a carne (albedo claro) fica com media 0.71 e mesmo
    assim tem um terco do corpo estourado em branco. Por isso o gatilho e a
    FRACAO de pixeis queimados (lum > 0.96), nao a media — e o passo e curto
    (0.6 EV) para nao afundar pecas que ja estavam boas.
    """
    rx, ry = cena.render.resolution_x, cena.render.resolution_y
    amostras = cena.cycles.samples
    cena.render.resolution_x = cena.render.resolution_y = 96
    cena.cycles.samples = 8

    ev = float(cena.view_settings.exposure)
    media = None
    estouro = 0.0
    voltas = 0
    for _ in range(iteracoes):
        voltas += 1
        sonda = _medir_sonda(cena, sonda_png)
        media = sonda["media"]
        estouro = sonda["estouro"]
        if media is None:
            break
        if estouro <= estouro_max and media >= media_min:
            break
        if estouro > estouro_max:
            passo = -0.6
        elif media < media_min:
            passo = 0.6
        else:
            break
        ev = max(min_ev, min(max_ev, ev + passo))
        cena.view_settings.exposure = ev

    cena.render.resolution_x, cena.render.resolution_y = rx, ry
    cena.cycles.samples = amostras
    try:
        os.remove(sonda_png)
    except OSError:
        pass
    return {
        "media_sonda": round(media, 4) if media is not None else None,
        "estouro_sonda": round(estouro, 4),
        "exposicao_ev": round(ev, 3),
        "voltas_sonda": voltas,
    }


def renderizar_um(caminho_glb, destino_png, cfg):
    limpar_cena()
    bpy.ops.import_scene.gltf(filepath=caminho_glb)

    malhas = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not malhas:
        return {"ok": False, "erro": "sem malha importavel"}

    # Camaras/luzes vindas do GLB nao servem ao estudio
    for obj in list(bpy.context.scene.objects):
        if obj.type in {"CAMERA", "LIGHT"}:
            bpy.data.objects.remove(obj, do_unlink=True)

    minimo, maximo = bbox_dos_malhas(malhas)
    centro = (minimo + maximo) * 0.5
    tamanho = maximo - minimo
    maior_lado = max(tamanho.x, tamanho.y, tamanho.z)
    if maior_lado <= 0:
        return {"ok": False, "erro": "bbox degenerado (tamanho zero)"}

    cam = criar_camera(centro, maior_lado, maior_lado * 2.0, cfg.azim, cfg.elev)
    ortho_scale = enquadrar_projetado(cam, minimo, maximo, cfg.padding)

    dist = maior_lado * 3.0
    area = maior_lado * maior_lado
    # Luzes grandes = sombras suaves e menos brilho estourado: com um key
    # pequeno e forte a carne e a fita ficavam com a face de cima em branco puro.
    criar_luz("Key", cfg.azim - 25.0, 48.0, 620.0 * area, maior_lado * 3.2, centro, dist)
    criar_luz("Fill", cfg.azim + 95.0, 18.0, 240.0 * area, maior_lado * 3.0, centro, dist)
    criar_luz("Rim", cfg.azim + 190.0, 35.0, 420.0 * area, maior_lado * 2.4, centro, dist)

    bpy.context.scene.world = criar_mundo_estudio()

    if cfg.shadow:
        bpy.ops.mesh.primitive_plane_add(size=maior_lado * 8.0,
                                         location=(centro.x, centro.y, minimo.z))
        plano = bpy.context.active_object
        plano.name = "ShadowCatcher"
        plano.is_shadow_catcher = True

    cena = preparar_motor(cfg.size, cfg.samples)
    if cfg.exposicao is None:
        calibracao = calibrar_exposicao(cena, destino_png + ".probe.png")
    else:
        cena.view_settings.exposure = float(cfg.exposicao)
        calibracao = {"media_sonda": None, "exposicao_ev": float(cfg.exposicao)}
    cena.render.filepath = destino_png
    bpy.ops.render.render(write_still=True)

    triangulos = 0
    for obj in malhas:
        malha = obj.data
        malha.calc_loop_triangles()
        triangulos += len(malha.loop_triangles)

    texturas = set()
    for obj in malhas:
        for slot in obj.material_slots:
            mat = slot.material
            if not mat or not mat.node_tree:
                continue
            for node in mat.node_tree.nodes:
                if node.type == "TEX_IMAGE" and node.image:
                    texturas.add(node.image.name)

    return {
        "ok": os.path.exists(destino_png),
        "png": destino_png,
        "malhas": len(malhas),
        "triangulos": triangulos,
        "texturas": len(texturas),
        "sem_textura": len(texturas) == 0,
        "dimensoes": [round(tamanho.x, 4), round(tamanho.y, 4), round(tamanho.z, 4)],
        "ortho_scale": round(ortho_scale, 4),
        "maior_lado": round(maior_lado, 4),
        "calibracao": calibracao,
    }


def main():
    cfg = parse_args()
    pasta = os.path.abspath(cfg.pasta)
    saida = os.path.abspath(cfg.out) if cfg.out else os.path.join(pasta, "icons")
    os.makedirs(saida, exist_ok=True)

    if not os.path.isdir(pasta):
        print(json.dumps({"ok": False, "erro": "pasta inexistente: %s" % pasta}))
        sys.exit(2)

    filtro = [n.strip().lower() for n in cfg.only.split(",") if n.strip()]
    ficheiros = sorted(f for f in os.listdir(pasta) if f.lower().endswith(".glb"))
    if filtro:
        ficheiros = [f for f in ficheiros if os.path.splitext(f)[0].lower() in filtro]

    if not ficheiros:
        print(json.dumps({"ok": False, "erro": "nenhum .glb encontrado", "pasta": pasta}))
        sys.exit(3)

    entradas = []
    for nome in ficheiros:
        ident = os.path.splitext(nome)[0]
        destino = os.path.join(saida, ident + ".png")
        if os.path.exists(destino) and not cfg.force:
            entradas.append({"id": ident, "fonte": nome, "png": destino,
                             "ok": True, "reutilizado": True})
            continue
        print("%s a renderizar %s" % (MARCA, nome), flush=True)
        try:
            r = renderizar_um(os.path.join(pasta, nome), destino, cfg)
        except Exception as exc:  # noqa: BLE001
            r = {"ok": False, "erro": "%s: %s" % (type(exc).__name__, exc)}
        r.update({"id": ident, "fonte": nome})
        entradas.append(r)

    # O manifesto e cumulativo: uma fornada parcial (--only, ou outra pasta de
    # origem) nao pode apagar as entradas que ja estavam assadas.
    caminho_manifesto = os.path.join(saida, "icons_manifest.json")
    anteriores = []
    if os.path.exists(caminho_manifesto):
        try:
            with open(caminho_manifesto, "r", encoding="utf-8") as fh:
                anteriores = json.load(fh).get("itens", [])
        except (OSError, ValueError):
            anteriores = []

    novos = {e["id"]: e for e in entradas}
    combinados = []
    vistos = set()
    for velho in anteriores:
        ident = velho.get("id")
        if ident in novos:
            combinados.append(novos[ident])
            vistos.add(ident)
        elif ident:
            combinados.append(velho)
            vistos.add(ident)
    for novo in entradas:
        if novo["id"] not in vistos:
            combinados.append(novo)
            vistos.add(novo["id"])
    combinados.sort(key=lambda e: e.get("id", ""))

    manifesto = {
        "gerador": "icon_forge",
        "motor": "blender-cycles-cpu",
        "pasta_origem": pasta,
        "pasta_saida": saida,
        "config": {
            "size": cfg.size,
            "samples": cfg.samples,
            "padding": cfg.padding,
            "azim": cfg.azim,
            "elev": cfg.elev,
            "shadow": bool(cfg.shadow),
        },
        "total": len(combinados),
        "ok": sum(1 for e in combinados if e.get("ok")),
        "falhas": [e["id"] for e in combinados if not e.get("ok")],
        "itens": combinados,
    }
    with open(caminho_manifesto, "w", encoding="utf-8") as fh:
        json.dump(manifesto, fh, ensure_ascii=False, indent=2)

    print("%s RESUMO %s" % (MARCA, json.dumps({
        "ok": manifesto["ok"], "total": manifesto["total"],
        "falhas": manifesto["falhas"], "manifesto": caminho_manifesto
    }, ensure_ascii=False)), flush=True)


if __name__ == "__main__":
    main()
