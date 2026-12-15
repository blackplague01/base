"""Espelho canónico das imagens do Palco no Drive do Mercúrio.

O endpoint local `/ponte-admin/chamado/foto` continua a servir o Palco interno;
esta camada espelha os mesmos bytes para
`01 - Raven para Mercurio/publicacoes/palco/` e gera o manifesto verificável.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

if __package__ in (None, ""):
    from atendimento import chamados_store, db
else:
    from . import chamados_store, db

PASTA_ENTREGAS_REL = Path("01 - Raven para Mercurio")
PASTA_PALCO_REL = PASTA_ENTREGAS_REL / "publicacoes" / "palco"
PASTA_MERCURIO_REL = Path("02 - Mercurio para Raven")
PASTA_PALCO_ENTREGA_REL = PASTA_MERCURIO_REL / "publicacoes" / "palco"
MANIFESTO_PALCO_NOME = "manifesto_imagens_palco.json"
MANIFESTO_ENTREGAS_NOME = "manifesto_entregas.json"
DRIVE_MERCURIO_PADRAO = Path(r"I:\Meu Drive\mercurio")
EXTS_FOTO = chamados_store.EXTS_FOTO

_ESPELHO_LOCK = threading.Lock()


def _md5_arquivo(arq: Path) -> str:
    h = hashlib.md5()
    with arq.open("rb") as fp:
        for bloco in iter(lambda: fp.read(65536), b""):
            h.update(bloco)
    return h.hexdigest()


def _extrair_nomes_foto(valor: Any) -> tuple[list[str], list[str]]:
    if isinstance(valor, list):
        brutos = [str(v).strip() for v in valor if str(v).strip()]
    else:
        texto = str(valor or "").strip()
        if not texto:
            return [], []
        if texto.startswith("["):
            try:
                obj = json.loads(texto)
            except ValueError:
                brutos = [texto]
            else:
                brutos = [str(v).strip() for v in obj if str(v).strip()] if isinstance(obj, list) else [texto]
        else:
            brutos = [texto]

    locais: list[str] = []
    externos: list[str] = []
    for item in brutos:
        if item.lower().startswith(("http://", "https://")):
            externos.append(item)
            continue
        nome = ""
        consulta = parse_qs(urlparse(item).query)
        if consulta.get("arq"):
            nome = str((consulta.get("arq") or [""])[0])
        if not nome:
            nome = item
        nome = Path(nome).name
        if nome and nome not in (".", "..") and Path(nome).suffix.lower() in EXTS_FOTO:
            locais.append(nome)
    return locais, externos


def _coletar_itens() -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[str]]:
    itens: list[dict[str, Any]] = []
    externos: list[dict[str, Any]] = []
    erros: list[str] = []
    try:
        with db.connect() as con:
            pubs: list[Any] = []
            try:
                pubs = con.execute(
                    "SELECT pi.palacio_id, pi.ordem, pi.nome, pi.papel, pi.grupo,"
                    " i.dia, i.hora, i.formato, i.estado_post"
                    " FROM publicacao_imagens pi"
                    " JOIN palacio_itens i ON i.id = pi.palacio_id"
                    " ORDER BY pi.palacio_id, pi.ordem, pi.id"
                ).fetchall()
            except Exception:  # noqa: BLE001
                pubs = []

            por_palacio: dict[int, set[str]] = {}
            for r in pubs:
                pid = int(r[0])
                nome = Path(str(r[2] or "")).name
                if not nome or Path(nome).suffix.lower() not in EXTS_FOTO:
                    continue
                por_palacio.setdefault(pid, set()).add(nome.lower())
                itens.append(
                    {
                        "palacio_id": pid,
                        "ordem": int(r[1] or 0),
                        "arquivo": nome,
                        "papel": str(r[3] or ""),
                        "grupo": str(r[4] or ""),
                        "dia": str(r[5] or ""),
                        "hora": str(r[6] or ""),
                        "formato": str(r[7] or ""),
                        "estado_post": str(r[8] or ""),
                    }
                )

            try:
                fotos = con.execute(
                    "SELECT id, dia, hora, formato, estado_post, foto FROM palacio_itens"
                    " WHERE COALESCE(foto, '') <> '' ORDER BY id"
                ).fetchall()
            except Exception:  # noqa: BLE001
                fotos = []

            for r in fotos:
                pid = int(r[0])
                meta = {
                    "dia": str(r[1] or ""),
                    "hora": str(r[2] or ""),
                    "formato": str(r[3] or ""),
                    "estado_post": str(r[4] or ""),
                }
                locais, remotas = _extrair_nomes_foto(r[5])
                for url in remotas:
                    externos.append({"palacio_id": pid, **meta, "url": url})
                existentes = por_palacio.setdefault(pid, set())
                ja_no_palacio = [it["ordem"] for it in itens if it["palacio_id"] == pid]
                ordem = max(ja_no_palacio or [0]) + 1
                for nome in locais:
                    if nome.lower() in existentes:
                        continue
                    existentes.add(nome.lower())
                    itens.append(
                        {
                            "palacio_id": pid,
                            "ordem": ordem,
                            "arquivo": nome,
                            "papel": "capa" if ordem == 1 else "lamina",
                            "grupo": "posts",
                            **meta,
                        }
                    )
                    ordem += 1
    except Exception as exc:  # noqa: BLE001
        erros.append(f"db: {exc}")
    itens.sort(key=lambda it: (int(it["palacio_id"]), int(it["ordem"]), str(it["arquivo"]).lower()))
    return itens, externos, erros


def _gravar_json_se_mudou(caminho: Path, dados: dict[str, Any], campo_data: str) -> bool:
    conteudo = json.dumps(dados, ensure_ascii=False, indent=2) + "\n"
    if caminho.is_file():
        try:
            antigo = json.loads(caminho.read_text(encoding="utf-8"))
            if isinstance(antigo, dict):
                a = {k: v for k, v in antigo.items() if k != campo_data}
                n = {k: v for k, v in dados.items() if k != campo_data}
                if a == n:
                    return False
        except (OSError, ValueError):
            pass
    temporario = caminho.with_name(f".{caminho.name}.{os.getpid()}.{threading.get_ident()}.tmp")
    try:
        temporario.write_text(conteudo, encoding="utf-8")
        os.replace(temporario, caminho)
    finally:
        try:
            if temporario.exists():
                temporario.unlink()
        except OSError:
            pass
    return True


def espelhar_imagens_palco_no_drive(
    pasta_drive: Path | None = None,
    fotos_dir: Path | None = None,
) -> dict[str, Any]:
    pasta_drive = Path(pasta_drive or DRIVE_MERCURIO_PADRAO)
    fotos_dir = Path(fotos_dir or chamados_store.CHAMADOS_FOTOS_PADRAO)
    pasta_palco = pasta_drive / PASTA_PALCO_REL
    pasta_entrega = pasta_drive / PASTA_PALCO_ENTREGA_REL
    manifesto_path = pasta_palco / MANIFESTO_PALCO_NOME
    manifesto_entrega_path = pasta_entrega / MANIFESTO_PALCO_NOME
    with _ESPELHO_LOCK:
        if not pasta_drive.is_dir():
            return {
                "ok": True,
                "drive_montado": False,
                "pasta": str(pasta_palco),
                "manifesto": str(manifesto_path),
                "pasta_entrega": str(pasta_entrega),
                "manifesto_entrega": str(manifesto_entrega_path),
                "total_arquivos": 0,
                "total_itens": 0,
                "copiados": [],
                "alterados": [],
                "inalterados": 0,
                "ausentes": [],
                "externos": [],
                "erros": [],
                "manifesto_escrito": False,
            }

        itens, externos, erros = _coletar_itens()
        nomes: list[str] = []
        vistos: set[str] = set()
        ids_por_nome: dict[str, set[int]] = {}
        for it in itens:
            nome = str(it["arquivo"])
            chave = nome.lower()
            ids_por_nome.setdefault(chave, set()).add(int(it["palacio_id"]))
            if chave not in vistos:
                vistos.add(chave)
                nomes.append(nome)

        pasta_palco.mkdir(parents=True, exist_ok=True)
        pasta_entrega.mkdir(parents=True, exist_ok=True)
        arquivos: list[dict[str, Any]] = []
        copiados: list[str] = []
        alterados: list[str] = []
        inalterados = 0
        ausentes: list[dict[str, Any]] = []

        for nome in nomes:
            origem = fotos_dir / nome
            if not origem.is_file():
                ausentes.append(
                    {
                        "arquivo": nome,
                        "palacio_ids": sorted(ids_por_nome.get(nome.lower(), set())),
                        "motivo": "arquivo_local_ausente",
                    }
                )
                continue
            try:
                md5_origem = _md5_arquivo(origem)
                tamanho = origem.stat().st_size
                estados: list[str] = []
                for base in (pasta_palco, pasta_entrega):
                    destino = base / nome
                    existia = destino.is_file()
                    if existia and _md5_arquivo(destino) == md5_origem:
                        estados.append("inalterado")
                        continue
                    temporario = base / f".{nome}.{os.getpid()}.{threading.get_ident()}.tmp"
                    try:
                        shutil.copy2(origem, temporario)
                        if _md5_arquivo(temporario) != md5_origem:
                            raise OSError("md5 divergente na copia")
                        os.replace(temporario, destino)
                    finally:
                        try:
                            if temporario.exists():
                                temporario.unlink()
                        except OSError:
                            pass
                    estados.append("alterado" if existia else "copiado")
                if "copiado" in estados:
                    copiados.append(nome)
                elif "alterado" in estados:
                    alterados.append(nome)
                else:
                    inalterados += 1
                arquivos.append({"arquivo": nome, "bytes": tamanho, "md5": md5_origem})
            except OSError as exc:
                erros.append(f"{nome}: {exc}")

        arquivos.sort(key=lambda a: str(a["arquivo"]).lower())
        manifesto: dict[str, Any] = {
            "ok": not erros,
            "atualizado_em": db.iso(),
            "pasta": PASTA_PALCO_REL.as_posix(),
            "pasta_entrega": PASTA_PALCO_ENTREGA_REL.as_posix(),
            "total_arquivos": len(arquivos),
            "total_itens": len(itens),
            "arquivos": arquivos,
            "itens": itens,
            "ausentes": ausentes,
            "externos": externos,
        }
        if erros:
            manifesto["erros"] = erros
        escrito_arquivo = _gravar_json_se_mudou(manifesto_path, manifesto, "atualizado_em")
        escrito_entrega = _gravar_json_se_mudou(manifesto_entrega_path, manifesto, "atualizado_em")
        return {
            "ok": not erros,
            "drive_montado": True,
            "pasta": str(pasta_palco),
            "manifesto": str(manifesto_path),
            "pasta_entrega": str(pasta_entrega),
            "manifesto_entrega": str(manifesto_entrega_path),
            "total_arquivos": len(arquivos),
            "total_itens": len(itens),
            "copiados": copiados,
            "alterados": alterados,
            "inalterados": inalterados,
            "ausentes": ausentes,
            "externos": externos,
            "erros": erros,
            "manifesto_escrito": bool(escrito_arquivo or escrito_entrega),
        }


def gerar_manifesto_entregas(
    pasta_drive: Path | None = None,
    fotos_dir: Path | None = None,
) -> dict[str, Any]:
    """Gera `manifesto_entregas.json` e sincroniza `publicacoes/palco` no Drive."""
    pasta_drive = Path(pasta_drive or DRIVE_MERCURIO_PADRAO)
    fotos_dir = Path(fotos_dir or chamados_store.CHAMADOS_FOTOS_PADRAO)
    espelho = espelhar_imagens_palco_no_drive(pasta_drive, fotos_dir)

    pasta_entregas = pasta_drive / PASTA_ENTREGAS_REL
    manifesto_path = pasta_entregas / MANIFESTO_ENTREGAS_NOME

    cache_sha: dict[tuple[str, int, str], str] = {}
    if manifesto_path.is_file():
        try:
            ant = json.loads(manifesto_path.read_text(encoding="utf-8"))
            for item in ant.get("entregas", []):
                chave = (
                    str(item.get("nome") or ""),
                    int(item.get("tamanho_bytes") or 0),
                    str(item.get("atualizado_em") or ""),
                )
                cache_sha[chave] = str(item.get("sha256_curto") or "")
        except (OSError, ValueError):
            pass

    entregas: list[dict[str, Any]] = []

    def _hash_entrega(arq: Path, tamanho: int) -> str:
        if tamanho > 20_000_000:
            return ""
        h = hashlib.sha256()
        with arq.open("rb") as fp:
            for bloco in iter(lambda: fp.read(65536), b""):
                h.update(bloco)
        return h.hexdigest()[:12]

    if pasta_entregas.is_dir():
        ignorar = {"desktop.ini", MANIFESTO_ENTREGAS_NOME, "credencial-ponte-tailscale.md"}
        candidatos: list[tuple[str, Path]] = []
        for arq in sorted(pasta_entregas.iterdir()):
            if arq.is_file() and arq.name.lower() not in ignorar:
                candidatos.append((arq.name, arq))
        pasta_pngs = pasta_entregas / "matrizes"
        if pasta_pngs.is_dir():
            for arq in sorted(pasta_pngs.iterdir()):
                if arq.is_file() and arq.suffix.lower() == ".png":
                    candidatos.append((f"matrizes/{arq.name}", arq))
        pasta_palco = pasta_drive / PASTA_PALCO_REL
        if pasta_palco.is_dir():
            for arq in sorted(pasta_palco.iterdir()):
                if arq.is_file() and arq.suffix.lower() in EXTS_FOTO:
                    candidatos.append((f"publicacoes/palco/{arq.name}", arq))

        for nome_rel, arq in candidatos:
            stat = arq.stat()
            atual_em = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc).isoformat(timespec="seconds")
            chave = (nome_rel, stat.st_size, atual_em)
            sha = cache_sha.get(chave)
            if sha is None:
                sha = _hash_entrega(arq, stat.st_size)
            entregas.append(
                {
                    "nome": nome_rel,
                    "extensao": arq.suffix.lower().lstrip("."),
                    "tamanho_bytes": stat.st_size,
                    "atualizado_em": atual_em,
                    "sha256_curto": sha,
                }
            )

    resumo_palco = {
        "drive_montado": bool(espelho.get("drive_montado")),
        "pasta": PASTA_PALCO_REL.as_posix(),
        "manifesto": (PASTA_PALCO_REL / MANIFESTO_PALCO_NOME).as_posix(),
        "pasta_entrega": PASTA_PALCO_ENTREGA_REL.as_posix(),
        "manifesto_entrega": (PASTA_PALCO_ENTREGA_REL / MANIFESTO_PALCO_NOME).as_posix(),
        "total_arquivos": int(espelho.get("total_arquivos") or 0),
        "total_itens": int(espelho.get("total_itens") or 0),
        "ausentes": len(espelho.get("ausentes") or []),
        "externos": len(espelho.get("externos") or []),
        "erros": espelho.get("erros") or [],
    }
    manifesto = {
        "ok": True,
        "gerado_em": db.iso(),
        "pasta": "01 - Raven para Mercurio",
        "total_entregas": len(entregas),
        "entregas": entregas,
        "imagens_palco": resumo_palco,
    }
    if pasta_drive.is_dir():
        pasta_entregas.mkdir(parents=True, exist_ok=True)
        _gravar_json_se_mudou(manifesto_path, manifesto, "gerado_em")
    return manifesto
