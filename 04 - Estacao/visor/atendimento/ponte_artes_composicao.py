"""Composição, camadas, geração e miniaturas de artes do Palco.

Extraído de `ponte_muse.py` para manter o módulo abaixo do teto de 2.500 linhas.
Os caminhos (`CHAMADOS_FOTOS_PADRAO`, `DRIVE_MERCURIO_PADRAO`, `ARTE_DESKTOP_PADRAO`,
`GEMINI_KEY_PATH`) e `_pastas_artes_debug` são resolvidos dinamicamente via
`ponte_muse` quando carregado, preservando compatibilidade com monkeypatches
em testes.
"""

from __future__ import annotations

import base64
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any
from urllib.parse import quote

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from atendimento import chamados_store, db
else:
    from . import chamados_store, db

PASTA_ATENDIMENTO = Path(__file__).resolve().parent
PASTA_VISOR = PASTA_ATENDIMENTO.parent
GEMINI_KEY_PATH = PASTA_ATENDIMENTO / "gemini_key.txt"
CHAMADOS_FOTOS_PADRAO = chamados_store.CHAMADOS_FOTOS_PADRAO
DRIVE_MERCURIO_PADRAO = Path(r"I:\Meu Drive\mercurio")
ARTE_DESKTOP_PADRAO = Path(r"C:\Users\marcu\Desktop\todos_desenhos_transparentes")
_EXTS_FOTO = chamados_store.EXTS_FOTO

MAX_ARTE_UPLOAD_BYTES = 12_000_000
_EXTS_ARTE_UPLOAD = {".png", ".jpg", ".jpeg", ".webp"}
_CORES_CAMADA = {"papel": (238, 231, 212), "tinta": (32, 26, 18), "osso": (232, 220, 195)}
_ARTES_THUMB_CACHE: dict[tuple[str, int, int], tuple[bytes, str]] = {}


def _pm(attr: str, fallback: Any) -> Any:
    """Resolve atributos no módulo `ponte_muse` vivo para respeitar patches de teste."""
    mod = sys.modules.get("atendimento.ponte_muse") or sys.modules.get("ponte_muse")
    return getattr(mod, attr, fallback) if mod is not None else fallback


def _invalidar_cache_debug() -> None:
    mod_a = sys.modules.get("atendimento.ponte_artes") or sys.modules.get("ponte_artes")
    fn = getattr(mod_a, "invalidar_cache_debug", None) if mod_a is not None else None
    if callable(fn):
        fn()


def _pastas_debug(pasta_drive: Path | None = None) -> dict[str, tuple[str, Path]]:
    drive = pasta_drive or _pm("DRIVE_MERCURIO_PADRAO", DRIVE_MERCURIO_PADRAO)
    fn = _pm("_pastas_artes_debug", None)
    if callable(fn):
        return fn(drive)
    pub = drive / "02 - Mercurio para Raven" / "publicacoes"
    fotos = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    acervo = _pm("ARTE_DESKTOP_PADRAO", ARTE_DESKTOP_PADRAO)
    return {
        "acervo": ("Acervo PNG", acervo),
        "previas": ("Prévias JPG", pub / "catalogo-completo-1-1-62"),
        "flash": ("Composições flash reais", pub / "composicoes-flash-reais-2026-12-11-31"),
        "curadoria": ("Curadoria", pub / "curadoria-catalogo-2026-12-10"),
        "recortes": ("Recortes do PDF", Path.home() / "Downloads" / "acervo-62-pngs"),
        "posts": ("Storys e posts", fotos),
        "fundos": ("Fundos e texturas", fotos / "fundos"),
    }


def _numero_de_nome(nome: str) -> int | None:
    achado = re.match(r"^(\d+)", nome)
    return int(achado.group(1)) if achado else None


def _pasta_fundos() -> Path:
    fotos = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    pasta = fotos / "fundos"
    pasta.mkdir(parents=True, exist_ok=True)
    return pasta


def _montar_composicao(payload: dict[str, Any]) -> dict[str, Any]:
    """Monta a imagem no formato da pilha (post 4:5 / story ou reel 9:16) com a moldura oficial."""
    from io import BytesIO

    from PIL import Image, ImageDraw, ImageFont

    drive = _pm("DRIVE_MERCURIO_PADRAO", DRIVE_MERCURIO_PADRAO)
    fotos_dir = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    base = _pastas_debug(drive).get(grupo, (None, None))[1]
    fonte = (base / nome) if base is not None and nome else None
    if fonte is None or not fonte.is_file():
        raise ValueError("arquivo da arte nao encontrado")
    serie = str(payload.get("serie") or "").strip()
    preco = str(payload.get("preco") or "").strip()
    titulo = str(payload.get("titulo") or fonte.stem).strip()[:120]

    largura, altura = (1408, 1760) if formato == "post" else (1080, 1920)
    papel = (238, 231, 212)
    tinta = (32, 26, 18)
    osso = (232, 220, 195)
    fundo_nome = Path(str(payload.get("fundo") or "")).name
    fundo_escuro = False
    if fundo_nome:
        caminho_fundo = _pasta_fundos() / fundo_nome
        if not caminho_fundo.is_file():
            raise ValueError("fundo nao encontrado - envia o fundo primeiro")
        fundo_img = Image.open(caminho_fundo).convert("RGB")
        proporcao_alvo = largura / altura
        proporcao_fundo = fundo_img.width / fundo_img.height
        if proporcao_fundo > proporcao_alvo:
            nova_largura = int(fundo_img.height * proporcao_alvo)
            x0 = (fundo_img.width - nova_largura) // 2
            fundo_img = fundo_img.crop((x0, 0, x0 + nova_largura, fundo_img.height))
        elif proporcao_fundo < proporcao_alvo:
            nova_altura = int(fundo_img.width / proporcao_alvo)
            y0 = (fundo_img.height - nova_altura) // 2
            fundo_img = fundo_img.crop((0, y0, fundo_img.width, y0 + nova_altura))
        tela = fundo_img.resize((largura, altura), Image.LANCZOS)
        fundo_escuro = tela.convert("L").resize((1, 1)).getpixel((0, 0)) < 110
    else:
        tela = Image.new("RGB", (largura, altura), papel)
    arte = Image.open(fonte).convert("RGBA")
    bbox = arte.getbbox()
    if bbox:
        arte = arte.crop(bbox)
    margem = int(largura * 0.085)
    alvo_w = largura - margem * 2
    escala = alvo_w / arte.width
    nova_h = int(arte.height * escala)
    max_h = int(altura * 0.72)
    if nova_h > max_h:
        escala = max_h / arte.height
        alvo_w = int(arte.width * escala)
        nova_h = max_h
    arte_r = arte.resize((alvo_w, nova_h), Image.LANCZOS)
    tela.paste(arte_r, ((largura - alvo_w) // 2, int(altura * 0.16)), arte_r)

    def _fonte(size: int):
        for nome_f in ("arialbd.ttf", "DejaVuSans-Bold.ttf"):
            try:
                return ImageFont.truetype(nome_f, size)
            except OSError:
                continue
        return ImageFont.load_default()

    moldura_nome = (
        "05b_moldura_serie_principal_TRANSPARENTE.png"
        if "principal" in serie.lower()
        else "06b_moldura_serie_300_TRANSPARENTE.png"
    )
    raiz_repo = PASTA_VISOR.parent.parent
    pasta_moldura = None
    for cand_mol in (
        raiz_repo
        / "02 - ArtOfBlackPlague"
        / "criacoes"
        / "laia-flash-2026-12"
        / "templates_limpos"
        / moldura_nome,
        drive
        / "01 - Raven para Mercurio"
        / "laia-flash-2026-12"
        / "transparentes"
        / moldura_nome,
    ):
        if cand_mol.is_file():
            pasta_moldura = cand_mol
            break
    if pasta_moldura is not None:
        mol = Image.open(pasta_moldura).convert("RGBA").resize((largura, altura), Image.LANCZOS)
        tela.paste(mol, (0, 0), mol)
    else:
        d0 = ImageDraw.Draw(tela)
        linha_moldura = osso if fundo_escuro else tinta
        d0.rectangle([36, 36, largura - 37, altura - 37], outline=linha_moldura, width=4)
        d0.rectangle([52, 52, largura - 53, altura - 53], outline=linha_moldura, width=2)
    d = ImageDraw.Draw(tela)
    rotulo = " ".join(x for x in [serie.upper() if serie else "", preco] if x).strip(" ·")
    if rotulo:
        f_selo = _fonte(max(20, largura // 46))
        caixa = d.textbbox((0, 0), rotulo, font=f_selo)
        tw = caixa[2] - caixa[0]
        th = caixa[3] - caixa[1]
        pad = 14
        sx1 = largura - 64 - tw - pad * 2
        sy1 = 64
        sx2 = largura - 64
        sy2 = sy1 + th + pad * 2
        d.rounded_rectangle([sx1, sy1, sx2, sy2], radius=10, fill=tinta, outline=tinta, width=2)
        d.text((sx1 + pad - caixa[0], sy1 + pad - caixa[1]), rotulo, font=f_selo, fill=papel)
    if titulo:
        f_tit = _fonte(max(24, largura // 34))
        caixa_t = d.textbbox((0, 0), titulo.upper(), font=f_tit)
        twt = caixa_t[2] - caixa_t[0]
        d.text(
            ((largura - twt) // 2 - caixa_t[0], altura - 118 - caixa_t[1]),
            titulo.upper(),
            font=f_tit,
            fill=(osso if fundo_escuro else tinta),
        )
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    sufixo_destino = "fundo" if fundo_nome else "montado"
    destino_nome = f"{seguro}-{formato}-{sufixo_destino}.png"
    destino = fotos_dir / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    buf = BytesIO()
    tela.save(buf, format="PNG", optimize=True)
    destino.write_bytes(buf.getvalue())
    con_cf = db.connect(db.DB_PATH)
    try:
        con_cf.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cf.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (
                destino_nome.lower(),
                "montado no Palco com fundo" if fundo_nome else "montado no Palco",
                db.iso(),
            ),
        )
        con_cf.commit()
    finally:
        con_cf.close()
    palacio_id_montar: int | None = None
    bruto_pal_montar = payload.get("palacio_id")
    if bruto_pal_montar not in (None, ""):
        try:
            palacio_id_montar = int(bruto_pal_montar)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
        papel_montar = str(payload.get("papel") or "capa").strip().lower()
        if papel_montar not in ("capa", "post", "story", "reel"):
            raise ValueError("papel invalido")
        con_pm = db.connect(db.DB_PATH)
        try:
            if (
                con_pm.execute(
                    "SELECT id FROM palacio_itens WHERE id=?", (palacio_id_montar,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
            con_pm.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            if papel_montar == "capa":
                capa_ex_pm = con_pm.execute(
                    "SELECT id FROM publicacao_imagens WHERE palacio_id=? AND papel='capa' ORDER BY ordem LIMIT 1",
                    (palacio_id_montar,),
                ).fetchone()
                if capa_ex_pm:
                    con_pm.execute(
                        "UPDATE publicacao_imagens SET nome=?, grupo='posts', arte_numero=NULL WHERE id=?",
                        (destino_nome, capa_ex_pm[0]),
                    )
                else:
                    con_pm.execute(
                        "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                        " VALUES (?,?,?,?,?,?,?)",
                        (palacio_id_montar, 1, None, destino_nome, "posts", "capa", db.iso()),
                    )
            else:
                ordem_pm = con_pm.execute(
                    "SELECT COALESCE(MAX(ordem),0)+1 FROM publicacao_imagens WHERE palacio_id=?",
                    (palacio_id_montar,),
                ).fetchone()[0]
                con_pm.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?,?)",
                    (palacio_id_montar, int(ordem_pm), None, destino_nome, "posts", papel_montar, db.iso()),
                )
            con_pm.commit()
        finally:
            con_pm.close()
    _invalidar_cache_debug()
    retorno_montar: dict[str, Any] = {
        "ok": True,
        "arquivo": destino_nome,
        "formato": formato,
    }
    if fundo_nome:
        retorno_montar["fundo"] = fundo_nome
    if palacio_id_montar is not None:
        retorno_montar["palacio_id"] = palacio_id_montar
    return retorno_montar


def _frac_cam(v: Any, padrao: float) -> float:
    try:
        return max(0.0, min(1.0, float(v)))
    except (TypeError, ValueError):
        return padrao


def _cor_camada(valor: Any, padrao: tuple[int, int, int]) -> tuple[int, int, int]:
    txt = str(valor or "").strip().lower()
    if txt in _CORES_CAMADA:
        return _CORES_CAMADA[txt]
    if re.fullmatch(r"#[0-9a-f]{6}", txt):
        return (int(txt[1:3], 16), int(txt[3:5], 16), int(txt[5:7], 16))
    return padrao


def _fonte_camada(size: int):
    from PIL import ImageFont

    for nome_f in ("arialbd.ttf", "DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(nome_f, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _resolver_imagem_camada(grupo: str, nome: str) -> Path:
    seguro = Path(str(nome or "")).name
    if not seguro:
        raise ValueError("camada sem nome de ficheiro")
    if grupo == "fundos":
        base = _pasta_fundos()
    else:
        base = _pastas_debug().get(grupo, (None, None))[1]
    caminho = (base / seguro) if base is not None else None
    if caminho is None or not caminho.is_file():
        raise ValueError(f"imagem da camada nao encontrada: {grupo}:{seguro}")
    return caminho


def _desenhar_moldura_e_rotulos(tela, serie: str, preco: str, titulo: str, fundo_escuro: bool) -> None:
    from PIL import Image, ImageDraw

    drive = _pm("DRIVE_MERCURIO_PADRAO", DRIVE_MERCURIO_PADRAO)
    largura, altura = tela.size
    papel = (238, 231, 212)
    tinta = (32, 26, 18)
    osso = (232, 220, 195)
    moldura_nome = (
        "05b_moldura_serie_principal_TRANSPARENTE.png"
        if "principal" in serie.lower()
        else "06b_moldura_serie_300_TRANSPARENTE.png"
    )
    raiz_repo = PASTA_VISOR.parent.parent
    pasta_moldura = None
    for cand_mol in (
        raiz_repo / "02 - ArtOfBlackPlague" / "criacoes" / "laia-flash-2026-12" / "templates_limpos" / moldura_nome,
        drive / "01 - Raven para Mercurio" / "laia-flash-2026-12" / "transparentes" / moldura_nome,
    ):
        if cand_mol.is_file():
            pasta_moldura = cand_mol
            break
    if pasta_moldura is not None:
        mol = Image.open(pasta_moldura).convert("RGBA").resize((largura, altura), Image.LANCZOS)
        tela.paste(mol, (0, 0), mol)
    else:
        d0 = ImageDraw.Draw(tela)
        linha_moldura = osso if fundo_escuro else tinta
        d0.rectangle([36, 36, largura - 37, altura - 37], outline=linha_moldura, width=4)
        d0.rectangle([52, 52, largura - 53, altura - 53], outline=linha_moldura, width=2)
    d = ImageDraw.Draw(tela)
    rotulo = " ".join(x for x in [serie.upper() if serie else "", preco] if x).strip(" ·")
    if rotulo:
        f_selo = _fonte_camada(max(20, largura // 46))
        caixa = d.textbbox((0, 0), rotulo, font=f_selo)
        tw = caixa[2] - caixa[0]
        th = caixa[3] - caixa[1]
        pad = 14
        sx1 = largura - 64 - tw - pad * 2
        sy1 = 64
        sx2 = largura - 64
        sy2 = sy1 + th + pad * 2
        d.rounded_rectangle([sx1, sy1, sx2, sy2], radius=10, fill=tinta, outline=tinta, width=2)
        d.text((sx1 + pad - caixa[0], sy1 + pad - caixa[1]), rotulo, font=f_selo, fill=papel)
    if titulo:
        f_tit = _fonte_camada(max(24, largura // 34))
        caixa_t = d.textbbox((0, 0), titulo.upper(), font=f_tit)
        twt = caixa_t[2] - caixa_t[0]
        d.text(
            ((largura - twt) // 2 - caixa_t[0], altura - 118 - caixa_t[1]),
            titulo.upper(),
            font=f_tit,
            fill=(osso if fundo_escuro else tinta),
        )


def _render_camadas(payload: dict[str, Any]):
    """Renderiza fundo -> matriz -> camadas. Nunca escreve no disco."""
    from PIL import Image, ImageDraw

    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    fonte = _resolver_imagem_camada(grupo, nome)
    serie = str(payload.get("serie") or "").strip()
    preco = str(payload.get("preco") or "").strip()
    titulo = str(payload.get("titulo") or fonte.stem).strip()[:120]
    largura, altura = (1408, 1760) if formato == "post" else (1080, 1920)
    papel = (238, 231, 212)
    tinta = (32, 26, 18)
    fundo_escuro = False
    fundo_nome = Path(str(payload.get("fundo") or "")).name
    if fundo_nome:
        caminho_fundo = _pasta_fundos() / fundo_nome
        if not caminho_fundo.is_file():
            raise ValueError("fundo nao encontrado - envia o fundo primeiro")
        fundo_img = Image.open(caminho_fundo).convert("RGB")
        proporcao_alvo = largura / altura
        proporcao_fundo = fundo_img.width / fundo_img.height
        if proporcao_fundo > proporcao_alvo:
            nova_largura = int(fundo_img.height * proporcao_alvo)
            x0 = (fundo_img.width - nova_largura) // 2
            fundo_img = fundo_img.crop((x0, 0, x0 + nova_largura, fundo_img.height))
        elif proporcao_fundo < proporcao_alvo:
            nova_altura = int(fundo_img.width / proporcao_alvo)
            y0 = (fundo_img.height - nova_altura) // 2
            fundo_img = fundo_img.crop((0, y0, fundo_img.width, y0 + nova_altura))
        tela = fundo_img.resize((largura, altura), Image.LANCZOS)
        fundo_escuro = tela.convert("L").resize((1, 1)).getpixel((0, 0)) < 110
    else:
        tela = Image.new("RGB", (largura, altura), papel)
    arte = Image.open(fonte).convert("RGBA")
    bbox = arte.getbbox()
    if bbox:
        arte = arte.crop(bbox)
    margem = int(largura * 0.085)
    alvo_w = largura - margem * 2
    escala = alvo_w / arte.width
    nova_h = int(arte.height * escala)
    max_h = int(altura * 0.72)
    if nova_h > max_h:
        escala = max_h / arte.height
        alvo_w = int(arte.width * escala)
        nova_h = max_h
    arte_r = arte.resize((alvo_w, nova_h), Image.LANCZOS)
    tela.paste(arte_r, ((largura - alvo_w) // 2, int(altura * 0.16)), arte_r)

    camadas = payload.get("camadas") or []
    if not isinstance(camadas, list) or len(camadas) > 12:
        raise ValueError("camadas invalidas (lista de ate 12)")
    viu_moldura = False
    for camada in camadas:
        if not isinstance(camada, dict):
            raise ValueError("camada invalida")
        tipo = str(camada.get("tipo") or "").strip().lower()
        if tipo == "imagem":
            caminho = _resolver_imagem_camada(
                str(camada.get("grupo") or "posts").strip(),
                str(camada.get("nome") or ""),
            )
            sobre = Image.open(caminho).convert("RGBA")
            bbox_s = sobre.getbbox()
            if bbox_s:
                sobre = sobre.crop(bbox_s)
            frac_larg = _frac_cam(camada.get("largura"), 0.3) or 0.3
            alvo_w_s = max(8, int(largura * frac_larg))
            alvo_h_s = max(8, int(sobre.height * alvo_w_s / max(1, sobre.width)))
            sobre = sobre.resize((alvo_w_s, alvo_h_s), Image.LANCZOS)
            opacidade = _frac_cam(camada.get("opacidade"), 1.0)
            if opacidade < 1.0:
                alfa = sobre.split()[3].point(lambda p: int(p * opacidade))
                sobre.putalpha(alfa)
            cx = int(largura * _frac_cam(camada.get("x"), 0.5))
            cy = int(altura * _frac_cam(camada.get("y"), 0.5))
            tela.paste(sobre, (cx - alvo_w_s // 2, cy - alvo_h_s // 2), sobre)
        elif tipo == "texto":
            texto_c = str(camada.get("texto") or "").strip()[:200]
            if not texto_c:
                raise ValueError("camada de texto vazia")
            try:
                tam = int(camada.get("tamanho") or max(24, largura // 34))
            except (TypeError, ValueError):
                tam = max(24, largura // 34)
            tam = max(12, min(220, tam))
            cor_c = _cor_camada(camada.get("cor"), tinta)
            f_c = _fonte_camada(tam)
            d_c = ImageDraw.Draw(tela)
            caixa_c = d_c.textbbox((0, 0), texto_c, font=f_c)
            tw_c = caixa_c[2] - caixa_c[0]
            px = int(largura * _frac_cam(camada.get("x"), 0.5)) - tw_c // 2 - caixa_c[0]
            py = int(altura * _frac_cam(camada.get("y"), 0.5))
            d_c.text((px, py), texto_c, font=f_c, fill=cor_c)
        elif tipo == "moldura":
            _desenhar_moldura_e_rotulos(tela, serie, preco, titulo, fundo_escuro)
            viu_moldura = True
        else:
            raise ValueError(f"tipo de camada invalido: {tipo}")
    if not viu_moldura:
        _desenhar_moldura_e_rotulos(tela, serie, preco, titulo, fundo_escuro)
    return tela


def _compor_camadas(payload: dict[str, Any], gravar: bool) -> dict[str, Any]:
    """Preview (gravar=False) nao escreve nada; salvar regista versao."""
    from io import BytesIO

    fotos_dir = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    tela = _render_camadas(payload)
    formato = str(payload.get("formato") or "post").strip().lower()
    buf = BytesIO()
    tela.save(buf, format="PNG", optimize=True)
    dados_png = buf.getvalue()
    if not gravar:
        return {
            "ok": True,
            "preview": True,
            "formato": formato,
            "imagem_base64": base64.b64encode(dados_png).decode("ascii"),
        }
    fonte = _resolver_imagem_camada(
        str(payload.get("grupo") or "").strip(),
        Path(str(payload.get("nome") or "")).name,
    )
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    destino_nome = f"{seguro}-{formato}-camadas.png"
    destino = fotos_dir / destino_nome
    versao = 1
    while destino.is_file():
        versao += 1
        destino_nome = f"{seguro}-{formato}-camadas-v{versao}.png"
        destino = fotos_dir / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(dados_png)

    palacio_id_c: int | None = None
    bruto_pal = payload.get("palacio_id")
    if bruto_pal not in (None, ""):
        try:
            palacio_id_c = int(bruto_pal)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
    papel_c = str(payload.get("papel") or "capa").strip().lower()
    if papel_c not in ("capa", "post", "story", "reel"):
        raise ValueError("papel invalido")

    con_cv = db.connect(db.DB_PATH)
    try:
        con_cv.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cv.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (destino_nome.lower(), "composto por camadas no Palco", db.iso()),
        )
        con_cv.execute(
            "CREATE TABLE IF NOT EXISTS arte_versoes ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER,"
            " arquivo TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL DEFAULT '',"
            " autor TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')"
        )
        con_cv.execute(
            "INSERT INTO arte_versoes (palacio_id, arquivo, payload, autor, criado_em)"
            " VALUES (?,?,?,?,?)",
            (
                palacio_id_c,
                destino_nome,
                json.dumps(payload, ensure_ascii=False)[:8000],
                str(payload.get("autor") or "painel")[:60],
                db.iso(),
            ),
        )
        if palacio_id_c is not None:
            if con_cv.execute("SELECT id FROM palacio_itens WHERE id=?", (palacio_id_c,)).fetchone() is None:
                raise ValueError("publicacao nao encontrada")
            con_cv.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'posts',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            if papel_c == "capa":
                capa_ex = con_cv.execute(
                    "SELECT id FROM publicacao_imagens WHERE palacio_id=? AND papel='capa' ORDER BY ordem LIMIT 1",
                    (palacio_id_c,),
                ).fetchone()
                if capa_ex:
                    con_cv.execute(
                        "UPDATE publicacao_imagens SET nome=?, grupo='posts', arte_numero=NULL WHERE id=?",
                        (destino_nome, capa_ex[0]),
                    )
                else:
                    con_cv.execute(
                        "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                        " VALUES (?,?,?,?,?,?,?)",
                        (palacio_id_c, 1, None, destino_nome, "posts", "capa", db.iso()),
                    )
            else:
                ordem_c = con_cv.execute(
                    "SELECT COALESCE(MAX(ordem),0)+1 FROM publicacao_imagens WHERE palacio_id=?",
                    (palacio_id_c,),
                ).fetchone()[0]
                con_cv.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?,?)",
                    (palacio_id_c, int(ordem_c), None, destino_nome, "posts", papel_c, db.iso()),
                )
        con_cv.commit()
    finally:
        con_cv.close()
    _invalidar_cache_debug()
    retorno_cv: dict[str, Any] = {
        "ok": True,
        "arquivo": destino_nome,
        "formato": formato,
        "versao": versao,
    }
    if palacio_id_c is not None:
        retorno_cv["palacio_id"] = palacio_id_c
    return retorno_cv


def _listar_versoes(payload: dict[str, Any]) -> dict[str, Any]:
    """Lista as ultimas versoes de composicao (sem o payload pesado)."""
    bruto = payload.get("palacio_id")
    con_vs = db.connect(db.DB_PATH)
    try:
        con_vs.execute(
            "CREATE TABLE IF NOT EXISTS arte_versoes ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER,"
            " arquivo TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL DEFAULT '',"
            " autor TEXT NOT NULL DEFAULT '', criado_em TEXT NOT NULL DEFAULT '')"
        )
        if bruto not in (None, ""):
            try:
                pid = int(bruto)  # type: ignore[arg-type]
            except (TypeError, ValueError) as exc:
                raise ValueError("palacio_id invalido") from exc
            linhas = con_vs.execute(
                "SELECT id, palacio_id, arquivo, autor, criado_em FROM arte_versoes"
                " WHERE palacio_id=? ORDER BY id DESC LIMIT 10",
                (pid,),
            ).fetchall()
        else:
            linhas = con_vs.execute(
                "SELECT id, palacio_id, arquivo, autor, criado_em FROM arte_versoes"
                " ORDER BY id DESC LIMIT 10"
            ).fetchall()
    finally:
        con_vs.close()
    return {
        "ok": True,
        "versoes": [
            {"id": r[0], "palacio_id": r[1], "arquivo": r[2], "autor": r[3], "criado_em": r[4]}
            for r in linhas
        ],
    }


def _ler_gemini_key() -> str:
    caminho = _pm("GEMINI_KEY_PATH", GEMINI_KEY_PATH)
    try:
        return Path(caminho).read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def _gerar_com_gemini(payload: dict[str, Any]) -> dict[str, Any]:
    """Gera/edita uma imagem com Gemini (Nano Banana 3) a partir da arte indicada."""
    chave = _ler_gemini_key()
    if not chave:
        raise ValueError("chave Gemini nao configurada (gemini_key.txt)")
    fotos_dir = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    grupo = str(payload.get("grupo") or "").strip()
    nome = Path(str(payload.get("nome") or "")).name
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    base = _pastas_debug().get(grupo, (None, None))[1]
    fonte = (base / nome) if base is not None and nome else None
    if fonte is None or not fonte.is_file():
        raise ValueError("arquivo da arte nao encontrado")
    mime_origem = _EXTS_FOTO.get(fonte.suffix.lower(), "image/png")
    prompt_base = (
        "Edit this blackwork tattoo flash composition. Keep the exact same drawing "
        "and linework unchanged; only improve the presentation: clean aged-paper "
        "background, double thin frame, balanced margins, and the series badge "
        "in the top-right corner. Do not redraw the artwork."
    )
    prompt_extra = str(payload.get("prompt") or "").strip()[:600]
    if prompt_extra:
        prompt_base += f" Additional instruction: {prompt_extra}"
    aspecto = "4:5" if formato == "post" else "9:16"
    corpo = {
        "contents": [
            {
                "parts": [
                    {"text": prompt_base},
                    {
                        "inline_data": {
                            "mime_type": mime_origem,
                            "data": base64.b64encode(fonte.read_bytes()).decode("ascii"),
                        }
                    },
                ]
            }
        ],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": aspecto, "imageSize": "1K"},
        },
    }
    url = (
        "https://generativelanguage.googleapis.com/v1beta/models/"
        f"gemini-nano-banana-3:generateContent?key={chave}"
    )
    req = urllib.request.Request(
        url,
        data=json.dumps(corpo).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            dados = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detalhe = exc.read().decode("utf-8", "replace")[:300]
        raise ValueError(f"Gemini HTTP {exc.code}: {detalhe}") from exc
    b64_saida = None
    for cand in dados.get("candidates") or []:
        for parte in (cand.get("content") or {}).get("parts") or []:
            blob = parte.get("inlineData") or parte.get("inline_data") or {}
            if blob.get("data"):
                b64_saida = blob["data"]
                break
        if b64_saida:
            break
    if not b64_saida:
        raise ValueError("Gemini nao devolveu imagem")
    seguro = re.sub(r"[^A-Za-z0-9_.-]+", "-", fonte.stem).strip("-") or "arte"
    destino_nome = f"{seguro}-{formato}-gemini.png"
    destino = fotos_dir / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(base64.b64decode(b64_saida))
    _invalidar_cache_debug()
    return {"ok": True, "arquivo": destino_nome, "formato": formato, "custo_usd": 0.0336}


def _gerar_com_pollinations(payload: dict[str, Any]) -> dict[str, Any]:
    """Gera imagem grátis via Pollinations (sem chave) a partir de prompt textual."""
    fotos_dir = _pm("CHAMADOS_FOTOS_PADRAO", CHAMADOS_FOTOS_PADRAO)
    formato = str(payload.get("formato") or "post").strip().lower()
    if formato not in ("post", "story", "reel"):
        raise ValueError("formato invalido")
    titulo = str(payload.get("titulo") or "").strip()[:120]
    prompt = str(payload.get("prompt") or "").strip()[:600]
    if not prompt:
        prompt = (
            f"blackwork tattoo flash illustration of {titulo or 'dark art creature'}, "
            "fine engraving linework on aged paper background, no text"
        )
    largura, altura = (1024, 1280) if formato == "post" else (768, 1365)
    url = (
        "https://image.pollinations.ai/prompt/"
        + quote(prompt)
        + f"?width={largura}&height={altura}&nologo=true&model=flux"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            dados_img = resp.read()
    except urllib.error.HTTPError as exc:
        detalhe = exc.read().decode("utf-8", "replace")[:200]
        raise ValueError(f"Pollinations HTTP {exc.code}: {detalhe}") from exc
    if not dados_img[:3] == b"\xff\xd8\xff" and not dados_img[:4] == b"\x89PNG":
        raise ValueError("Pollinations nao devolveu imagem")
    base_slug = re.sub(r"[^A-Za-z0-9_.-]+", "-", Path(str(payload.get("nome") or "arte")).stem).strip("-") or "arte"
    destino_nome = f"{base_slug}-{formato}-pollinations.png"
    destino = fotos_dir / destino_nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    from io import BytesIO as _BytesIO

    from PIL import Image as _Img

    _Img.open(_BytesIO(dados_img)).convert("RGB").save(destino, format="PNG", optimize=True)
    _invalidar_cache_debug()
    return {"ok": True, "arquivo": destino_nome, "formato": formato, "provedor": "pollinations", "custo_usd": 0}


def _gerar_imagem(payload: dict[str, Any]) -> dict[str, Any]:
    provedor = str(payload.get("provedor") or "gemini").strip().lower()
    if provedor == "pollinations":
        return _gerar_com_pollinations(payload)
    return _gerar_com_gemini(payload)


def _guardar_arte_upload(payload: dict[str, Any]) -> dict[str, Any]:
    """Recebe um PNG/JPG/WEBP em base64, grava no acervo local e confirma a carta."""
    acervo_dir = _pm("ARTE_DESKTOP_PADRAO", ARTE_DESKTOP_PADRAO)
    nome_txt = str(payload.get("nome") or "").strip()
    b64 = str(payload.get("base64") or "").strip()
    if not nome_txt or not b64:
        raise ValueError("nome e base64 obrigatorios")
    if b64.lower().startswith("data:") and "," in b64:
        b64 = b64.split(",", 1)[1]
    try:
        dados = base64.b64decode(b64, validate=True)
    except Exception as exc:
        raise ValueError("base64 invalido") from exc
    if not dados:
        raise ValueError("arquivo vazio")
    if len(dados) > MAX_ARTE_UPLOAD_BYTES:
        raise ValueError("arquivo acima de 12 MB")
    sufixo = Path(nome_txt).suffix.lower()
    if sufixo not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    palacio_alvo: int | None = None
    bruto_pal_up = payload.get("palacio_id")
    if bruto_pal_up not in (None, ""):
        try:
            palacio_alvo = int(bruto_pal_up)  # type: ignore[arg-type]
        except (TypeError, ValueError) as exc:
            raise ValueError("palacio_id invalido") from exc
        with db.connect() as _con_up:
            if (
                _con_up.execute(
                    "SELECT id FROM palacio_itens WHERE id=?", (palacio_alvo,)
                ).fetchone()
                is None
            ):
                raise ValueError("publicacao nao encontrada")
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(dados)) as img:
            img.verify()
    except ImportError:
        pass
    except Exception as exc:
        raise ValueError("arquivo nao e uma imagem valida") from exc
    base = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(nome_txt).stem).strip("._-")[:60] or "arte"
    acervo_dir.mkdir(parents=True, exist_ok=True)
    alvo = acervo_dir / f"{base}{sufixo}"
    indice = 2
    while alvo.exists():
        alvo = acervo_dir / f"{base}_{indice}{sufixo}"
        indice += 1
    alvo.write_bytes(dados)
    with db.connect() as con:
        con.execute(
            "CREATE TABLE IF NOT EXISTS arte_confirmada ("
            "nome TEXT PRIMARY KEY, nota TEXT NOT NULL DEFAULT '',"
            " criado_em TEXT NOT NULL DEFAULT '')"
        )
        con.execute(
            "INSERT OR REPLACE INTO arte_confirmada (nome, nota, criado_em) VALUES (?,?,?)",
            (alvo.name.lower(), "upload do painel", db.iso()),
        )
        if palacio_alvo is not None:
            con.execute(
                "CREATE TABLE IF NOT EXISTS publicacao_imagens ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, palacio_id INTEGER NOT NULL,"
                " ordem INTEGER NOT NULL DEFAULT 1, arte_numero INTEGER,"
                " nome TEXT NOT NULL DEFAULT '', grupo TEXT NOT NULL DEFAULT 'acervo',"
                " papel TEXT NOT NULL DEFAULT 'capa', criado_em TEXT NOT NULL DEFAULT '')"
            )
            numero_alvo = _numero_de_nome(alvo.name)
            capa_ex = con.execute(
                "SELECT id FROM publicacao_imagens WHERE palacio_id=? AND papel='capa' ORDER BY ordem LIMIT 1",
                (palacio_alvo,),
            ).fetchone()
            if capa_ex:
                con.execute(
                    "UPDATE publicacao_imagens SET nome=?, grupo='acervo', arte_numero=? WHERE id=?",
                    (alvo.name, numero_alvo, capa_ex[0]),
                )
            else:
                con.execute(
                    "INSERT INTO publicacao_imagens (palacio_id, ordem, arte_numero, nome, grupo, papel, criado_em)"
                    " VALUES (?,?,?,?,?,?,?)",
                    (palacio_alvo, 1, numero_alvo, alvo.name, "acervo", "capa", db.iso()),
                )
        con.commit()
    _invalidar_cache_debug()
    retorno_up: dict[str, Any] = {"ok": True, "nome": alvo.name, "bytes": len(dados), "grupo": "acervo"}
    if palacio_alvo is not None:
        retorno_up["palacio_id"] = palacio_alvo
    return retorno_up


def _guardar_fundo_upload(payload: dict[str, Any]) -> dict[str, Any]:
    """Recebe um fundo de post em base64 e guarda em chamados_fotos/fundos."""
    nome_txt = str(payload.get("nome") or "").strip()
    b64 = str(payload.get("base64") or "").strip()
    if not nome_txt or not b64:
        raise ValueError("nome e base64 obrigatorios")
    if b64.lower().startswith("data:") and "," in b64:
        b64 = b64.split(",", 1)[1]
    try:
        dados = base64.b64decode(b64, validate=True)
    except Exception as exc:
        raise ValueError("base64 invalido") from exc
    if not dados:
        raise ValueError("arquivo vazio")
    if len(dados) > MAX_ARTE_UPLOAD_BYTES:
        raise ValueError("arquivo acima de 12 MB")
    sufixo = Path(nome_txt).suffix.lower()
    if sufixo not in _EXTS_ARTE_UPLOAD:
        raise ValueError("formato nao suportado (png, jpg, webp)")
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(dados)) as img:
            img.verify()
    except ImportError:
        pass
    except Exception as exc:
        raise ValueError("arquivo nao e uma imagem valida") from exc
    base = re.sub(r"[^A-Za-z0-9._-]+", "_", Path(nome_txt).stem).strip("._-")[:60] or "fundo"
    pasta = _pasta_fundos()
    alvo = pasta / f"{base}{sufixo}"
    indice = 2
    while alvo.exists():
        alvo = pasta / f"{base}_{indice}{sufixo}"
        indice += 1
    alvo.write_bytes(dados)
    _invalidar_cache_debug()
    return {"ok": True, "nome": alvo.name, "bytes": len(dados), "grupo": "fundos"}


def _miniatura_arte(alvo: Path, largura: int) -> tuple[bytes, str]:
    mime = _EXTS_FOTO.get(alvo.suffix.lower(), "application/octet-stream")
    try:
        chave = (str(alvo), alvo.stat().st_mtime_ns, largura)
    except OSError:
        return alvo.read_bytes(), mime
    em_cache = _ARTES_THUMB_CACHE.get(chave)
    if em_cache is not None:
        return em_cache
    dados = alvo.read_bytes()
    resultado: tuple[bytes, str] = (dados, mime)
    try:
        from io import BytesIO

        from PIL import Image

        with Image.open(BytesIO(dados)) as img:
            if img.width > largura:
                img.thumbnail((largura, largura))
                saida = BytesIO()
                if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
                    img.save(saida, format="PNG", optimize=True)
                    resultado = (saida.getvalue(), "image/png")
                else:
                    img.convert("RGB").save(saida, format="JPEG", quality=82)
                    resultado = (saida.getvalue(), "image/jpeg")
    except Exception:
        resultado = (dados, mime)
    if len(_ARTES_THUMB_CACHE) > 400:
        _ARTES_THUMB_CACHE.pop(next(iter(_ARTES_THUMB_CACHE)))
    _ARTES_THUMB_CACHE[chave] = resultado
    return resultado
