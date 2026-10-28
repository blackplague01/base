# -*- coding: utf-8 -*-
"""
ATELIER VRM — Motor Binário de Extração, Máscaras UV (RGBA) e Reinjeção glTF/VRM 1.0.

Responsabilidades:
1. Ler qualquer ficheiro .vrm (formato GLB binário) da Consola e listar todas as
   texturas/imagens e os materiais (MToon / PBR) associados.
2. Extrair texturas por índice configurável (0..N-1) preservando canais RGBA.
3. Gerar e aplicar moldes UV anatómicos para a malha da Raven (Camiseta, Cropped,
   Regata, Shorts, Bermuda, Calça, Conjunto Camiseta+Shorts, Traje Original,
   Pele Limpa e Pele Evoluída Realista).
4. Processar texturas (Tint/Matiz, Estampas/Padrões procedurais ou subidos pelo
   utilizador com preservação do Alpha nativo de templates VRoid, ou IA gratuita).
5. Reinjetar o PNG processado diretamente no buffer binário do .vrm, recalculando
   todos os byteOffsets subsequentes e garantindo o alinhamento de 4 bytes exigido
   pela especificação glTF 2.0 / VRM 1.0.
"""

from __future__ import annotations

import base64
import io
import json
import math
import shutil
import struct
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

# Caminhos canónicos da Estação
PASTA_VISOR = Path(__file__).resolve().parent
PASTA_ESTACAO = PASTA_VISOR.parent
PASTA_ASSETS = PASTA_ESTACAO / "consola" / "public" / "assets"
PASTA_ATELIER = PASTA_ASSETS / "atelier"
PASTA_ORIGINAIS = PASTA_ATELIER / "originais"
PASTA_MOLDES = PASTA_ATELIER / "moldes"
PASTA_GERADOS = PASTA_ATELIER / "gerados"

GLB_MAGIC = 0x46546C67  # b'glTF'
CHUNK_JSON = 0x4E4F534A  # b'JSON'
CHUNK_BIN = 0x004E4942   # b'BIN\x00'

# Nomes amigáveis para os materiais conhecidos dos modelos VRM da Raven
NOMES_MATERIAIS_AMIGAVEIS: Dict[str, Dict[str, str]] = {
    "N00_010_01_Onepiece_00_CLOTH_02": {
        "rotulo": "Roupa Principal — Corpo Inteiro (CLOTH_02)",
        "categoria": "roupa_principal",
        "descricao": "Malha 3D completa do pescoço aos tornozelos (suporta Camiseta, Cropped, Shorts, Calça e Roupas VRoid).",
    },
    "N00_010_01_Onepiece_00_CLOTH_01": {
        "rotulo": "Peça Íntima & Argolas (CLOTH_01)",
        "categoria": "roupa_intima",
        "descricao": "Biquíni e tiras com argolas metálicas.",
    },
    "N00_010_01_Onepiece_00_CLOTH": {
        "rotulo": "Peça Íntima & Argolas (CLOTH)",
        "categoria": "roupa_intima",
        "descricao": "Biquíni e tiras com argolas metálicas.",
    },
    "N00_008_01_Shoes_01_CLOTH": {
        "rotulo": "Calçado / Botas (Shoes)",
        "categoria": "calcado",
        "descricao": "Botas góticas com fivelas.",
    },
    "N00_000_00_Body_00_SKIN": {
        "rotulo": "Corpo / Pele (Body_00_SKIN)",
        "categoria": "corpo",
        "descricao": "Textura da pele do corpo inteiro (suporta Pele Evoluída Realista e Pele Limpa).",
    },
    "N00_000_00_Face_00_SKIN": {
        "rotulo": "Rosto / Pele (Face_00_SKIN)",
        "categoria": "rosto",
        "descricao": "Textura facial base.",
    },
    "N00_000_Hair_00_HAIR": {
        "rotulo": "Cabelo Principal (Hair)",
        "categoria": "cabelo",
        "descricao": "Fios principais do cabelo.",
    },
    "N00_000_00_HairBack_00_HAIR": {
        "rotulo": "Cabelo Traseiro (HairBack)",
        "categoria": "cabelo",
        "descricao": "Camada traseira do cabelo.",
    },
}


def _garantir_pastas() -> None:
    for p in (PASTA_ATELIER, PASTA_ORIGINAIS, PASTA_MOLDES, PASTA_GERADOS):
        p.mkdir(parents=True, exist_ok=True)


def _normalizar_nome_material(nome: str) -> str:
    limpo = (nome or "").replace("(Instance)", "").replace("(Outline)", "").strip()
    return limpo


def resolver_caminho_vrm(modelo: str) -> Path:
    """Resolve o nome de um ficheiro .vrm dentro de public/assets de forma segura."""
    nome = Path(modelo or "raven_oficial.vrm").name
    if not nome.endswith(".vrm"):
        nome += ".vrm"
    caminho = (PASTA_ASSETS / nome).resolve()
    if caminho.parent != PASTA_ASSETS.resolve():
        raise ValueError("Caminho de modelo VRM fora da pasta de assets permitida.")
    if not caminho.exists():
        raise FileNotFoundError(f"Ficheiro VRM não encontrado: {nome}")
    return caminho


def ler_glb(caminho_vrm: Path) -> Tuple[Dict[str, Any], bytes]:
    """Lê um ficheiro .vrm/.glb e devolve (json_dict, bin_bytes)."""
    raw = caminho_vrm.read_bytes()
    if len(raw) < 20:
        raise ValueError("Ficheiro VRM demasiado curto para ser um GLB válido.")
    magic, version, total_len = struct.unpack_from("<III", raw, 0)
    if magic != GLB_MAGIC:
        raise ValueError("Assinatura binária inválida (não é glTF/GLB).")

    offset = 12
    json_data: Optional[Dict[str, Any]] = None
    bin_data: bytes = b""

    while offset + 8 <= len(raw):
        chunk_len, chunk_type = struct.unpack_from("<II", raw, offset)
        offset += 8
        chunk_bytes = raw[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == CHUNK_JSON:
            json_data = json.loads(chunk_bytes.decode("utf-8"))
        elif chunk_type == CHUNK_BIN:
            bin_data = chunk_bytes

    if json_data is None:
        raise ValueError("Chunk JSON não encontrado no ficheiro VRM.")
    return json_data, bin_data


def empacotar_glb(json_data: Dict[str, Any], bin_data: bytes) -> bytes:
    """Empacota (json_dict, bin_bytes) num binário .glb/.vrm alinhado a 4 bytes."""
    pad_bin = (4 - (len(bin_data) % 4)) % 4
    if pad_bin:
        bin_data = bin_data + (b"\x00" * pad_bin)

    if json_data.get("buffers") and len(json_data["buffers"]) > 0:
        json_data["buffers"][0]["byteLength"] = len(bin_data)

    json_bytes = json.dumps(json_data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    pad_json = (4 - (len(json_bytes) % 4)) % 4
    if pad_json:
        json_bytes = json_bytes + (b" " * pad_json)

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_data)
    header = struct.pack("<III", GLB_MAGIC, 2, total_len)
    chunk0 = struct.pack("<II", len(json_bytes), CHUNK_JSON) + json_bytes
    chunk1 = struct.pack("<II", len(bin_data), CHUNK_BIN) + bin_data
    return header + chunk0 + chunk1


def extrair_bytes_imagem(json_data: Dict[str, Any], bin_data: bytes, indice_imagem: int) -> bytes:
    """Extrai os bytes PNG brutos da imagem `indice_imagem` dentro do GLB."""
    imagens = json_data.get("images", [])
    if indice_imagem < 0 or indice_imagem >= len(imagens):
        raise IndexError(f"Índice de imagem {indice_imagem} fora do intervalo (0..{len(imagens) - 1}).")
    img_info = imagens[indice_imagem]
    bv_idx = img_info.get("bufferView")
    if bv_idx is None:
        raise ValueError(f"A imagem {indice_imagem} não possui bufferView associado.")
    bv = json_data["bufferViews"][bv_idx]
    inicio = int(bv.get("byteOffset", 0))
    tamanho = int(bv["byteLength"])
    return bin_data[inicio : inicio + tamanho]


def inspecionar_texturas_vrm(modelo: str = "raven_oficial.vrm") -> Dict[str, Any]:
    """
    Inspeciona um ficheiro .vrm, garante backup dos PNGs originais das peças principais
    e devolve a lista completa de imagens (0..N-1) e materiais mapeados.
    """
    _garantir_pastas()
    caminho = resolver_caminho_vrm(modelo)
    stem = caminho.stem

    json_data, bin_data = ler_glb(caminho)
    imagens = json_data.get("images", [])
    texturas = json_data.get("textures", [])
    materiais = json_data.get("materials", [])
    buffer_views = json_data.get("bufferViews", [])

    uso_por_imagem: Dict[int, List[Dict[str, Any]]] = {i: [] for i in range(len(imagens))}
    pecas_destaque: List[Dict[str, Any]] = []

    for mat_idx, mat in enumerate(materiais):
        nome_cru = mat.get("name", f"Material_{mat_idx}")
        nome_base = _normalizar_nome_material(nome_cru)
        base_tex_info = mat.get("pbrMetallicRoughness", {}).get("baseColorTexture", {})
        tex_idx = base_tex_info.get("index")
        shade_tex_info = mat.get("extensions", {}).get("VRMC_materials_mtoon", {}).get("shadeMultiplyTexture", {})
        shade_tex_idx = shade_tex_info.get("index")

        img_idx = texturas[tex_idx].get("source") if (tex_idx is not None and tex_idx < len(texturas)) else None
        shade_img_idx = (
            texturas[shade_tex_idx].get("source")
            if (shade_tex_idx is not None and shade_tex_idx < len(texturas))
            else None
        )

        meta_amigavel = NOMES_MATERIAIS_AMIGAVEIS.get(nome_base)
        if img_idx is not None and img_idx in uso_por_imagem:
            uso_por_imagem[img_idx].append({
                "materialIndex": mat_idx,
                "materialName": nome_base,
                "textureIndex": tex_idx,
                "shadeTextureIndex": shade_tex_idx,
                "shadeImageIndex": shade_img_idx,
                "alphaMode": mat.get("alphaMode", "OPAQUE"),
                "rotulo": meta_amigavel["rotulo"] if meta_amigavel else nome_base,
                "categoria": meta_amigavel["categoria"] if meta_amigavel else "outro",
            })

        if meta_amigavel and img_idx is not None:
            arq_orig = PASTA_ORIGINAIS / f"{stem}_img_{img_idx}_original.png"
            bytes_atuais = extrair_bytes_imagem(json_data, bin_data, img_idx)
            if not arq_orig.exists():
                arq_orig.write_bytes(bytes_atuais)
            arq_vivo = PASTA_GERADOS / f"{stem}_img_{img_idx}_atual.png"
            arq_vivo.write_bytes(bytes_atuais)

            pecas_destaque.append({
                "id": meta_amigavel["categoria"] + f"_{img_idx}",
                "rotulo": meta_amigavel["rotulo"],
                "categoria": meta_amigavel["categoria"],
                "descricao": meta_amigavel["descricao"],
                "materialIndex": mat_idx,
                "materialName": nome_base,
                "textureIndex": tex_idx,
                "imageIndex": img_idx,
                "shadeImageIndex": shade_img_idx,
                "alphaMode": mat.get("alphaMode", "OPAQUE"),
                "urlOriginal": f"/assets/atelier/originais/{arq_orig.name}",
                "urlAtual": f"/assets/atelier/gerados/{arq_vivo.name}?t={int(arq_vivo.stat().st_mtime * 1000)}",
            })

    lista_imagens: List[Dict[str, Any]] = []
    for i, img in enumerate(imagens):
        bv_idx = img.get("bufferView")
        bv = buffer_views[bv_idx] if (bv_idx is not None and bv_idx < len(buffer_views)) else {}
        usos = uso_por_imagem.get(i, [])
        rotulo_auto = usos[0]["rotulo"] if usos else (img.get("name") or f"Imagem #{i}")
        lista_imagens.append({
            "imageIndex": i,
            "name": img.get("name", f"img_{i}"),
            "mimeType": img.get("mimeType", "image/png"),
            "bufferView": bv_idx,
            "byteLength": bv.get("byteLength", 0),
            "rotulo": f"[{i}] {rotulo_auto}",
            "materiais": usos,
        })

    moldes = garantir_moldes_uv()

    return {
        "ok": True,
        "modelo": caminho.name,
        "pecas": pecas_destaque,
        "imagens": lista_imagens,
        "moldes": moldes,
        "tecidos": listar_presets_tecido(),
    }


def extrair_textura_para_disco(modelo: str, indice_imagem: int) -> Dict[str, Any]:
    """Extrai qualquer imagem (0..N-1) do .vrm para PNG em disco e devolve o URL e metadados RGBA."""
    _garantir_pastas()
    caminho = resolver_caminho_vrm(modelo)
    stem = caminho.stem
    json_data, bin_data = ler_glb(caminho)
    png_bytes = extrair_bytes_imagem(json_data, bin_data, indice_imagem)

    arq_orig = PASTA_ORIGINAIS / f"{stem}_img_{indice_imagem}_original.png"
    if not arq_orig.exists():
        arq_orig.write_bytes(png_bytes)

    arq_atual = PASTA_GERADOS / f"{stem}_img_{indice_imagem}_atual.png"
    arq_atual.write_bytes(png_bytes)

    with Image.open(io.BytesIO(png_bytes)) as im:
        largura, altura = im.size
        modo = im.mode

    return {
        "ok": True,
        "modelo": caminho.name,
        "imageIndex": indice_imagem,
        "largura": largura,
        "altura": altura,
        "modo": modo,
        "byteLength": len(png_bytes),
        "urlAtual": f"/assets/atelier/gerados/{arq_atual.name}?t={int(arq_atual.stat().st_mtime * 1000)}",
        "urlOriginal": f"/assets/atelier/originais/{arq_orig.name}",
    }


# ────────────────────────────────────────────────────────────────────────────
#  MOLDES UV ANATÓMICOS (2048x2048) — CAMISETA, CROPPED, SHORTS, CALÇA, PELE
# ────────────────────────────────────────────────────────────────────────────

def garantir_moldes_uv() -> List[Dict[str, str]]:
    """
    Gera as máscaras RGBA (2048x2048) a partir da geometria UV 3D da Raven,
    mais a textura de Pele Limpa e Pele Evoluída Realista.
    """
    _garantir_pastas()
    W, H = 2048, 2048

    catalogo_moldes = [
        {
            "id": "conjunto_cropped_shorts",
            "nome": "👚 Conjunto: Cropped + Shorts",
            "descricao": "Veste Top Cropped (Cor 1) + Shorts Curto (Cor 2) deixando barriga, umbigo e pernas de fora.",
            "arquivo": "molde_conjunto_cropped_shorts.png",
        },
        {
            "id": "conjunto_camiseta_shorts",
            "nome": "👕 Conjunto: Camiseta + Shorts",
            "descricao": "Veste Camiseta (Cor 1) + Shorts (Cor 2) deixando uma faixa da cintura e pernas livres.",
            "arquivo": "molde_conjunto_camiseta_shorts.png",
        },
        {
            "id": "cropped",
            "nome": "👚 Só Top / Cropped",
            "descricao": "Cobre busto, ombros e mangas curtas; deixa abdómen, umbigo e parte inferior livres.",
            "arquivo": "molde_cropped.png",
        },
        {
            "id": "camiseta",
            "nome": "👕 Só Camiseta (T-Shirt)",
            "descricao": "Cobre peito, costas, barriga e mangas curtas; deixa pernas e antebraços de fora.",
            "arquivo": "molde_camiseta.png",
        },
        {
            "id": "regata",
            "nome": "🎽 Só Regata (Sem Mangas)",
            "descricao": "Cobre apenas o tronco superior sem mangas (ombros, braços e pernas livres).",
            "arquivo": "molde_regata.png",
        },
        {
            "id": "shorts",
            "nome": "🩳 Só Shorts Curto (Hotpants)",
            "descricao": "Cobre quadril, glúteos e topo das coxas; deixa tronco, seios e pernas livres.",
            "arquivo": "molde_shorts.png",
        },
        {
            "id": "bermuda",
            "nome": "🩳 Só Bermuda Média",
            "descricao": "Cobre quadril e coxas até acima do joelho.",
            "arquivo": "molde_bermuda.png",
        },
        {
            "id": "calca",
            "nome": "👖 Só Calça Justa / Legging",
            "descricao": "Cobre do quadril até aos tornozelos; deixa tronco e braços livres.",
            "arquivo": "molde_calca.png",
        },
        {
            "id": "original",
            "nome": "🖤 Traje Completo / PNG do Utilizador",
            "descricao": "Usa o recorte RGBA completo da peça ou 100% da transparência da imagem PNG que subires.",
            "arquivo": "molde_original.png",
        },
    ]

    todos_existem = all((PASTA_MOLDES / m["arquivo"]).exists() for m in catalogo_moldes)
    arq_pele_limpa = PASTA_MOLDES / "pele_corpo_limpa.png"
    arq_pele_evoluida = PASTA_MOLDES / "pele_corpo_evoluida.png"

    if not todos_existem:
        # Lemos sempre do backup original da imagem 17 do raven_oficial.vrm se existir,
        # para não depender de modificações posteriores no .vrm
        arq_orig_17 = PASTA_ORIGINAIS / "raven_oficial_img_17_original.png"
        if arq_orig_17.exists():
            bytes_c2 = arq_orig_17.read_bytes()
        else:
            caminho_of = PASTA_ASSETS / "raven_oficial.vrm"
            if not caminho_of.exists():
                caminho_of = PASTA_ASSETS / "raven.vrm"
            j_of, b_of = ler_glb(caminho_of)
            idx_c2 = 17 if len(j_of.get("images", [])) > 17 else 13
            bytes_c2 = extrair_bytes_imagem(j_of, b_of, idx_c2)

        with Image.open(io.BytesIO(bytes_c2)).convert("RGBA") as im_c2:
            _, _, _, alpha_base = im_c2.split()

        r_orig = alpha_base.point(lambda p: 255 if p > 12 else 0)
        g_zero = Image.new("L", (W, H), 0)
        Image.merge("RGBA", (r_orig, g_zero, g_zero, alpha_base)).save(PASTA_MOLDES / "molde_original.png")

        def construir_molde_uv(
            top_ate_y: Optional[int] = None,
            manga_ate_y: Optional[int] = None,
            incluir_ombros_completos: bool = False,
            perna_ate_y: Optional[int] = None,
            cintura_inicio_y: int = 1020,
        ) -> Image.Image:
            zona_top = Image.new("L", (W, H), 0)
            zona_bot = Image.new("L", (W, H), 0)
            d_top = ImageDraw.Draw(zona_top)
            d_bot = ImageDraw.Draw(zona_bot)

            # 1. Parte Superior (Camiseta / Cropped / Regata)
            if top_ate_y is not None:
                d_top.rectangle([488, 135, 1560, top_ate_y], fill=255)
                if incluir_ombros_completos:
                    d_top.polygon(
                        [(488, 210), (760, 135), (1288, 135), (1560, 210), (1560, top_ate_y), (488, top_ate_y)],
                        fill=255,
                    )
                    d_top.ellipse([850, 95, 1198, 255], fill=0)
                if manga_ate_y is not None and manga_ate_y > 0:
                    d_top.rectangle([0, 0, 488, manga_ate_y], fill=255)
                    d_top.rectangle([1560, 0, 2048, manga_ate_y], fill=255)
                else:
                    zona_top = ImageChops.multiply(zona_top, alpha_base)

                if incluir_ombros_completos:
                    mask_bracos = Image.new("L", (W, H), 255)
                    db = ImageDraw.Draw(mask_bracos)
                    db.rectangle([0, 0, 488, 996], fill=0)
                    db.rectangle([1560, 0, 2048, 996], fill=0)
                    bracos_limpos = ImageChops.multiply(zona_top, alpha_base)
                    zona_top = Image.composite(zona_top, bracos_limpos, mask_bracos)

            # 2. Parte Inferior (Shorts / Bermuda / Calça)
            if perna_ate_y is not None:
                d_bot.rectangle([488, cintura_inicio_y, 1560, 1580], fill=255)
                d_bot.rectangle([895, 1365, 1153, 1600], fill=0)
                zona_bot = ImageChops.multiply(zona_bot, alpha_base)

                pernas = Image.new("L", (W, H), 0)
                dp = ImageDraw.Draw(pernas)
                dp.rectangle([0, 1044, 488, perna_ate_y], fill=255)
                dp.rectangle([1560, 1044, 2048, perna_ate_y], fill=255)
                pernas = ImageChops.multiply(pernas, alpha_base)
                zona_bot = ImageChops.lighter(zona_bot, pernas)

            zona_top = zona_top.filter(ImageFilter.GaussianBlur(0.8)).point(lambda p: 255 if p >= 128 else 0)
            zona_bot = zona_bot.filter(ImageFilter.GaussianBlur(0.8)).point(lambda p: 255 if p >= 128 else 0)
            zona_bot = ImageChops.subtract(zona_bot, zona_top)
            alpha_total = ImageChops.lighter(zona_top, zona_bot)
            return Image.merge("RGBA", (zona_top, zona_bot, g_zero, alpha_total))

        construir_molde_uv(top_ate_y=990, manga_ate_y=390, incluir_ombros_completos=True).save(
            PASTA_MOLDES / "molde_camiseta.png"
        )
        construir_molde_uv(top_ate_y=660, manga_ate_y=320, incluir_ombros_completos=True).save(
            PASTA_MOLDES / "molde_cropped.png"
        )
        construir_molde_uv(top_ate_y=960, manga_ate_y=None, incluir_ombros_completos=False).save(
            PASTA_MOLDES / "molde_regata.png"
        )
        construir_molde_uv(perna_ate_y=1255, cintura_inicio_y=1010).save(
            PASTA_MOLDES / "molde_shorts.png"
        )
        construir_molde_uv(perna_ate_y=1470, cintura_inicio_y=1010).save(
            PASTA_MOLDES / "molde_bermuda.png"
        )
        construir_molde_uv(perna_ate_y=2048, cintura_inicio_y=1010).save(
            PASTA_MOLDES / "molde_calca.png"
        )
        construir_molde_uv(
            top_ate_y=980, manga_ate_y=390, incluir_ombros_completos=True, perna_ate_y=1255, cintura_inicio_y=980
        ).save(PASTA_MOLDES / "molde_conjunto_camiseta_shorts.png")
        construir_molde_uv(
            top_ate_y=660, manga_ate_y=320, incluir_ombros_completos=True, perna_ate_y=1255, cintura_inicio_y=1025
        ).save(PASTA_MOLDES / "molde_conjunto_cropped_shorts.png")

    if not arq_pele_limpa.exists():
        _gerar_pele_corpo_limpa(arq_pele_limpa)

    if not arq_pele_evoluida.exists():
        _gerar_pele_corpo_evoluida(arq_pele_evoluida)

    for m in catalogo_moldes:
        m["url"] = f"/assets/atelier/moldes/{m['arquivo']}"
    return catalogo_moldes


def _gerar_pele_corpo_limpa(destino: Path) -> None:
    """
    Cria uma textura 2048x2048 de pele 100% limpa para `Body_00_SKIN` (índice 11):
    - Parte da textura de pele do `raven.vrm` (que já tem ombros, pulsos e mãos limpos);
    - Substitui 100% das áreas escuras E cinzentas das meias/calcinha/luvas listradas
      (qualquer pixel acromático onde `r - b < 25` ou `r < 215`) pelo tom de pele natural.
    """
    caminho_base = PASTA_ASSETS / "raven.vrm"
    if not caminho_base.exists():
        caminho_base = PASTA_ASSETS / "raven_oficial.vrm"
    json_data, bin_data = ler_glb(caminho_base)
    skin_bytes = extrair_bytes_imagem(json_data, bin_data, 11)
    im = Image.open(io.BytesIO(skin_bytes)).convert("RGBA")
    px = im.load()
    W, H = im.size

    tom_base = (252, 226, 211, 255)

    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            # Na pele limpa do VRoid, r >= 220 e (r - b) >= 26.
            # Qualquer pixel acromático/cinzento ou escuro (listras pretas e cinzas das meias/luvas) é limpo:
            if (r - b) < 25 or r < 215 or g < 180:
                px[x, y] = tom_base

    regiao_inf = im.crop((0, 950, W, H)).filter(ImageFilter.GaussianBlur(3.0))
    im.paste(regiao_inf, (0, 950))
    im.save(destino, format="PNG")


def _gerar_pele_corpo_evoluida(destino: Path) -> None:
    """
    Cria a textura `pele_corpo_evoluida.png` (2048x2048) para `Body_00_SKIN` (índice 11):
    1. Unificação Cromática de Corpo Inteiro (Zero degrau entre tronco e pernas/coxas):
       - O corpo inteiro (pernas, coxas, braços, mãos, pés e tronco) é calibrado para o
         mesmo tom de pele realista quente canónico `(214, 163, 141)` com sombreamento
         volumétrico cilíndrico subtil nas coxas e pernas (`Y=1044..2048`).
       - A queda de iluminação vertical da parte inferior de `ref_torso_realista.png`
         (`y=240..380`) é equalizada em baixa frequência para que na costura 3D das
         ancas/coxas (`Torso Y=1111` <-> `Pernas Y=1051`) o tom seja 100% idêntico!
    2. Deformação por Malha de Marcos Anatómicos (Piecewise Landmark Mesh Warp):
       - Mamilo Esq (187,121) -> Ápice Mamário Frontal Esq 3D (931,522)
       - Mamilo Dir (263,120) -> Ápice Mamário Frontal Dir 3D (1117,522)
       - Dobra Submamária (y=160) -> Curva Submamária 3D (Y=628)
       - Umbigo (231,253) -> Umbigo 3D no eixo de simetria (1024,873)
       - Monte Púbico & Genital/Vulva (sx=230, sy=382..438) -> Zona Pélvica/Vulvar 3D
         frontal e ântero-inferior (X=1024, Y=1095..1240), preservando e reforçando os
         grandes lábios, prega inguinal e fenda vulvar realista sem qualquer corte ou blur.
    """
    W, H = 2048, 2048
    arq_limpa = PASTA_MOLDES / "pele_corpo_limpa.png"
    _gerar_pele_corpo_limpa(arq_limpa)

    base_im = Image.open(arq_limpa).convert("RGBA")
    arq_ref = PASTA_ORIGINAIS / "ref_torso_realista.png"
    if not arq_ref.exists():
        base_im.save(destino, format="PNG")
        return

    ref_im = Image.open(arq_ref).convert("RGB")
    rw, rh = ref_im.size
    ref_px = ref_im.load()

    # 1. Limpeza do fundo cinzento (#bcbcbc) e das bordas anti-aliased cinzentas:
    ref_limpa = ref_im.copy()
    rl_px = ref_limpa.load()
    mask_ext = Image.new("L", (rw, rh), 0)
    me_px = mask_ext.load()

    for y in range(rh):
        for x in range(rw):
            r, g, b = ref_px[x, y]
            # Pele realista tem (r - b) >= 26 e (r - g) >= 14.
            # Na zona genital central (y >= 380, x in 218..244), os tons mucosos escuros têm (r - b) >= 18.
            eh_zona_genital = (y >= 380 and 216 <= x <= 246)
            limiar_rb = 18 if eh_zona_genital else 26
            limiar_rg = 10 if eh_zona_genital else 14
            if (r - b) >= limiar_rb and (r - g) >= limiar_rg:
                me_px[x, y] = 255
            else:
                me_px[x, y] = 0

    # Erode 3px nas margens externas (exceto na faixa genital estreita em y >= 380)
    # para eliminar 100% da franja cinzenta anti-aliased do recorte original
    mask_erodida = mask_ext.filter(ImageFilter.MinFilter(7))
    mer_px = mask_erodida.load()
    for y in range(380):
        for x in range(rw):
            me_px[x, y] = mer_px[x, y]

    # 1.B: Inpainting Bilinear Suave das duas cavas ovais superiores + seu anel de sombra
    # (Cava Esq: cx=109, cy=91, rx=44, ry=38 | Cava Dir: cx=341, cy=89, rx=44, ry=38)
    # Interpola os 4 lados da caixa de pele limpa sem deixar nenhum contorno oval!
    for cx_cava, cy_cava in ((109, 91), (341, 89)):
        rx, ry = 46, 40
        x0, x1 = max(8, cx_cava - rx), min(rw - 9, cx_cava + rx)
        y0, y1 = max(8, cy_cava - ry), min(rh - 9, cy_cava + ry)
        for y in range(y0, y1 + 1):
            c_esq = ref_px[x0 - 2, y]
            c_dir = ref_px[x1 + 2, y]
            ty = (y - y0) / max(1, (y1 - y0))
            for x in range(x0, x1 + 1):
                tx = (x - x0) / max(1, (x1 - x0))
                c_top = ref_px[x, y0 - 2]
                c_bot = ref_px[x, y1 + 2]
                # Média bilinear suave entre horizontal e vertical
                r_interp = int(0.55 * (c_esq[0] * (1 - tx) + c_dir[0] * tx) + 0.45 * (c_top[0] * (1 - ty) + c_bot[0] * ty))
                g_interp = int(0.55 * (c_esq[1] * (1 - tx) + c_dir[1] * tx) + 0.45 * (c_top[1] * (1 - ty) + c_bot[1] * ty))
                b_interp = int(0.55 * (c_esq[2] * (1 - tx) + c_dir[2] * tx) + 0.45 * (c_top[2] * (1 - ty) + c_bot[2] * ty))

                # Peso elíptico: 1.0 no interior da cava (d <= 0.72), transição cosseno suave até d = 1.0
                dist_elipse = math.sqrt(((x - cx_cava) / rx) ** 2 + ((y - cy_cava) / ry) ** 2)
                if dist_elipse <= 0.72 or me_px[x, y] == 0:
                    peso = 1.0
                elif dist_elipse < 1.0:
                    peso = 0.5 * (1.0 + math.cos(((dist_elipse - 0.72) / 0.28) * math.pi))
                else:
                    peso = 0.0

                if peso > 0.0:
                    r_o, g_o, b_o = rl_px[x, y]
                    rl_px[x, y] = (
                        int(r_o * (1.0 - peso) + r_interp * peso),
                        int(g_o * (1.0 - peso) + g_interp * peso),
                        int(b_o * (1.0 - peso) + b_interp * peso),
                    )
                    me_px[x, y] = 255

    # 1.C: Preenchimento limpo do exterior da ilha UV na referência:
    # A partir de y=355 (onde o recorte da referência estreita abruptamente contra o fundo #bcbcbc),
    # fazemos uma transição suave para o tom pélvico limpo (214, 163, 141) para eliminar 100%
    # da linha cinzenta de anti-aliasing da borda da referência antes da escultura anatómica!
    tom_pelve_limpo = (214, 163, 141)
    for y in range(rh):
        if y >= 355:
            t_pelve = min(1.0, (y - 355) / 22.0)
            for x in range(rw):
                if me_px[x, y] == 0:
                    rl_px[x, y] = tom_pelve_limpo
                else:
                    r_o, g_o, b_o = rl_px[x, y]
                    rl_px[x, y] = (
                        int(r_o * (1.0 - t_pelve) + tom_pelve_limpo[0] * t_pelve),
                        int(g_o * (1.0 - t_pelve) + tom_pelve_limpo[1] * t_pelve),
                        int(b_o * (1.0 - t_pelve) + tom_pelve_limpo[2] * t_pelve),
                    )
        else:
            ultimo_valido = tom_pelve_limpo
            for x in range(rw):
                if me_px[x, y] > 0:
                    ultimo_valido = rl_px[x, y]
                else:
                    rl_px[x, y] = ultimo_valido
            ultimo_valido = tom_pelve_limpo
            for x in range(rw - 1, -1, -1):
                if me_px[x, y] > 0:
                    ultimo_valido = rl_px[x, y]
                else:
                    rl_px[x, y] = (
                        (rl_px[x, y][0] + ultimo_valido[0]) // 2,
                        (rl_px[x, y][1] + ultimo_valido[1]) // 2,
                        (rl_px[x, y][2] + ultimo_valido[2]) // 2,
                    )

    # 2. Equalização Suave do Gradiente Vertical da Referência (y=220..385):
    alvo_r, alvo_g, alvo_b = 214, 163, 141
    for y in range(220, 390):
        fator_y = min(1.0, (y - 220) / 110.0)
        amostras = [
            rl_px[x, y]
            for x in list(range(120, 205)) + list(range(255, 335))
            if me_px[x, y] > 0
        ]
        if amostras:
            med_r = sum(a[0] for a in amostras) / len(amostras)
            med_g = sum(a[1] for a in amostras) / len(amostras)
            med_b = sum(a[2] for a in amostras) / len(amostras)
            dr = int((alvo_r - med_r) * 0.88 * fator_y)
            dg = int((alvo_g - med_g) * 0.92 * fator_y)
            db = int((alvo_b - med_b) * 0.92 * fator_y)
            for x in range(rw):
                dist_centro = abs(x - 230)
                protecao_genital = 0.0
                if y >= 375 and dist_centro < 16:
                    protecao_genital = max(0.0, 1.0 - (dist_centro / 16.0)) * min(1.0, (y - 375) / 14.0)
                escala = 1.0 - 0.85 * protecao_genital
                r, g, b = rl_px[x, y]
                rl_px[x, y] = (
                    max(0, min(255, int(r + dr * escala))),
                    max(0, min(255, int(g + dg * escala))),
                    max(0, min(255, int(b + db * escala))),
                )

    # 3. Malha de Deformação Anatómica 3D (9x8 nós: destino 2048x2048 -> fonte 447x447)
    tx_cols = [488, 650, 780, 931, 1024, 1117, 1268, 1398, 1560]
    ty_rows = [140, 340, 522, 628, 873, 1035, 1105, 1175, 1255]

    sy_por_linha = [6, 72, 120, 160, 253, 338, 382, 410, 438]
    sx_por_linha = [
        [8, 95, 148, 187, 225, 263, 302, 355, 444],  # row 0: ombros/colarinho (TY=140)
        [8, 95, 148, 187, 225, 263, 302, 355, 444],  # row 1: topo do busto (TY=340)
        [8, 95, 150, 187, 225, 263, 300, 355, 444],  # row 2: ápice frontal dos mamilos (TY=522 -> 931, 1117)
        [8, 96, 152, 188, 227, 265, 300, 355, 444],  # row 3: prega submamária (TY=628)
        [8, 98, 155, 191, 231, 268, 304, 356, 444],  # row 4: umbigo centrado (TY=873 -> 1024)
        [8, 96, 152, 190, 228, 265, 302, 355, 444],  # row 5: ventre inferior (TY=1035)
        [8, 96, 155, 206, 229, 252, 300, 355, 444],  # row 6: monte púbico / topo da vulva (TY=1105)
        [8, 96, 160, 214, 230, 246, 296, 355, 444],  # row 7: centro frontal da vulva (TY=1175 -> visível de frente!)
        [8, 96, 160, 214, 231, 248, 296, 355, 444],  # row 8: base da vulva / períneo (TY=1255)
    ]

    mesh_ops = []
    for r_i in range(len(ty_rows) - 1):
        for c_i in range(len(tx_cols) - 1):
            dst_box = (tx_cols[c_i], ty_rows[r_i], tx_cols[c_i + 1], ty_rows[r_i + 1])
            src_quad = (
                sx_por_linha[r_i][c_i],     sy_por_linha[r_i],
                sx_por_linha[r_i + 1][c_i], sy_por_linha[r_i + 1],
                sx_por_linha[r_i + 1][c_i + 1], sy_por_linha[r_i + 1],
                sx_por_linha[r_i][c_i + 1], sy_por_linha[r_i],
            )
            mesh_ops.append((dst_box, src_quad))

    warped_raw = ref_limpa.transform((W, H), Image.Transform.MESH, mesh_ops, Image.Resampling.BICUBIC)
    # Preenche a área externa à malha (onde Image.Transform.MESH deixa (0,0,0) preto) com o tom de pele
    # base (214, 163, 141) para que NUNCA haja sangramento de borda escura no GaussianBlur!
    mask_mesh_valido = Image.new("L", (W, H), 0)
    d_mv = ImageDraw.Draw(mask_mesh_valido)
    d_mv.rectangle([tx_cols[0] + 2, ty_rows[0] + 2, tx_cols[-1] - 2, ty_rows[-1] - 2], fill=255)
    warped_rgb = Image.composite(warped_raw, Image.new("RGB", (W, H), (214, 163, 141)), mask_mesh_valido)

    # 4. Definição Anatómica Realista da Região Vulvar / Genital (X=988..1060, Y=1085..1245):
    # Esculpe suavemente os grandes lábios, sulco inguinal e a fenda vulvar central com
    # transição Gaussiana/Cosseno de borda zero (sem caixa retangular) para que seja 100%
    # visível e natural na câmara 3D frontal e inferior!
    w_px = warped_rgb.load()
    for y in range(1080, 1250):
        u_v = (y - 1080) / 170.0
        envelope_y = math.sin(max(0.0, min(1.0, u_v)) * math.pi) ** 1.25
        for x in range(970, 1079):
            dx = x - 1024.0
            abs_dx = abs(dx)
            if abs_dx > 48.0:
                continue
            envelope_x = 0.5 * (1.0 + math.cos(min(1.0, abs_dx / 48.0) * math.pi))
            env_2d = envelope_y * envelope_x

            r_w, g_w, b_w = w_px[x, y]
            # Equaliza suavemente o fundo pélvico em direção a (213, 162, 140) apenas dentro do envelope 2D
            r = int(r_w * (1.0 - 0.55 * env_2d) + 213 * (0.55 * env_2d))
            g = int(g_w * (1.0 - 0.55 * env_2d) + 162 * (0.55 * env_2d))
            b = int(b_w * (1.0 - 0.55 * env_2d) + 140 * (0.55 * env_2d))

            # A) Fenda vulvar central e pequenos lábios (abs_dx <= 6.5px):
            if abs_dx <= 6.5:
                f_fenda = ((1.0 - (abs_dx / 6.5) ** 1.5) * envelope_y)
                alvo_fenda_r = 112 if abs_dx <= 1.8 else 148
                alvo_fenda_g = 66 if abs_dx <= 1.8 else 95
                alvo_fenda_b = 55 if abs_dx <= 1.8 else 80
                peso = 0.88 * f_fenda
                r = int(r * (1.0 - peso) + alvo_fenda_r * peso)
                g = int(g * (1.0 - peso) + alvo_fenda_g * peso)
                b = int(b * (1.0 - peso) + alvo_fenda_b * peso)

            # B) Volume iluminado dos grandes lábios (abs_dx in 6.5..19.5px):
            elif 6.5 < abs_dx <= 19.5:
                f_labio = math.sin(((abs_dx - 6.5) / 13.0) * math.pi) * envelope_y
                r = min(255, int(r + 8 * f_labio))
                g = min(255, int(g + 5 * f_labio))
                b = min(255, int(b + 4 * f_labio))

            # C) Sulco inguinal externo que contorna a vulva (abs_dx in 19.5..32px):
            elif 19.5 < abs_dx <= 32.0:
                f_sulco = math.sin(((abs_dx - 19.5) / 12.5) * math.pi) * envelope_y
                r = max(0, int(r - 12 * f_sulco))
                g = max(0, int(g - 13 * f_sulco))
                b = max(0, int(b - 12 * f_sulco))

            w_px[x, y] = (r, g, b)

    # 5. Calibração do Corpo Inteiro (`corpo_realista`: Pernas, Coxas, Braços, Pescoço, Mãos):
    # Calibramos `(252, 226, 211)` exatamente para `(214, 163, 141)` — o MESMO RGB do ventre e ancas!
    base_rgb = base_im.convert("RGB")
    fator_r = 214.0 / 252.0
    fator_g = 163.0 / 226.0
    fator_b = 141.0 / 211.0
    r_b, g_b, b_b = base_rgb.split()
    corpo_realista = Image.merge(
        "RGB",
        (
            r_b.point(lambda p: max(0, min(255, int(p * fator_r)))),
            g_b.point(lambda p: max(0, min(255, int(p * fator_g)))),
            b_b.point(lambda p: max(0, min(255, int(p * fator_b)))),
        ),
    )

    # Sombreamento cilíndrico 3D subtil nas coxas/pernas (centrado em 0 para não clarear o tom médio)
    cr_px = corpo_realista.load()
    for y in range(1070, H):
        env_perna = min(1.0, (y - 1070) / 100.0)
        fator_joelho = math.exp(-((y - 1510.0) / 55.0) ** 2) * 0.4
        for x0, x1 in ((0, 488), (1560, 2048)):
            larg = x1 - x0
            for x in range(x0, x1):
                u = (x - x0) / larg
                onda_cilindro = math.cos((u - 0.5) * math.pi * 2.0)
                delta = int((3.5 * onda_cilindro - 3.0 * fator_joelho) * env_perna)
                r, g, b = cr_px[x, y]
                cr_px[x, y] = (
                    max(0, min(255, r + delta)),
                    max(0, min(255, g + delta)),
                    max(0, min(255, b + delta)),
                )

    # 6. Harmonização Multi-Banda e Máscara de Costura 3D-Aware (`janela_tronco`):
    blur_corpo = corpo_realista.filter(ImageFilter.GaussianBlur(42.0))
    blur_warped = warped_rgb.filter(ImageFilter.GaussianBlur(42.0))

    canais_corrigidos = []
    for ch_w, ch_bw, ch_bc in zip(warped_rgb.split(), blur_warped.split(), blur_corpo.split()):
        corrigido = ImageChops.add(ch_w, ImageChops.subtract(ch_bc, ch_bw, scale=1.15), scale=1.0)
        canais_corrigidos.append(corrigido)
    warped_harmonizado = Image.merge("RGB", tuple(canais_corrigidos))

    foco_frontal = Image.new("L", (W, H), 0)
    d_ff = ImageDraw.Draw(foco_frontal)
    d_ff.ellipse([720, 270, 1328, 1050], fill=220)
    d_ff.polygon([(955, 980), (1093, 980), (1060, 1245), (988, 1245)], fill=255)
    foco_frontal = foco_frontal.filter(ImageFilter.GaussianBlur(32.0))
    tronco_final = Image.composite(warped_rgb, warped_harmonizado, foco_frontal)

    janela_tronco = Image.new("L", (W, H), 0)
    d_jt = ImageDraw.Draw(janela_tronco)
    d_jt.rounded_rectangle([525, 195, 1523, 1070], radius=85, fill=255)
    d_jt.polygon([(920, 1020), (1128, 1020), (1068, 1255), (980, 1255)], fill=255)
    d_jt.ellipse([830, 90, 1218, 235], fill=0)
    janela_tronco = janela_tronco.filter(ImageFilter.GaussianBlur(28.0))

    mask_vulva = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask_vulva).ellipse([986, 1090, 1062, 1245], fill=255)
    mask_vulva = mask_vulva.filter(ImageFilter.GaussianBlur(14.0))
    janela_tronco = ImageChops.lighter(janela_tronco, mask_vulva)

    comp_rgb = Image.composite(tronco_final, corpo_realista, janela_tronco)

    _, _, _, alpha_orig = base_im.split()
    saida_im = Image.merge("RGBA", (*comp_rgb.split(), alpha_orig))
    saida_im.save(destino, format="PNG")


# ────────────────────────────────────────────────────────────────────────────
#  GERADOR DE TECIDOS & PADRÕES PROCEDURAIS (100% GRATUITO E INSTANTÂNEO)
# ────────────────────────────────────────────────────────────────────────────

def listar_presets_tecido() -> List[Dict[str, str]]:
    return [
        {"id": "liso_acetinado", "nome": "Cetim / Liso Com Dobras", "corSugerida": "#1a1826", "corSecundaria": "#111118"},
        {"id": "veludo_carmesim", "nome": "Veludo Carmesim Gótico", "corSugerida": "#6e1022", "corSecundaria": "#180d14"},
        {"id": "couro_abissal", "nome": "Couro Negro Abissal", "corSugerida": "#16171d", "corSecundaria": "#2b2838"},
        {"id": "renda_nocturna", "nome": "Renda & Tule Semitransparente", "corSugerida": "#1d1528", "corSecundaria": "#120e1a"},
        {"id": "malha_canelada", "nome": "Malha Canelada (Cotton Rib)", "corSugerida": "#d8d4e2", "corSecundaria": "#1c2230"},
        {"id": "jeans_escuro", "nome": "Denim / Jeans Escuro", "corSugerida": "#1e2b3c", "corSecundaria": "#141821"},
        {"id": "brocado_dourado", "nome": "Brocado Real & Ouro Velho", "corSugerida": "#241934", "corSecundaria": "#c9a227"},
        {"id": "listrado_cyber", "nome": "Listras Góticas / Darkwear", "corSugerida": "#221c2e", "corSecundaria": "#0d0e14"},
    ]


def _hex_para_rgb(cor_hex: str, fallback: Tuple[int, int, int] = (28, 24, 38)) -> Tuple[int, int, int]:
    h = (cor_hex or "").strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        return fallback
    try:
        return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    except ValueError:
        return fallback


def _gerar_padrao_tecido(
    preset_id: str,
    cor_rgb: Tuple[int, int, int],
    tamanho: Tuple[int, int] = (2048, 2048),
) -> Tuple[Image.Image, Optional[Image.Image]]:
    """
    Gera um mapa de textura RGB de alta definição (2048x2048) e opcionalmente
    um mapa modulador de Alpha (para renda/tule).
    """
    W, H = tamanho
    base = Image.new("RGB", (W, H), cor_rgb)

    if preset_id == "liso_acetinado":
        return base, None

    tw, th = 128, 128
    tile = Image.new("RGB", (tw, th), cor_rgb)
    draw = ImageDraw.Draw(tile)
    r, g, b = cor_rgb

    if preset_id == "malha_canelada":
        for x in range(0, tw, 4):
            c_claro = (min(255, r + 16), min(255, g + 16), min(255, b + 16))
            c_escuro = (max(0, r - 18), max(0, g - 18), max(0, b - 18))
            draw.line([(x, 0), (x, th)], fill=c_claro, width=2)
            draw.line([(x + 2, 0), (x + 2, th)], fill=c_escuro, width=2)

    elif preset_id == "jeans_escuro":
        for i in range(-th, tw * 2, 4):
            c1 = (min(255, r + 20), min(255, g + 22), min(255, b + 26))
            c2 = (max(0, r - 15), max(0, g - 15), max(0, b - 15))
            draw.line([(i, 0), (i - th, th)], fill=c1, width=1)
            draw.line([(i + 2, 0), (i + 2 - th, th)], fill=c2, width=1)

    elif preset_id == "couro_abissal":
        for y in range(0, th, 8):
            for x in range(0, tw, 8):
                delta = ((x * 37 + y * 13) % 24) - 12
                c = (max(0, min(255, r + delta)), max(0, min(255, g + delta)), max(0, min(255, b + delta)))
                draw.rectangle([x, y, x + 6, y + 6], fill=c)
        tile = tile.filter(ImageFilter.GaussianBlur(1.2))

    elif preset_id == "veludo_carmesim":
        for y in range(th):
            fator = int(14 * math.sin((y / th) * math.pi * 4))
            c = (max(0, min(255, r + fator)), max(0, min(255, g + fator // 2)), max(0, min(255, b + fator // 2)))
            draw.line([(0, y), (tw, y)], fill=c)

    elif preset_id == "brocado_dourado":
        ouro = (201, 162, 39)
        for y in range(0, th, 32):
            for x in range(0, tw, 32):
                cx, cy = x + 16, y + 16
                draw.polygon([(cx, cy - 12), (cx + 12, cy), (cx, cy + 12), (cx - 12, cy)], outline=ouro)
                draw.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], outline=ouro)

    elif preset_id == "listrado_cyber":
        for y in range(0, th, 32):
            c_faixa = (max(0, r - 28), max(0, g - 28), max(0, b - 28))
            draw.rectangle([0, y, tw, y + 14], fill=c_faixa)

    elif preset_id == "renda_nocturna":
        alpha_tile = Image.new("L", (tw, th), 195)
        adraw = ImageDraw.Draw(alpha_tile)
        c_renda = (min(255, r + 35), min(255, g + 35), min(255, b + 35))
        for y in range(0, th, 32):
            for x in range(0, tw, 32):
                cx, cy = x + 16, y + 16
                draw.ellipse([x + 2, y + 2, x + 30, y + 30], outline=c_renda, width=2)
                adraw.ellipse([x + 6, y + 6, x + 26, y + 26], fill=135)
                adraw.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=255)
        alpha_full = Image.new("L", (W, H))
        for yy in range(0, H, th):
            for xx in range(0, W, tw):
                base.paste(tile, (xx, yy))
                alpha_full.paste(alpha_tile, (xx, yy))
        return base, alpha_full

    for yy in range(0, H, th):
        for xx in range(0, W, tw):
            base.paste(tile, (xx, yy))
    return base, None


# ────────────────────────────────────────────────────────────────────────────
#  PROCESSAMENTO RGBA: COMPOSIÇÃO DE MOLDE + COR + ESTAMPA + SOMBRAS VRM
# ────────────────────────────────────────────────────────────────────────────

def processar_textura_atelier(
    modelo: str,
    indice_imagem: int,
    molde_id: str = "original",
    preset_tecido: str = "liso_acetinado",
    cor_primaria: str = "#1c1828",
    cor_secundaria: str = "#141824",
    brilho: float = 1.0,
    contraste: float = 1.0,
    opacidade: float = 1.0,
    preservar_dobras: float = 0.65,
    imagem_custom_b64: Optional[str] = None,
    prompt_ia: Optional[str] = None,
    modo_pele_limpa: bool = False,
) -> Dict[str, Any]:
    """
    Gera uma nova textura PNG RGBA (2048x2048) para a peça escolhida, aplicando:
    1. Se `modo_pele_limpa=True` ou `molde_id in ('pele_limpa', 'pele_evoluida')`:
       aplica a Pele Limpa ou a Pele Evoluída Realista ao Corpo (#11).
    2. Se o utilizador subiu um PNG que já é um template de roupa VRoid com fundo
       transparente (ex: blusa com recorte de coração), preserva 100% o canal Alpha
       recortado da imagem subida (sem tapar os recortes!).
    3. Caso contrário, aplica o Molde UV escolhido (`camiseta`, `cropped`, `shorts`,
       `conjunto_cropped_shorts`, etc.), preservando estritamente o canal Alpha (RGBA).
    """
    _garantir_pastas()
    garantir_moldes_uv()

    caminho = resolver_caminho_vrm(modelo)
    stem = caminho.stem
    json_data, bin_data = ler_glb(caminho)

    arq_orig = PASTA_ORIGINAIS / f"{stem}_img_{indice_imagem}_original.png"
    if not arq_orig.exists():
        arq_orig.write_bytes(extrair_bytes_imagem(json_data, bin_data, indice_imagem))

    orig_im = Image.open(arq_orig).convert("RGBA")
    W, H = orig_im.size

    # Caso 1: Limpar ou Evoluir a Pele do Corpo (Body_00_SKIN - índice 11)
    if modo_pele_limpa or molde_id in ("pele_limpa", "pele_evoluida"):
        eh_evoluida = (molde_id == "pele_evoluida")
        arq_pele = PASTA_MOLDES / ("pele_corpo_evoluida.png" if eh_evoluida else "pele_corpo_limpa.png")
        if not arq_pele.exists():
            if eh_evoluida:
                _gerar_pele_corpo_evoluida(arq_pele)
            else:
                _gerar_pele_corpo_limpa(arq_pele)
        im_final = Image.open(arq_pele).convert("RGBA").resize((W, H), Image.Resampling.LANCZOS)
        if abs(brilho - 1.0) > 0.01:
            r, g, b, a = im_final.split()
            rgb = ImageEnhance.Brightness(Image.merge("RGB", (r, g, b))).enhance(brilho)
            im_final = Image.merge("RGBA", (*rgb.split(), a))
        if abs(contraste - 1.0) > 0.01:
            r, g, b, a = im_final.split()
            rgb = ImageEnhance.Contrast(Image.merge("RGB", (r, g, b))).enhance(contraste)
            im_final = Image.merge("RGBA", (*rgb.split(), a))
        saida = PASTA_GERADOS / f"{stem}_img_{indice_imagem}_preview.png"
        im_final.save(saida, format="PNG")
        return {
            "ok": True,
            "imageIndex": indice_imagem,
            "molde": molde_id,
            "urlPreview": f"/assets/atelier/gerados/{saida.name}?t={int(saida.stat().st_mtime * 1000)}",
            "largura": W,
            "altura": H,
        }

    # 1. Carrega o Molde UV (máscara RGBA)
    mapa_arquivos_molde = {
        "original": "molde_original.png",
        "camiseta": "molde_camiseta.png",
        "cropped": "molde_cropped.png",
        "regata": "molde_regata.png",
        "shorts": "molde_shorts.png",
        "bermuda": "molde_bermuda.png",
        "calca": "molde_calca.png",
        "conjunto_camiseta_shorts": "molde_conjunto_camiseta_shorts.png",
        "conjunto_cropped_shorts": "molde_conjunto_cropped_shorts.png",
    }

    if indice_imagem != 17 and molde_id == "original":
        _, _, _, alpha_molde = orig_im.split()
        zona_top = alpha_molde
        zona_bottom = Image.new("L", (W, H), 0)
    else:
        nome_arq_molde = mapa_arquivos_molde.get(molde_id, "molde_original.png")
        caminho_molde = PASTA_MOLDES / nome_arq_molde
        if caminho_molde.exists():
            molde_im = Image.open(caminho_molde).convert("RGBA").resize((W, H), Image.Resampling.NEAREST)
            zona_top, zona_bottom, _, alpha_molde = molde_im.split()
        else:
            _, _, _, alpha_molde = orig_im.split()
            zona_top = alpha_molde
            zona_bottom = Image.new("L", (W, H), 0)

    # 2. Constrói a camada de Cor / Tecido / Imagem Customizada / IA
    cor1 = _hex_para_rgb(cor_primaria, (28, 24, 38))
    cor2 = _hex_para_rgb(cor_secundaria, (20, 24, 36))

    tecido_rgb: Optional[Image.Image] = None
    alpha_renda: Optional[Image.Image] = None
    alpha_custom_proprio: Optional[Image.Image] = None
    eh_template_vroid_transparente = False

    # 2.A: Se o utilizador pediu geração de estampa via prompt gratuito (Pollinations)
    if prompt_ia and prompt_ia.strip():
        try:
            prompt_limpo = urllib.parse.quote(
                f"seamless fabric texture pattern, {prompt_ia.strip()}, high detail, flat lighting, textile surface"
            )
            url_ia = f"https://image.pollinations.ai/prompt/{prompt_limpo}?width=1024&height=1024&nologo=true"
            req = urllib.request.Request(url_ia, headers={"User-Agent": "RavenAtelier/1.0"})
            with urllib.request.urlopen(req, timeout=25.0) as resp:
                dados_ia = resp.read()
            im_ia = Image.open(io.BytesIO(dados_ia)).convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
            tecido_rgb = im_ia
        except Exception:
            tecido_rgb = None

    # 2.B: Se o utilizador subiu uma imagem/estampa ou roupa PNG do VRoid em base64
    if tecido_rgb is None and imagem_custom_b64:
        try:
            b64_clean = imagem_custom_b64.split(",", 1)[-1]
            raw_custom = base64.b64decode(b64_clean)
            im_custom = Image.open(io.BytesIO(raw_custom)).convert("RGBA").resize((W, H), Image.Resampling.LANCZOS)
            r_c, g_c, b_c, a_c = im_custom.split()
            tecido_rgb = Image.merge("RGB", (r_c, g_c, b_c))

            # Verifica se o PNG subido já tem recorte de transparência próprio (ex: roupa VRoid com coração vazado)
            hist_a = a_c.histogram()
            pixels_transparentes = sum(hist_a[:200])
            if pixels_transparentes > (W * H * 0.03):
                alpha_custom_proprio = a_c
                eh_template_vroid_transparente = True
        except Exception:
            tecido_rgb = None

    # 2.C: Caso contrário, gera o tecido procedural escolhido (suportando 2 cores para conjuntos!)
    if tecido_rgb is None:
        tex_top, alpha_renda = _gerar_padrao_tecido(preset_tecido, cor1, (W, H))
        if molde_id.startswith("conjunto_"):
            tex_bottom, _ = _gerar_padrao_tecido(
                "jeans_escuro" if preset_tecido == "malha_canelada" else preset_tecido,
                cor2,
                (W, H),
            )
            tecido_rgb = Image.composite(tex_bottom, tex_top, zona_bottom)
        else:
            tecido_rgb = tex_top

    # 3. Preservação de Dobras e Reflexos Viscerais do VRM Original
    # Se o utilizador subiu uma roupa VRoid pronta transparente (ex: top com coração vazado),
    # não poluímos a imagem dele com os brilhos do traje antigo nas mangas/peito!
    peso_dobras = 0.0 if eh_template_vroid_transparente else max(0.0, min(1.0, float(preservar_dobras)))
    if peso_dobras > 0.01:
        _, _, _, orig_alpha = orig_im.split()
        fundo_neutro = Image.new("RGB", (W, H), (35, 35, 42))
        orig_rgb = Image.composite(orig_im.convert("RGB"), fundo_neutro, orig_alpha)
        lum = ImageOps.grayscale(orig_rgb)
        lum_realcada = ImageOps.autocontrast(lum, cutoff=2)
        sombreado = ImageChops.multiply(
            tecido_rgb,
            Image.merge("RGB", (lum_realcada, lum_realcada, lum_realcada)),
        )
        sombreado = ImageEnhance.Brightness(sombreado).enhance(1.45)
        tecido_rgb = Image.blend(tecido_rgb, sombreado, peso_dobras * 0.65)

    # 4. Ajustes Finais de Brilho e Contraste
    if abs(brilho - 1.0) > 0.01:
        tecido_rgb = ImageEnhance.Brightness(tecido_rgb).enhance(max(0.1, min(3.0, float(brilho))))
    if abs(contraste - 1.0) > 0.01:
        tecido_rgb = ImageEnhance.Contrast(tecido_rgb).enhance(max(0.2, min(3.0, float(contraste))))

    # 5. Canal Alpha Estrito (RGBA)
    if alpha_custom_proprio is not None:
        if molde_id == "original":
            # Usa 100% o recorte Alpha da roupa PNG subida pelo utilizador
            alpha_final = alpha_custom_proprio
        else:
            # Interseta o molde escolhido com o recorte Alpha do PNG subido (mantendo o coração vazado transparente!)
            alpha_final = ImageChops.multiply(alpha_molde, alpha_custom_proprio)
    else:
        alpha_final = alpha_molde

    if alpha_renda is not None:
        alpha_final = ImageChops.multiply(alpha_final, alpha_renda)
    if opacidade < 0.99:
        fator_op = max(0.05, min(1.0, float(opacidade)))
        alpha_final = alpha_final.point(lambda p: int(p * fator_op))

    r_out, g_out, b_out = tecido_rgb.split()
    im_final = Image.merge("RGBA", (r_out, g_out, b_out, alpha_final))

    saida = PASTA_GERADOS / f"{stem}_img_{indice_imagem}_preview.png"
    im_final.save(saida, format="PNG")

    return {
        "ok": True,
        "modelo": caminho.name,
        "imageIndex": indice_imagem,
        "molde": molde_id,
        "presetTecido": preset_tecido,
        "urlPreview": f"/assets/atelier/gerados/{saida.name}?t={int(saida.stat().st_mtime * 1000)}",
        "largura": W,
        "altura": H,
    }


# ────────────────────────────────────────────────────────────────────────────
#  REINJEÇÃO BINÁRIA NO BUFFER DO VRM (COM ALINHAMENTO GLTF DE 4 BYTES)
# ────────────────────────────────────────────────────────────────────────────

def reinjetar_textura_no_vrm(
    modelo: str,
    indice_imagem: int,
    usar_preview: bool = True,
    png_b64: Optional[str] = None,
    restaurar_original: bool = False,
) -> Dict[str, Any]:
    """
    Substitui os bytes da imagem `indice_imagem` no chunk BIN do ficheiro .vrm,
    recalcula os byteOffsets de todos os bufferViews seguintes, alinha a 4 bytes
    e grava o ficheiro .vrm atualizado (criando backup .vrm.bak na primeira vez).
    """
    _garantir_pastas()
    caminho = resolver_caminho_vrm(modelo)
    stem = caminho.stem

    backup_vrm = PASTA_ORIGINAIS / f"{caminho.name}.bak"
    if not backup_vrm.exists():
        shutil.copy2(caminho, backup_vrm)

    json_data, bin_data = ler_glb(caminho)
    imagens = json_data.get("images", [])
    if indice_imagem < 0 or indice_imagem >= len(imagens):
        raise IndexError(f"Índice de imagem {indice_imagem} inválido.")

    arq_orig = PASTA_ORIGINAIS / f"{stem}_img_{indice_imagem}_original.png"
    if not arq_orig.exists():
        arq_orig.write_bytes(extrair_bytes_imagem(json_data, bin_data, indice_imagem))

    if restaurar_original:
        novos_bytes = arq_orig.read_bytes()
    elif png_b64:
        b64_clean = png_b64.split(",", 1)[-1]
        raw_in = base64.b64decode(b64_clean)
        with Image.open(io.BytesIO(raw_in)) as im_in:
            buf = io.BytesIO()
            im_in.convert("RGBA").save(buf, format="PNG")
            novos_bytes = buf.getvalue()
    elif usar_preview:
        arq_prev = PASTA_GERADOS / f"{stem}_img_{indice_imagem}_preview.png"
        if not arq_prev.exists():
            raise FileNotFoundError("Nenhuma pré-visualização gerada para injetar neste índice.")
        novos_bytes = arq_prev.read_bytes()
    else:
        raise ValueError("Nenhuma fonte de imagem fornecida para reinjeção.")

    bv_alvo_idx = imagens[indice_imagem]["bufferView"]
    buffer_views = json_data["bufferViews"]
    bv_alvo = buffer_views[bv_alvo_idx]

    old_offset = int(bv_alvo.get("byteOffset", 0))
    old_length = int(bv_alvo["byteLength"])

    offsets_posteriores = [
        int(bv.get("byteOffset", 0))
        for idx, bv in enumerate(buffer_views)
        if idx != bv_alvo_idx and int(bv.get("byteOffset", 0)) > old_offset
    ]
    old_next_offset = min(offsets_posteriores) if offsets_posteriores else len(bin_data)

    new_length = len(novos_bytes)
    pad_new = (4 - (new_length % 4)) % 4
    bloco_novo_alinhado = novos_bytes + (b"\x00" * pad_new)
    new_next_offset = old_offset + len(bloco_novo_alinhado)

    delta_offset = new_next_offset - old_next_offset

    novo_bin = bin_data[:old_offset] + bloco_novo_alinhado + bin_data[old_next_offset:]

    bv_alvo["byteLength"] = new_length
    for idx, bv in enumerate(buffer_views):
        if idx != bv_alvo_idx and int(bv.get("byteOffset", 0)) >= old_next_offset:
            bv["byteOffset"] = int(bv.get("byteOffset", 0)) + delta_offset

    glb_final = empacotar_glb(json_data, novo_bin)
    caminho.write_bytes(glb_final)

    arq_atual = PASTA_GERADOS / f"{stem}_img_{indice_imagem}_atual.png"
    arq_atual.write_bytes(novos_bytes)

    return {
        "ok": True,
        "modelo": caminho.name,
        "imageIndex": indice_imagem,
        "oldByteLength": old_length,
        "newByteLength": new_length,
        "totalVrmBytes": len(glb_final),
        "restaurado": restaurar_original,
        "urlAtual": f"/assets/atelier/gerados/{arq_atual.name}?t={int(arq_atual.stat().st_mtime * 1000)}",
    }


# ────────────────────────────────────────────────────────────────────────────
#  CENÁRIOS & FUNDOS DA CASA DA RAVEN (HORA DO DIA + UPLOAD CUSTOMIZADO)
# ────────────────────────────────────────────────────────────────────────────

PASTA_FUNDOS = PASTA_ASSETS / "fundos"
ARQUIVO_FUNDOS_CONFIG = PASTA_FUNDOS / "fundos_config.json"


def listar_fundos_casa() -> Dict[str, Any]:
    """Lista todos os fundos canónicos e personalizados disponíveis para a Consola."""
    PASTA_FUNDOS.mkdir(parents=True, exist_ok=True)
    fundos = []
    padroes = {
        "amanhecer": "/assets/fundos/fundo_amanhecer.png",
        "dia": "/assets/fundos/fundo_dia.png",
        "noite": "/assets/fundos/fundo_noite.png",
        "madrugada": "/assets/fundos/fundo_madrugada.png",
    }
    
    for f in sorted(PASTA_FUNDOS.glob("*.png")):
        if f.name.endswith(".bak.png"):
            continue
        hora_alvo = None
        for h in ("amanhecer", "dia", "noite", "madrugada"):
            if f.name == f"fundo_{h}.png":
                hora_alvo = h
                break
        fundos.append({
            "nome": f.stem,
            "arquivo": f.name,
            "hora": hora_alvo or "galeria",
            "url": f"/assets/fundos/{f.name}?t={int(f.stat().st_mtime * 1000)}",
            "tamanhoBytes": f.stat().st_size,
        })

    config_salva = {}
    if ARQUIVO_FUNDOS_CONFIG.exists():
        try:
            config_salva = json.loads(ARQUIVO_FUNDOS_CONFIG.read_text(encoding="utf-8"))
        except Exception:
            config_salva = {}

    return {
        "ok": True,
        "fundos": fundos,
        "padroes": padroes,
        "config": config_salva,
    }


def salvar_fundo_casa(
    nome: str,
    imagem_b64: str,
    alvo_hora: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Grava uma imagem subida pelo utilizador em public/assets/fundos/.
    Se alvo_hora for 'amanhecer', 'dia', 'noite' ou 'madrugada', associa ou substitui
    o fundo correspondente com backup automático do original.
    """
    PASTA_FUNDOS.mkdir(parents=True, exist_ok=True)
    clean_b64 = imagem_b64.split(",", 1)[-1]
    raw_bytes = base64.b64decode(clean_b64)

    with Image.open(io.BytesIO(raw_bytes)) as im_in:
        im_rgb = im_in.convert("RGB")
        # Limita resolução máxima para 1920x1080 com interpolação suave Lanczos
        max_w, max_h = 1920, 1080
        if im_rgb.width > max_w or im_rgb.height > max_h:
            im_rgb.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)

        alvo_hora_clean = (alvo_hora or "").strip().lower()
        if alvo_hora_clean in ("amanhecer", "dia", "noite", "madrugada"):
            destino = PASTA_FUNDOS / f"fundo_{alvo_hora_clean}.png"
            backup = PASTA_FUNDOS / f"fundo_{alvo_hora_clean}.original.bak.png"
            if destino.exists() and not backup.exists():
                shutil.copy2(destino, backup)
            im_rgb.save(destino, format="PNG", optimize=True)
            arquivo_salvo = destino
        else:
            ts = int(time.time())
            safe_name = "".join(c for c in (nome or "cenario") if c.isalnum() or c in ("-", "_")).lower()
            arquivo_salvo = PASTA_FUNDOS / f"custom_{safe_name}_{ts}.png"
            im_rgb.save(arquivo_salvo, format="PNG", optimize=True)

    return {
        "ok": True,
        "nome": arquivo_salvo.stem,
        "arquivo": arquivo_salvo.name,
        "alvoHora": alvo_hora_clean if alvo_hora_clean in ("amanhecer", "dia", "noite", "madrugada") else None,
        "url": f"/assets/fundos/{arquivo_salvo.name}?t={int(arquivo_salvo.stat().st_mtime * 1000)}",
    }


def salvar_config_fundos(config: Dict[str, Any]) -> Dict[str, Any]:
    """Persiste as preferências do Atelier de Fundos em public/assets/fundos/fundos_config.json."""
    PASTA_FUNDOS.mkdir(parents=True, exist_ok=True)
    ARQUIVO_FUNDOS_CONFIG.write_text(json.dumps(config, indent=2, ensure_ascii=False), encoding="utf-8")
    return {"ok": True, "config": config}

